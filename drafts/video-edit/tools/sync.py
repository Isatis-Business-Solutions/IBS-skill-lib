"""Find how much later (seconds) a separate microphone started than the camera, by matching loudness changes.
usage: sync.py camera.mp4 mic.wav  ->  {"offset": 1.23, "confidence": 12.0}"""
import json, subprocess, sys
import numpy as np

RATE, HOP = 8000, 40  # 5 ms steps

def onsets(f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", f, "-vn", "-ac", "1", "-ar", str(RATE), "-t", "600", "-f", "s16le", "-"],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    x = x[: len(x) // HOP * HOP].reshape(-1, HOP)
    e = np.log(np.sqrt((x ** 2).mean(1)) + 1e-3)
    d = np.maximum(np.diff(e), 0)
    return (d - d.mean()) / (d.std() + 1e-9)

cam, mic = onsets(sys.argv[1]), onsets(sys.argv[2])
n = 1 << (len(cam) + len(mic)).bit_length()
c = np.fft.irfft(np.fft.rfft(cam, n) * np.conj(np.fft.rfft(mic, n)), n)
k = int(np.argmax(c))
peak = c[k]
rest = np.delete(c, [(k + i) % n for i in range(-40, 41)])  # the best match elsewhere
lag = k if k < n // 2 else k - n
print(json.dumps({"offset": round(lag * HOP / RATE, 3), "confidence": round(float(peak / max(rest.max(), 1e-9)) * 2, 1)}))
