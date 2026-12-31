"""Audit a built, offline Studio runtime. Run from the repository root."""

import argparse
import base64
import csv
import hashlib
import io
import json
import re
import time
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import Error as PlaywrightError

from backend.media import runtime
from backend.schema import ROOT, Scene


def cases():
    catalog = json.loads((ROOT / "packages/contract.json").read_text())["templates"]
    defaults = {t["id"]: t["defaults"] for t in catalog}
    yield from defaults.items()
    for row in json.loads((ROOT / "packages/review.json").read_text()):
        yield (
            row["files"][0],
            (
                defaults[row["template"]]
                | row.get("settings", {})
                | row.get("presentation", {})
            ),
        )


def audit(page, config, previews):
    Scene.model_validate(config)
    report = page.evaluate("c => check(c)", config)
    replay = page.evaluate("c => check(c)", config)
    if replay != report:
        raise ValueError("Repeated preflight differs")
    if previews:
        scene = config | {"width": 270, "height": 480}
        page.evaluate("c => load(c)", scene)
        count = scene["fps"] * scene["duration"]
        frames = []
        for fraction in (0.04, 0.25, 0.52, 0.78, 0.98):
            data = page.evaluate("i => frame(i)", int(fraction * count))
            frames.append(Image.open(io.BytesIO(base64.b64decode(data))).convert("RGB"))
        a = np.stack([np.asarray(f.resize((90, 160)), dtype=float) for f in frames])
        report["motion"] = float(np.abs(np.diff(a, axis=0)).mean())
        report["contrast"] = float(a.std(axis=(1, 2, 3)).min())
        report["cues"] = page.evaluate("cues().length")
        strip = Image.new("RGB", (1350, 480))
        for i, f in enumerate(frames):
            strip.paste(f, (270 * i, 0))
        strip.save(previews, quality=92)
    return report


def main(page):
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=ROOT / "storage/audit")
    parser.add_argument("--only", nargs="+")
    args = parser.parse_args()
    out = args.output
    out.mkdir(exist_ok=True, parents=True)
    build = hashlib.sha256((ROOT / "dist/runtime.js").read_bytes()).hexdigest()
    failures = 0
    catalog = list(cases())
    names = {n for n, _ in catalog}
    if len(names) != len(catalog) or any(
        not re.fullmatch(r"[A-Za-z0-9_-]+", n) for n in names
    ):
        parser.error("Duplicate or unsafe case ID")
    if args.only and set(args.only) - names:
        parser.error(f"Unknown cases: {sorted(set(args.only) - names)}")
    selected = [(n, c) for n, c in catalog if not args.only or n in args.only]
    for name, config in selected:
        target = out / (name + ".json")
        preview = out / (name + ".jpg") if name == config["template"] else None
        digest = hashlib.sha256(json.dumps(config, sort_keys=True).encode()).hexdigest()
        if target.exists():
            prior = json.loads(target.read_text())
            if (
                prior.get("runtime") == build
                and prior.get("digest") == digest
                and "error" not in prior
                and (not preview or preview.exists())
            ):
                failures += bool(prior["warnings"])
                continue
        t = time.monotonic()
        row = {
            "runtime": build,
            "digest": digest,
            "name": name,
            "template": config["template"],
            "seed": config["seed"],
            "duration": config["duration"],
        }
        try:
            row.update(audit(page, config, preview))
        except (ValueError, OSError, PlaywrightError) as exc:
            row["error"] = str(exc)
        row["elapsed"] = time.monotonic() - t
        if row.get("error") or row.get("warnings"):
            failures += 1
            print(name, row.get("error") or row.get("warnings"), flush=True)
        part = target.with_suffix(".tmp")
        part.write_text(json.dumps(row, indent=2))
        part.replace(target)
    if not args.only:
        columns = [
            "name",
            "template",
            "seed",
            "duration",
            "steps",
            "events",
            "score",
            "cues",
            "motion",
            "contrast",
            "warnings",
            "error",
            "digest",
            "runtime",
        ]
        with (out / "summary.csv.tmp").open("w", newline="") as f:
            writer = csv.DictWriter(
                f, fieldnames=columns, extrasaction="ignore", lineterminator="\n"
            )
            writer.writeheader()
            for name, _ in selected:
                writer.writerow(json.loads((out / (name + ".json")).read_text()))
        (out / "summary.csv.tmp").replace(out / "summary.csv")
    print(
        "Checked",
        len(selected),
        "cases including cached results. Cases requiring attention",
        failures,
    )
    return int(bool(failures))


if __name__ == "__main__":
    with runtime() as page:
        raise SystemExit(main(page))
