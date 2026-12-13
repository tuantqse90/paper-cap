// Records a scripted browser session as a 30 fps video with a timeline.
//
// Chrome (headless) renders the page; its screencast frames are piped to
// ffmpeg at a constant frame rate. The script that drives the page calls
// say(), hover(), click(), scrollTo(), waitFast() ...; each leaves a mark in
// timeline.json, from which build.mjs cuts the final clip and lays the voice.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright-core";

const here = dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function mp3Seconds(path) {
  const res = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], { encoding: "utf-8" });
  return Number(res.stdout.trim());
}

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/**
 * The words on screen with the moment each is spoken. The voice reads the
 * `spoken` form (names written the way they sound); the caption shows `text`.
 */
export function captionTokens(text, words, speak) {
  const tokens = text.split(/\s+/).filter(Boolean);
  let j = 0;
  const out = [];
  for (const token of tokens) {
    let spoken = token;
    for (const [from, to] of Object.entries(speak ?? {})) spoken = spoken.split(from).join(to);
    let at = null;
    for (const part of spoken.split(/[\s-]+/)) {
      const want = norm(part);
      if (!want) continue;
      // The same word first; failing that, one that holds it (the voice joins or splits some words).
      const end = Math.min(words.length, j + 4);
      let hit = -1;
      for (let k = j; k < end && hit < 0; k++) if (norm(words[k].w) === want) hit = k;
      for (let k = j; k < end && hit < 0; k++) {
        const got = norm(words[k].w);
        if (got && (got.includes(want) || want.includes(got))) hit = k;
      }
      if (hit >= 0) {
        if (at === null) at = words[hit].t;
        j = norm(words[hit].w) === want || want.includes(norm(words[hit].w)) ? hit + 1 : hit;
      }
    }
    out.push({ w: token, t: at });
  }
  // A word the voice gave no mark for follows the one before it.
  let last = 0;
  for (const tok of out) {
    if (tok.t === null) tok.t = last + 0.12;
    last = tok.t;
  }
  return out;
}

