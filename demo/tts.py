"""Microsoft Edge TTS: one mp3 and one word-timing JSON per narration line.

usage: uv run --with edge-tts python tts.py narration.json out_dir
narration.json: {"voice": "...", "rate": "+8%", "speak": {"written": "as it sounds"}, "lines": {"id": "text", ...}}
The voice reads each line with the `speak` replacements applied; the caption keeps the written form.
Only lines whose text (or voice/rate) changed are generated again.
"""
import asyncio, hashlib, json, os, sys
import edge_tts

async def one(key, shown, speak, voice, rate, pitch, out):
    text = shown
    for written, sounds in speak.items():
        text = text.replace(written, sounds)
    sig = hashlib.sha1(f"{voice}|{rate}|{pitch}|{text}".encode()).hexdigest()[:12]
    meta_path = os.path.join(out, f"{key}.json")
    mp3_path = os.path.join(out, f"{key}.mp3")
    if os.path.exists(meta_path) and os.path.exists(mp3_path):
        with open(meta_path) as f:
            if json.load(f).get("sig") == sig:
                return
    for attempt in range(4):
        try:
            com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
            words, audio = [], bytearray()
            async for chunk in com.stream():
                if chunk["type"] == "audio":
                    audio.extend(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    words.append({"t": chunk["offset"] / 1e7, "d": chunk["duration"] / 1e7, "w": chunk["text"]})
            if not audio:
                raise RuntimeError("no audio")
            with open(mp3_path, "wb") as f:
                f.write(audio)
            with open(meta_path, "w") as f:
                json.dump({"sig": sig, "text": shown, "spoken": text, "words": words}, f, ensure_ascii=False)
            print("tts", key, len(words), "words")
            return
        except Exception as err:  # the service drops a connection now and then
            print("retry", key, err, file=sys.stderr)
            await asyncio.sleep(1.5 * (attempt + 1))
    raise SystemExit(f"TTS failed for {key}")

async def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    with open(src) as f:
        spec = json.load(f)
    sem = asyncio.Semaphore(4)
    async def guarded(k, t):
        async with sem:
            await one(k, t, spec.get("speak", {}), spec["voice"], spec.get("rate", "+0%"), spec.get("pitch", "+0Hz"), out)
    await asyncio.gather(*(guarded(k, t) for k, t in spec["lines"].items()))

asyncio.run(main())
