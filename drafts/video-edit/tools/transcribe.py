"""Word-level transcript with faster-whisper.
usage: transcribe.py projects/<name> [--language nl] [--model large-v3-turbo] [--prompt "names, jargon"]
Writes transcript.json: {"language", "model", "words": [{"w", "s", "e", "p"}]} (seconds in source.mp4)."""
import argparse, json, os, pathlib

a = argparse.ArgumentParser()
a.add_argument("project"); a.add_argument("--language"); a.add_argument("--model", default="large-v3-turbo")
a.add_argument("--prompt", help="names and jargon that will be spoken, and how to spell them")
a = a.parse_args()
root = pathlib.Path(a.project)
from faster_whisper import WhisperModel
import ctranslate2

gpu = ctranslate2.get_cuda_device_count() > 0
model = WhisperModel(a.model, device="cuda" if gpu else "cpu", compute_type="float16" if gpu else "int8", cpu_threads=os.cpu_count() or 4)
print(f"{a.model} on {'GPU' if gpu else 'CPU'}", flush=True)
segments, info = model.transcribe(str(root / "build/source.wav"), language=a.language, word_timestamps=True, initial_prompt=a.prompt,
                                  vad_filter=True, condition_on_previous_text=False)
words = []
for seg in segments:
    for w in seg.words or []:
        if w.word.strip():
            words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 2)})
    print(f"{seg.end / max(info.duration, 1e-9):4.0%} {seg.text.strip()[:90]}", flush=True)
if not words:
    raise SystemExit("error: no speech found")
out = root / "transcript.json"
out.write_text(json.dumps({"language": info.language, "model": a.model, "words": words}, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
print(f"{len(words)} words, language {info.language} → {out}")
