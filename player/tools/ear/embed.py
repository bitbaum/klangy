"""embed.py MODELDIR AUDIODIR FFMPEG OUT.npz : one vector of 512 numbers for each recording.

The model is vibe-embed 1.2 (Hugging Face, Divi19/vibe-embed, Apache-2.0); MODELDIR holds its audio_encoder_int8.onnx and
parity.json. Needs numpy and onnxruntime. About a minute for 138 recordings. Then write.py."""
import json, subprocess, sys, time
from pathlib import Path
import numpy as np
import onnxruntime as ort

model, audio, ffmpeg, out = sys.argv[1:]
o = ort.SessionOptions(); o.intra_op_num_threads = 2; o.inter_op_num_threads = 1
s = ort.InferenceSession(f"{model}/audio_encoder_int8.onnx", o, providers=["CPUExecutionProvider"])
run = lambda x: s.run(None, {"audio_32k": x.astype(np.float32)})[0]

# is it the model its author means? their own reference sound and answer
t = np.arange(320000) / 32000
mine = run((0.1 * np.sin(2 * np.pi * (220 * t + 50 * t ** 2)))[None])[0]
ref = np.array(json.load(open(f"{model}/parity.json"))["audio"]["mn20_as"])
cos = float(mine @ ref / np.linalg.norm(mine) / np.linalg.norm(ref))
print("agrees with the author's reference:", round(cos, 5), flush=True)
assert cos > 0.99

R, W = 32000, 320000
ids, vecs = [], []
t0 = time.time()
for f in sorted(Path(audio).glob("*.mp3")):
    raw = subprocess.run([ffmpeg, "-v", "error", "-i", str(f), "-f", "f32le", "-ac", "1", "-ar", str(R), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    whole = len(x) // W
    parts = [run(x[i * W:min(whole, i + 6) * W].reshape(-1, W)) for i in range(0, whole, 6)]
    if len(x) - whole * W >= 2 * R:
        parts.append(run(x[whole * W:][None]))
    v = np.concatenate(parts).mean(0)
    ids.append(f.stem); vecs.append(v / np.linalg.norm(v))
    if len(ids) % 20 == 0:
        print(len(ids), round(time.time() - t0), "s", flush=True)
np.savez(out, ids=np.array(ids), v=np.array(vecs, np.float32))
print("done", len(ids), round(time.time() - t0), "s")
