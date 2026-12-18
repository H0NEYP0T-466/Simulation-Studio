"""Exercise a running worker through its local REST service."""

import io
import json
import os
import time
import zipfile
from pathlib import Path

import httpx

url = os.getenv("STUDIO_URL", "http://127.0.0.1:8118") + "/api/v1/"
client = httpx.Client(base_url=url, timeout=60)


def call(method, path, **kwargs):
    r = client.request(method, path, **kwargs)
    r.raise_for_status()
    return r


templates = call("GET", "templates").json()
assert len(templates) >= 5
selection = os.getenv("STUDIO_TEMPLATE_IDS", "")
if selection:
    by_id = {t["id"]: t for t in templates}
    templates = [by_id[k] for k in selection.split(",")]
scenes = [dict(t["defaults"], duration=2, width=360, height=640) for t in templates]
if not selection:
    scenes[0].update(duration=1, width=1080, height=1920, fps=30)
    scenes[3].update(duration=1, width=1080, height=1920, fps=60)
    scenes[-1].update(format="webm", audio=False)
ids = call("POST", "render/batch", json=scenes).json()["ids"]
print(ids, flush=True)
results = []
for i, c in zip(ids, scenes):
    for _ in range(360):
        j = call("GET", "render/jobs/" + i).json()
        if j["status"] in ("completed", "failed"):
            break
        time.sleep(1)
    print(j["status"], j["error"], j["elapsed"], flush=True)
    assert j["status"] == "completed" and j["report"]["passed"]
    assert j["frame"] == c["fps"] * c["duration"]
    assert len(call("GET", "content/" + i + "/download").content) == j["size"]
    results.append(j)
out = "selected" if selection else "results"
Path(f"storage/{out}.json").write_text(json.dumps(results, indent=2))
for offset in range(0, len(ids), 100):
    chunk = ids[offset : offset + 100]
    with zipfile.ZipFile(
        io.BytesIO(call("POST", "content/export", json=chunk).content)
    ) as z:
        assert len(z.namelist()) == 8 * len(chunk) and z.testzip() is None