export async function createRecorder({ url, out, narration, width = 1920, height = 1080, fps = 30 }) {
  mkdirSync(out, { recursive: true });
  const spec = JSON.parse(readFileSync(narration, "utf-8"));
  const voiceDir = join(dirname(narration), spec.dir ?? "voice");
  const lines = new Map();
  for (const id of Object.keys(spec.lines)) {
    const metaPath = join(voiceDir, `${id}.json`);
    if (!existsSync(metaPath)) throw new Error(`No voice for "${id}": run tts.py first`);
    const meta = JSON.parse(readFileSync(metaPath, "utf-8"));
    const file = join(voiceDir, `${id}.mp3`);
    lines.set(id, { id, file, text: spec.lines[id], seconds: mp3Seconds(file), tokens: captionTokens(spec.lines[id], meta.words, spec.speak) });
  }

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--hide-scrollbars", "--disable-renderer-backgrounding", "--disable-background-timer-throttling"],
  });
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    locale: "en-US",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await context.addInitScript(readFileSync(join(here, "overlay.js"), "utf-8"));
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (err) => { problems.push(err.message); console.log("[page error]", err.message); });
  page.on("console", (msg) => { if (msg.type() === "error") { problems.push(msg.text()); console.log("[console error]", msg.text().slice(0, 200)); } });

  const raw = join(out, "raw.mp4");
  const ffmpeg = spawn(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
      "-vf", `scale=${width}:${height}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-r", String(fps), raw],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const ffmpegDone = new Promise((done) => ffmpeg.on("exit", done));

  const cdp = await context.newCDPSession(page);
  let latest = null;
  let frames = 0;
  let got = 0;
  let t0 = 0;
  let timer = null;
  cdp.on("Page.screencastFrame", (frame) => {
    latest = Buffer.from(frame.data, "base64");
    got++;
    void cdp.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {});
  });

  const band = 96;
  const timeline = { fps, width, height, band, marks: [], cues: [], notes: {} };
  const t = () => (t0 === 0 ? 0 : (performance.now() - t0) / 1000);
  const mark = (type, extra = {}) => timeline.marks.push({ type, t: Number(t().toFixed(3)), ...extra });
  // Where the pointer is. It starts in the gap between the chart and the list, over nothing.
  const pos = { x: Math.round(width * 0.415), y: Math.round((height - band) * 0.66) };

  /** Move the real pointer along a slight arc: what it passes over lights up on the way. */
  async function glide(x, y, ms) {
    const from = { ...pos };
    const dist = Math.hypot(x - from.x, y - from.y);
    if (dist < 1) return;
    const time = ms ?? Math.min(950, Math.max(280, dist * 1.25));
    const bend = Math.min(60, dist * 0.12) * (x > from.x ? -1 : 1);
    const nx = -(y - from.y) / dist;
    const ny = (x - from.x) / dist;
    const start = performance.now();
    for (;;) {
      const k = Math.min(1, (performance.now() - start) / time);
      const e = ease(k);
      const arc = Math.sin(Math.PI * e) * bend;
      pos.x = from.x + (x - from.x) * e + nx * arc;
      pos.y = from.y + (y - from.y) * e + ny * arc;
      await page.mouse.move(pos.x, pos.y);
      if (k >= 1) break;
      await sleep(10);
    }
  }
  const locate = (target) => (typeof target === "string" ? page.locator(target).first() : target);

  const rec = {
    page,
    context,
    timeline,
    lines,
    problems,
    t,
    sleep,
    pos,
    glide,

    /** Open the page and start the picture once `ready` says the first screen is complete. */
    async start(ready) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => !!window.__demo && !!document.querySelector("main"));
      if (ready) await ready(page);
      await page.mouse.move(pos.x, pos.y);
      await sleep(300);
      await cdp.send("Page.startScreencast", { format: "jpeg", quality: 94, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
      // The first frame only comes when something is drawn: nudge the pointer until it does.
      for (let i = 0; latest === null; i++) {
        await page.mouse.move(pos.x + (i % 2), pos.y);
        await sleep(40);
      }
      t0 = performance.now();
      timer = setInterval(() => {
        const due = Math.floor(((performance.now() - t0) / 1000) * fps);
        while (frames < due && latest) {
          ffmpeg.stdin.write(latest);
          frames++;
        }
      }, 1000 / fps / 2);
    },

    /** Speak a line: captions run in the page now, the voice is laid in at this moment later. */
    say(id, { after = 0.25 } = {}) {
      const line = lines.get(id);
      if (!line) throw new Error(`Unknown line "${id}"`);
      const at = t();
      timeline.cues.push({ id, file: line.file, t: Number(at.toFixed(3)), seconds: line.seconds });
      void page.evaluate(([tokens, total]) => window.__demo.caption(tokens, total), [line.tokens, line.seconds]).catch(() => {});
      const done = sleep((line.seconds + after) * 1000);
      rec.speaking = done;
      return done;
    },
    speaking: Promise.resolve(),
    seconds: (id) => lines.get(id).seconds,
    /** Wait until the clock of the recording reads `seconds`. */
    async until(seconds) {
      const left = seconds - t();
      if (left > 0) await sleep(left * 1000);
    },

    card: (src) => page.evaluate((x) => window.__demo.card(x), src),

    async box(target) {
      const locator = locate(target);
      await locator.waitFor({ state: "visible", timeout: 30_000 });
      const box = await locator.boundingBox();
      if (!box) throw new Error(`Nothing to point at: ${target}`);
      return box;
    },
    /** Scroll until the target starts `top` css px below the top of the picture. */
    async scrollTo(target, { top = 24, ms } = {}) {
      const locator = locate(target);
      await locator.waitFor({ state: "attached", timeout: 30_000 });
      await locator.evaluate((el, [top, ms]) => window.__demo.scrollToEl(el, top, ms ?? undefined), [top, ms ?? null]);
    },
    scrollToY: (y, ms) => page.evaluate(([y, ms]) => window.__demo.scrollToY(y, ms ?? undefined), [y, ms ?? null]),
    scrollBy: (dy, ms) => page.evaluate(([dy, ms]) => window.__demo.scrollToY(window.scrollY + dy, ms ?? undefined), [dy, ms ?? null]),

    /** Move the cursor onto the target. `at` is where in it, as fractions of its size. */
    async hover(target, { at = [0.5, 0.5], ms, reveal = true } = {}) {
      const locator = locate(target);
      await locator.waitFor({ state: "visible", timeout: 30_000 });
      if (reveal) await locator.evaluate((el) => window.__demo.reveal(el));
      const box = await rec.box(locator);
      const x = box.x + box.width * at[0];
      const y = box.y + box.height * at[1];
      await glide(x, y, ms);
      return { x, y };
    },
    async click(target, opts = {}) {
      const point = await rec.hover(target, opts);
      await sleep(opts.pause ?? 160);
      await page.mouse.down();
      await sleep(70);
      await page.mouse.up();
      await sleep(opts.settle ?? 250);
      return point;
    },
    async type(target, text, { delay = 105 } = {}) {
      await rec.click(target);
      await page.keyboard.type(text, { delay });
    },
    /** Press on the target at `from`, pull across to `to` (fractions of its width), let go. */
    async drag(target, from, to, { ms = 1400 } = {}) {
      const locator = locate(target);
      await locator.evaluate((el) => window.__demo.reveal(el));
      const box = await rec.box(locator);
      const y = box.y + box.height / 2;
      await glide(box.x + box.width * from, y);
      await sleep(140);
      await page.mouse.down();
      await sleep(90);
      // A straight pull, at an even pace.
      const x0 = pos.x;
      const x1 = box.x + box.width * to;
      const start = performance.now();
      for (;;) {
        const k = Math.min(1, (performance.now() - start) / ms);
        pos.x = x0 + (x1 - x0) * ease(k);
        await page.mouse.move(pos.x, y);
        if (k >= 1) break;
        await sleep(10);
      }
      await sleep(120);
      await page.mouse.up();
    },

    /**
     * Wait for `work`. When it takes longer than `grace` seconds the rest of
     * the wait runs fast in the clip; a short wait stays as it is.
     */
    async waitFast(label, work, { target = null, grace = 1.2 } = {}) {
      await rec.speaking;
      let done = false;
      let failure = null;
      let result;
      const job = Promise.resolve()
        .then(work)
        .then(
          (value) => {
            result = value;
            done = true;
          },
          (err) => {
            failure = err;
            done = true;
          },
        );
      await Promise.race([job, sleep(grace * 1000)]);
      if (!done) {
        await page.evaluate((l) => window.__demo.ff(true, l), label);
        mark("ff-start", { label, target });
        await job;
        mark("ff-end");
        await page.evaluate(() => window.__demo.ff(false)).catch(() => {});
        await sleep(300);
      }
      if (failure) throw failure;
      return result;
    },
    note(key, value) {
      timeline.notes[key] = value;
    },

    async stop() {
      await rec.speaking;
      await sleep(200);
      clearInterval(timer);
      timeline.duration = Number(t().toFixed(3));
      timeline.frames = frames;
      timeline.screencastFrames = got;
      timeline.problems = problems;
      await cdp.send("Page.stopScreencast").catch(() => {});
      ffmpeg.stdin.end();
      await ffmpegDone;
      writeFileSync(join(out, "timeline.json"), JSON.stringify(timeline, null, 2));
      await context.close();
      await browser.close();
      return timeline;
    },
    async abort(err) {
      console.error("Recording stopped:", err?.message ?? err);
      try {
        await page.screenshot({ path: join(out, "failed.png") });
      } catch {}
      clearInterval(timer);
      timeline.duration = Number(t().toFixed(3));
      timeline.failed = String(err?.message ?? err);
      timeline.problems = problems;
      try {
        ffmpeg.stdin.end();
        await ffmpegDone;
      } catch {}
      writeFileSync(join(out, "timeline.json"), JSON.stringify(timeline, null, 2));
      await browser.close().catch(() => {});
    },
  };
  return rec;
}

export const demoRoot = resolve(here, "..");
