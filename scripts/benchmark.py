"""Exercise actual browser, shared runtime and encoder. Run from the repository root with python -m scripts.benchmark."""

import json
import resource
import subprocess
import tempfile
import time
from pathlib import Path

from backend.media import render, runtime
from backend.schema import ROOT, Scene, registry


def usage():
    return [
        resource.getrusage(t) for t in [resource.RUSAGE_SELF, resource.RUSAGE_CHILDREN]
    ]


def cpu(measures):
    return sum(x.ru_utime + x.ru_stime for x in measures)


def measure():
    rows = []
    with runtime() as page:
        version = page.context.browser.version
        for item in registry():
            for n in (10, 50, 100):
                scene = item["defaults"] | {
                    "count": n,
                    "duration": 5,
                    "width": 360,
                    "height": 640,
                }
                ms = page.evaluate(
                    """c=>{check(c);const start=performance.now(); for(let i=0;i<4;i++)check(c);return performance.now()-start}""",
                    scene,
                )
                rows.append(
                    {
                        "template": item["id"],
                        "count": n,
                        "steps_per_second": round(4800000 / ms),
                    }
                )
    start = usage()
    with tempfile.TemporaryDirectory(dir=ROOT / "storage") as tmp:
        c = Scene(width=720, height=1280, duration=2)
        t = time.monotonic()
        path, report = render(c, Path(tmp), lambda i: None)
        elapsed = time.monotonic() - t
        end = usage()
        # Independent transcoding workload, includes demux and decoding.
        enc = time.monotonic()
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                path,
                "-an",
                "-threads",
                "2",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "19",
                "-f",
                "null",
                "-",
            ],
            check=True,
        )
        enc = time.monotonic() - enc
    return {
        "chromium": version,
        "updates": rows,
        "render_seconds": elapsed,
        "render_fps": 60 / elapsed,
        "cpu_seconds": cpu(end) - cpu(start),
        "max_rss_kib": [x.ru_maxrss for x in end],
        "transcode_fps": 60 / enc,
        "quality": report,
    }


if __name__ == "__main__":
    result = measure()
    (ROOT / "benchmarks/local.json").write_text(json.dumps(result, indent=2))
    print(result)
