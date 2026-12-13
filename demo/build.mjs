// Cut the recording into the clip: waits run fast, the voice is laid in.
//
//   node build.mjs [--run runs/live] [--out out/papercap-demo.mp4]
//
// Reads <run>/raw.mp4 and <run>/timeline.json (written by demo.mjs).
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { demoRoot } from "./lib/recorder.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const run = join(demoRoot, arg("run", "runs/live"));
const out = join(demoRoot, arg("out", "out/papercap-demo.mp4"));
mkdirSync(dirname(out), { recursive: true });
const timeline = JSON.parse(readFileSync(join(run, "timeline.json"), "utf-8"));
const fps = timeline.fps;

// The recording as a row of pieces: as it was, fast, or left out.
const pieces = [];
let at = 0;
let open = null;
for (const mark of timeline.marks) {
  if (mark.type === "ff-start" || mark.type === "cut-start") {
    if (mark.t > at) pieces.push({ kind: "normal", from: at, to: mark.t });
    open = mark;
  } else if (open) {
    const length = mark.t - open.t;
    if (open.type === "cut-start") pieces.push({ kind: "cut", from: open.t, to: mark.t });
    else {
      const shown = Math.min(length, open.target ?? Math.min(3.2, Math.max(1.6, length / 14)));
      pieces.push({ kind: "fast", from: open.t, to: mark.t, speed: length / shown, label: open.label });
    }
    at = mark.t;
    open = null;
  }
}
if (timeline.duration > at) pieces.push({ kind: "normal", from: at, to: timeline.duration });

let clock = 0;
for (const piece of pieces) {
  piece.at = clock;
  piece.length = piece.kind === "cut" ? 0 : (piece.to - piece.from) / (piece.speed ?? 1);
  clock += piece.length;
}
const total = clock;
const toClip = (t) => {
  for (const piece of pieces) {
    if (t >= piece.from && t <= piece.to) return piece.at + (piece.kind === "cut" ? 0 : (t - piece.from) / (piece.speed ?? 1));
  }
  return total;
};

const shown = pieces.filter((p) => p.kind !== "cut" && p.length > 0.02);
const filters = [];
filters.push(`[0:v]split=${shown.length}${shown.map((_, i) => `[s${i}]`).join("")}`);
shown.forEach((p, i) => {
  const speed = p.speed ?? 1;
  filters.push(`[s${i}]trim=start=${p.from.toFixed(3)}:end=${p.to.toFixed(3)},setpts=(PTS-STARTPTS)/${speed.toFixed(5)}${speed > 1 ? `,fps=${fps}` : ""}[v${i}]`);
});
filters.push(`${shown.map((_, i) => `[v${i}]`).join("")}concat=n=${shown.length}:v=1:a=0,fps=${fps},fade=t=in:st=0:d=0.4,fade=t=out:st=${(total - 0.5).toFixed(3)}:d=0.5,scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709[v]`);

const inputs = ["-i", join(run, "raw.mp4")];
const voices = [];
timeline.cues.forEach((cue, i) => {
  inputs.push("-i", cue.file);
  const delay = Math.round(toClip(cue.t) * 1000);
  filters.push(`[${i + 1}:a]aresample=48000,adelay=${delay}:all=1[a${i}]`);
  voices.push(`[a${i}]`);
});
filters.push(`${voices.join("")}amix=inputs=${voices.length}:normalize=0:dropout_transition=0,loudnorm=I=-15:TP=-1.5:LRA=11,apad=whole_dur=${total.toFixed(3)}[a]`);

writeFileSync(join(run, "filter.txt"), filters.join(";\n"));
const args = ["-y", "-loglevel", "error", ...inputs, "-/filter_complex", join(run, "filter.txt"), "-map", "[v]", "-map", "[a]",
  "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-level", "4.1", "-r", String(fps), "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", total.toFixed(3), "-movflags", "+faststart", out];
const res = spawnSync("ffmpeg", args, { stdio: "inherit" });
if (res.status !== 0) process.exit(res.status ?? 1);

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
console.log(`\n${out}`);
console.log(`clip ${fmt(total)} (${total.toFixed(1)}s) from ${fmt(timeline.duration)} recorded`);
for (const p of pieces) {
  if (p.kind === "fast") console.log(`  fast x${p.speed.toFixed(1)}  ${(p.to - p.from).toFixed(1)}s -> ${p.length.toFixed(1)}s  at ${fmt(p.at)}  ${p.label}`);
  if (p.kind === "cut") console.log(`  cut ${(p.to - p.from).toFixed(1)}s`);
}
writeFileSync(join(run, "clip.json"), JSON.stringify({ total, pieces, cues: timeline.cues.map((c) => ({ id: c.id, at: toClip(c.t), seconds: c.seconds })) }, null, 2));
