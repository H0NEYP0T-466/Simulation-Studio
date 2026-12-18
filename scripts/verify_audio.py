"""Verify encoded audio against replayed cue times in the last integration run."""

import json
import tempfile
import wave
from pathlib import Path

import numpy as np

from backend.db import DATA
from backend.media import mix, output, runtime
from backend.schema import ROOT, Scene


def compare(page, job):
    c = Scene.model_validate(job["config"])
    if not c.audio:
        return
    page.evaluate("x=>load(x)", job["config"])
    page.evaluate("i=>{frame(i)}", c.fps * c.duration - 1)
    cues = page.evaluate("cues()")
    with tempfile.TemporaryDirectory(dir=DATA) as folder:
        path = Path(folder) / "reference.wav"
        mix(path, c, cues)
        with wave.open(str(path)) as f:
            reference = (
                np.frombuffer(f.readframes(f.getnframes()), "<i2").astype(float) / 32768
            )
    pcm = np.frombuffer(
        output(
            "ffmpeg", "-v", "error", "-i", DATA / job["file"], "-vn", "-f", "f32le", "-"
        ),
        np.float32,
    )
    score = float(np.corrcoef(reference, pcm[: len(reference)])[0, 1])
    print(c.template, len(cues), round(score, 5))
    assert score > 0.95


if __name__ == "__main__":
    with runtime() as browser:
        for row in json.loads((ROOT / "storage/results.json").read_text()):
            compare(browser, row)
