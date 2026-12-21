"""Verify automatic production and resume against a running isolated service."""

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def produce():
    result = subprocess.run(
        [
            ROOT / "simstudio",
            "produce",
            "--reference",
            "B005-1,B006-2",
            "--count",
            "2",
            "--width",
            "270",
            "--height",
            "480",
            "--fps",
            "24",
            "--json",
        ],
        cwd=ROOT,
        check=False,
        capture_output=True,
    )
    assert result.returncode == 0, (result.stdout, result.stderr)
    return json.loads(result.stdout)


if __name__ == "__main__":
    first = produce()
    manifest = json.loads((ROOT / first["manifest"]).read_text())
    assert len(manifest["runtime"]) == 64
    assert len(first["videos"]) == 2
    assert [c["gap"] for c in manifest["scenes"]] == [90, 30]
    for item, scene, report in zip(
        first["videos"], manifest["scenes"], manifest["preflight"], strict=True
    ):
        video = ROOT / item["path"]
        assert video.stat().st_size == item["bytes"] > 0
        assert json.loads(video.with_suffix(".json").read_text()) == scene
        assert json.loads(video.with_suffix(".qa.json").read_text())["passed"]
        assert report["chamber"]["burstAt"] is not None
    assert produce() == first
    print(first["manifest"])
