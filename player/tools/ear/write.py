"""write.py EMBEDDINGS.npz : puts what the music model heard into data/music-sound.json, 32 whole numbers a recording.

EMBEDDINGS.npz comes from embed.py (ids, v: one vector of 512 each). axes.npz holds the 32 axes, found once on the first
138 recordings and kept, so that a recording added later is comparable with the others."""
import json, sys
from pathlib import Path
import numpy as np

here = Path(__file__).resolve().parent
file = here.parents[1] / "data" / "music-sound.json"
axes, heard = np.load(here / "axes.npz"), np.load(sys.argv[1])
q = np.clip(np.round((heard["v"] - axes["mean"]) @ axes["axes"].T * axes["scale"]), -127, 127).astype(int)
data = json.loads(file.read_text())
n = 0
for name, row in zip(heard["ids"].tolist(), q.tolist()):
    if name in data["tracks"]:
        data["tracks"][name]["ear"] = row
        n += 1
line = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
rows = ",\n".join(f"{line(k)}: {line(v)}" for k, v in data.pop("tracks").items())
head = "".join(f"{line(k)}: {line(v)},\n" for k, v in data.items())
file.write_text(f'{{\n{head}"tracks": {{\n{rows}\n}}\n}}\n')
print(n, "recordings")
