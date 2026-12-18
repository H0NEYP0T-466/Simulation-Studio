import json
import multiprocessing as mp
import os
import shutil
import signal
import tempfile
import time
from multiprocessing.process import BaseProcess

from .db import DATA, claim, ident, initialize, jobs, progress, read, settings
from .media import render
from .schema import Scene, templates


def execute(job):
    os.setsid()
    c = Scene(**job["config"])
    last = 0.0

    def report(frame):
        nonlocal last
        if time.time() - last > 0.4 or frame == c.fps * c.duration:
            if not progress(job, frame=frame):
                raise RuntimeError("Job no longer owned")
            last = time.time()

    try:
        with tempfile.TemporaryDirectory(
            dir=DATA, prefix="tmp-" + job["worker"]
        ) as folder:
            from pathlib import Path

            final, qa = render(c, Path(folder), report)
            name = job["id"] + "-" + str(job["attempt"])
            n, category, d, _ = templates[c.template]
            info = {
                "title": c.name,
                "description": f"{n} • {d} Seed {c.seed}",
                "category": category,
                "tags": [category, "Simulation"],
                "hashtags": ["#Physics", "#" + n.replace(" ", "")],
                "favorite": False,
                "publishing": "draft",
            }
            file = name + final.suffix
            final.replace(DATA / file)
            (Path(folder) / "thumbnail.png").replace(DATA / (name + ".png"))
            if not progress(
                job,
                status="completed",
                report=qa,
                info=info,
                file=file,
                size=(DATA / file).stat().st_size,
            ):
                (DATA / file).unlink()
                (DATA / (name + ".png")).unlink()
    except Exception as exc:  # noqa: BLE001 - isolate failed render processes at the job boundary
        progress(job, status="failed", error=str(exc).split("\n")[0][:400])
        print(json.dumps({"job": job["id"], "error": str(exc)}), flush=True)


def main():
    initialize()
    active: dict[str, tuple[BaseProcess, dict]] = {}
    stopping = False

    def stop(*args):
        nonlocal stopping
        stopping = True

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    while active or not stopping:
        for worker, (proc, j) in list(active.items()):
            row = read(jobs, j["id"])
            if (
                (
                    time.time() - j["started"] > 3600
                    or row["worker"] != worker
                    or row["status"] == "cancelled"
                    or time.time() - row["heartbeat"] > 80
                )
                and proc.is_alive()
                and proc.pid is not None
            ):
                try:
                    os.killpg(proc.pid, signal.SIGKILL)
                except ProcessLookupError:
                    proc.kill()
            if not proc.is_alive():
                proc.join()
                progress(j, status="failed", error="Worker exited or timed out")
                for path in DATA.glob("tmp-" + worker + "*"):
                    shutil.rmtree(path, ignore_errors=True)
                print(
                    json.dumps(
                        {"job": j["id"], "status": read(jobs, j["id"])["status"]}
                    ),
                    flush=True,
                )
                del active[worker]
        if (
            not stopping
            and len(active) < read(settings, "defaults")["config"]["workers"]
        ) and (job := claim(ident())):
            proc = mp.get_context("spawn").Process(target=execute, args=(dict(job),))
            proc.start()
            active[job["worker"]] = (proc, job)
        time.sleep(0.5)


if __name__ == "__main__":
    main()
