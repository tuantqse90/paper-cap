# The demo clip

`docs/papercap-demo.mp4` is a scripted run through the live site, recorded from
headless Chrome, with a Microsoft TTS voice and captions that follow it word by
word. These are the scripts that make it.

You need Node, Google Chrome, ffmpeg and [uv](https://docs.astral.sh/uv/).

```bash
cd demo && npm install
uv run --with edge-tts python tts.py narration.en.json voice-en   # the voice, one mp3 a line
node demo.mjs --url https://papercap.nerfdev.com/ --out runs/live  # record, about two and a half minutes
node build.mjs --run runs/live --out out/papercap-demo.mp4         # lay the voice, write the clip
./review.sh out/papercap-demo.mp4 4                                # contact sheets, to look it over
```

- `narration.en.json`: what is said. `speak` holds how a name or a figure sounds.
- `demo.mjs`: what is pointed at and clicked, and when each line is said.
- `lib/overlay.js`: what the video adds on top of the site (caption band, cursor, share card).
  The site is not changed, except that the map and the treemap stop above the band.
- `lib/recorder.mjs`: Chrome's screencast piped to ffmpeg at 30 fps, and the timeline.

The first twenty seconds stay on the map and the list; the rest walks through
the boards, sorting, search, a token page, a wallet, the share card, the
widget and the method. Nothing is cut. A wait of more than a second would run
fast with a mark on screen; this recording had none, so the clip is the
recording with the voice laid in.

The voice reads the two totals of the memecoin board. They change when the
board is rebuilt: `demo.mjs` stops before recording when the page and `hero1`
disagree. Put the new figures in `hero1` and in `speak`, run `tts.py`, record
again.

Connect wallet is pointed at, not pressed: the recording browser has no wallet.
