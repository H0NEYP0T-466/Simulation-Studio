"""Structured local client. All mutations go through the versioned API."""

import hashlib
import json
import math
import os
import re
import sys
import time
from pathlib import Path
from typing import Annotated

import httpx
import typer

app = typer.Typer(no_args_is_help=True)
templates = typer.Typer()
jobs = typer.Typer()
content = typer.Typer()
for name, group in [("templates", templates), ("jobs", jobs), ("content", content)]:
    app.add_typer(group, name=name)
client = httpx.Client(
    base_url=os.getenv("STUDIO_URL", "http://127.0.0.1:8118") + "/api/v1/",
    timeout=120,
    trust_env=False,
)


def request(path, data=None, method=None, key=None):
    r = client.request(
        method or ("POST" if data is not None else "GET"),
        path,
        json=data,
        headers={"Idempotency-Key": key} if key else {},
    )
    r.raise_for_status()
    return r


def call(path, data=None, **kwargs):
    return request(path, data, **kwargs).json()


def emit(value):
    print(json.dumps(value, indent=None if "--json" in sys.argv else 2))


def scenes(path: Path):
    files = sorted(path.glob("*.json")) if path.is_dir() else [path]
    if not files or len(files) > 200:
        raise ValueError("Expected 1–200 JSON files")
    return [json.loads(f.read_text()) for f in files]


@app.command()
def health():
    emit(call("health"))


@templates.command("list")
def catalog(grouped: bool = False):
    """Use --grouped for a compact gallery with selectable variants."""
    emit(call("templates?grouped=true" if grouped else "templates"))


@templates.command()
def families():
    """List grouped templates and their selectable design IDs."""
    emit(call("templates/families"))


@templates.command()
def schema(template: str, brief: bool = False, variant: str = ""):
    """Use --brief for one template's editable parameters and bounds."""
    from urllib.parse import urlencode

    suffix = (
        "?" + urlencode({"brief": brief, "variant": variant})
        if variant
        else ("?brief=true" if brief else "")
    )
    emit(call(f"templates/{template}/schema{suffix}"))


@app.command()
def generate(
    variant: str = "",
    template: str = "escape_circle",
    count: int = 1,
    seed: int = 42,
    output: Path = Path("storage/configs"),
    duration: int = 10,
    width: int = 1080,
    height: int = 1920,
    fps: int = 30,
    vary: bool = True,
    unique: str = "Scenes",
    avoid_history: bool = False,
    region: str = "World",
    countries: str = "",
    difficulty: str = "All",
    reveal: str = "Mixed",
    flags_per_video: int = 2,
    distinct_flags: bool = True,
):
    """Provide comma-separated template IDs for round robin generation."""
    rows = call(
        "simulations/generate",
        {
            "templates": template.split(","),
            **({"variant": variant} if variant else {}),
            "count": count,
            "seed": seed,
            "vary": vary,
            "unique": unique,
            "avoid_history": avoid_history,
            "flags": {
                "region": region,
                "countries": countries,
                "difficulty": difficulty,
                "reveal": reveal,
                "rounds": flags_per_video,
                "distinct_flags": distinct_flags,
            },
            "overrides": {
                "duration": duration,
                "width": width,
                "height": height,
                "fps": fps,
            },
        },
    )
    output.mkdir(parents=True, exist_ok=True)
    targets = [output / f"{c['template']}-{c['seed']}.json" for c in rows]
    if any(p.exists() for p in targets):
        raise ValueError("Choose a fresh output directory or seed range")
    for c, p in zip(rows, targets):
        with p.open("x") as f:
            json.dump(c, f, indent=2)
    emit({"count": len(rows), "path": str(output)})


def reviewed() -> list[dict]:
    path = Path(__file__).resolve().parent / "packages" / "review.json"
    return json.loads(path.read_text())


def extras() -> list[dict]:
    path = Path(__file__).resolve().parent / "packages" / "extras.json"
    return json.loads(path.read_text())


@templates.command("extras")
def list_extras(search: str = ""):
    """Find sampled scenes, including compilations and unavailable files."""
    term = search.strip().casefold()
    emit([
        row for row in extras()
        if term in " ".join([row["id"], row["note"], *row["refs"]]).casefold()
    ])


def expand_references(reference: str) -> list[str]:
    groups = {row["id"].upper(): row for row in extras()}
    result = []
    for token in reference.split(","):
        key = token.strip().upper()
        row = groups.get(key)
        if row is None:
            result.append(key)
        elif not row["refs"]:
            raise ValueError(f"{row['id']} has no playable recipe. {row['note']}")
        else:
            result.extend(row["refs"])
    return result


@templates.command("coverage")
def coverage():
    """Summarize the manual review ledger against the frozen archive inventory."""
    root = Path(__file__).resolve().parent / "packages"
    index = json.loads((root / "archive-index.json").read_text())
    installed = {
        t["id"] for t in json.loads((root / "contract.json").read_text())["templates"]
    }
    rows = reviewed()
    used = {row["template"] for row in rows}
    counts = index["cut_counts"]
    inventory = {
        f"{key}-{n}" for key, count in counts.items() for n in range(1, count + 1)
    }
    listed = [cut for row in rows for cut in row["files"]]
    sources = extras()
    identified = {row["id"] for row in sources}
    playable = {row["id"] for row in sources if row["refs"]}
    sampled = set(listed) | playable
    unavailable = set(index["unreadable"])
    if (
        len(set(listed)) != len(listed)
        or len(identified) != len(sources)
        or not identified <= inventory
        or not identified - playable <= unavailable
        or not {ref for row in sources for ref in row["refs"]} <= set(listed)
        or sampled & unavailable
        or not set(index["partial"]) <= sampled
        or not (sampled | unavailable) <= inventory
        or not used <= installed
    ):
        raise ValueError(
            "Review ledger conflicts with the inventory or installed templates"
        )
    pending = inventory - sampled - unavailable
    numbered = {f for f in counts if f[1:].isdigit()}
    remaining = {cut.split("-")[0] for cut in pending}
    emit(
        {
            "review_method": "Visual frame samples. Full playback and reference audio remain unverified.",
            "installed_templates": len(installed),
            "templates_used": len(used),
            "recipes": len(rows),
            "indexed_files": len(inventory),
            "visually_sampled": len(sampled),
            "unreadable": index["unreadable"],
            "partial_among_sampled": index["partial"],
            "pending_files": len(pending),
            "numbered_folders": len(numbered),
            "numbered_folders_accounted_for": len(numbered - remaining),
            "pending_unnumbered_files": sum(c[1:4] == "ext" for c in pending),
            "next_folders": [
                min(f for f in remaining if f.startswith(archive))
                for archive in ("A", "B")
                if any(f.startswith(archive) for f in remaining)
            ],
        }
    )


@templates.command("reviewed")
def review(search: str = "", folder: str = "", brief: bool = False):
    """Inspect recipes offline. Use --brief for one cut ID and template per recipe."""
    rows = reviewed()
    by_cut = {key: row for row in rows for key in row["files"]}
    chosen = (
        folder_references(folder, rows, batch=False)
        if folder
        else [r["files"][0] for r in rows]
    )
    term = search.casefold()
    result = []
    for cut in chosen:
        row = by_cut[cut]
        if (
            term
            not in " ".join(
                [
                    row["template"],
                    row["observation"],
                    row.get("presentation", {}).get("name", ""),
                    *row["files"],
                    *row.get("settings", {}),
                    *map(str, row.get("settings", {}).values()),
                ]
            ).casefold()
        ):
            continue
        result.append({"reference": cut, "template": row["template"]} if brief else row)
    emit(result)


@templates.command("review-page")
def review_page(output: Path = Path("storage/productions")):
    """Build an offline comparison page for local reviewed-reference exports."""
    from scripts.review_page import build

    emit(build(output, reviewed()))


def checked_scenes(rows: list[dict]) -> list[dict]:
    reports: list[dict] = []
    # Bound wall time per HTTP call as well as respecting the server's work budget.
    while len(reports) < len(rows):
        batch: list[dict] = []
        total = 0
        for c in rows[len(reports) :]:
            cost = c["count"] * c["duration"]
            if batch and (total + cost > 16000 or len(batch) >= 20):
                break
            total += cost
            batch.append(c)
        result = call("simulations/preflight-batch", batch)
        if len(result) != len(batch):
            raise ValueError("Incomplete preflight response")
        reports.extend(result)
    for c, r in zip(rows, reports, strict=True):
        if (
            c["goal"] == "Fill & burst"
            and r.get("chamber", {}).get("burstAt") is None
            or c["goal"] == "Finish"
            and not r.get("result", {}).get("success")
            or r["warnings"]
        ):
            raise ValueError(
                f"Preflight rejected {c['template']} seed {c['seed']}. {r['warnings']} Try a different seed or a longer duration."
            )
    return reports


def collect(job_id: str, folder: Path, scene: dict) -> dict:
    job = call("render/jobs/" + job_id)
    status = job["status"]
    if status in ("failed", "cancelled"):
        raise ValueError(f"{job_id} {status}. {job.get('error') or ''}")
    if status != "completed":
        return {}
    if job["config"] != scene or not job["report"]["passed"]:
        raise ValueError(f"Configuration mismatch or failed QA for {job_id}")
    target = folder / (job_id + ".mp4")
    part = target.with_suffix(".part")
    for output in (
        target,
        part,
        target.with_suffix(".json"),
        target.with_suffix(".qa.json"),
    ):
        if output.is_symlink():
            raise ValueError("Refusing symlinked production output")
    if not target.exists():
        with client.stream("GET", f"content/{job_id}/download") as r:
            if r.is_error:
                r.read()
            r.raise_for_status()
            with part.open("wb") as f:
                for chunk in r.iter_bytes():
                    f.write(chunk)
        if part.stat().st_size != job["size"]:
            raise ValueError(f"Short download for {job_id}")
        part.replace(target)
    if target.stat().st_size != job["size"]:
        raise ValueError(f"File size mismatch for {job_id}")
    target.with_suffix(".json").write_text(json.dumps(scene, indent=2))
    target.with_suffix(".qa.json").write_text(json.dumps(job["report"], indent=2))
    return {
        "id": job_id,
        "path": str(target),
        "bytes": job["size"],
        "warnings": job["report"]["warnings"],
    }


def folder_references(
    folders: str, recipes: list[dict], *, batch: bool = True
) -> list[str]:
    """Choose one exact cut per reviewed rule, retaining input folder order."""
    by_folder: dict[str, list[tuple[int, str]]] = {}
    for index, row in enumerate(recipes):
        for cut in row["files"]:
            by_folder.setdefault(cut.split("-")[0], []).append((index, cut))
    result: list[str] = []
    seen: set[int] = set()
    for token in folders.upper().split(","):
        match = re.fullmatch(r"([AB])([0-9]{3})(?:-([AB])([0-9]{3}))?", token.strip())
        if not match:
            raise ValueError("Choose numbered folders such as A045,B041 or A065-A070")
        prefix, first, end_prefix, last = match.groups()
        if end_prefix and (end_prefix != prefix or last < first):
            raise ValueError("Use ascending ranges in one archive, e.g. A065-A070")
        for number in range(int(first), int(last or first) + 1):
            folder = f"{prefix}{number:03d}"
            if folder not in by_folder:
                raise ValueError(f"No reviewed recipe for {folder}")
            for index, cut in by_folder[folder]:
                if index not in seen:
                    seen.add(index)
                    result.append(cut)
    if batch and len(result) > 200:
        raise ValueError("Split the selection into batches of up to 200 recipes")
    return result


def planned_batches(folders: str, size: int, recipes: list[dict]) -> list[dict]:
    """Use compact folder ranges only when they recover the exact cut sequence."""
    if not 1 <= size <= 200:
        raise ValueError("Choose a batch size between 1 and 200")
    cuts = folder_references(folders, recipes, batch=False)
    results = []
    for start in range(0, len(cuts), size):
        group = cuts[start : start + size]
        runs: list[list[str]] = []
        for code in dict.fromkeys(key.split("-")[0] for key in group):
            if (
                runs
                and code[0] == runs[-1][1][0]
                and int(code[1:]) == int(runs[-1][1][1:]) + 1
            ):
                runs[-1][1] = code
            else:
                runs.append([code, code])
        ranges = ",".join(a if a == b else f"{a}-{b}" for a, b in runs)
        if folder_references(ranges, recipes, batch=False) == group:
            args = ["--folder", ranges]
        else:
            args = ["--reference", ",".join(group), "--count", str(len(group))]
        results.append(
            {"count": len(group), "argv": ["./simstudio", "produce", *args, "--json"]}
        )
    return results


@templates.command("batches")
def batches(
    folder: Annotated[str, typer.Option(help="Reviewed folders or inclusive ranges")],
    size: Annotated[int, typer.Option(min=1, max=200)] = 20,
):
    """Plan bounded production commands offline. No rendering or job submission."""
    emit(planned_batches(folder, size, reviewed()))


def apply_parameters(rows: list[dict], raw: str) -> None:
    """Pin shared template controls after applying a recipe, before hashing and QA."""
    pins = json.loads(raw)
    if not isinstance(pins, dict) or not pins:
        raise ValueError("--params expects a nonempty JSON object")
    for name in sorted({row["template"] for row in rows}):
        controls = call(f"templates/{name}/schema?brief=true")["controls"]
        for key, value in pins.items():
            if key not in controls:
                raise ValueError(
                    f"{name} does not expose {key}. See templates schema {name}"
                )
            kind = controls[key]["type"]
            types = {
                "integer": (int,),
                "number": (float, int),
                "boolean": (bool,),
                "string": (str,),
            }
            if type(value) not in types.get(kind, ()) or (
                isinstance(value, float) and not math.isfinite(value)
            ):
                raise ValueError(f"{name}.{key} expects {kind}")
            spec = controls[key]
            if "enum" in spec and value not in spec["enum"]:
                raise ValueError(
                    f"Unsupported {name}.{key}. See templates schema {name}"
                )
            if kind in ("number", "integer") and not (
                spec.get("minimum", -math.inf) <= value <= spec.get("maximum", math.inf)
            ):
                raise ValueError(f"{name}.{key} out of range")
    for row in rows:
        row.update(pins)


@app.command()
def produce(
    variant: str = "",
    paddle: Annotated[
        str, typer.Option(help="Paddle profile, or Seeded to cycle profiles.")
    ] = "",
    arms: Annotated[int | None, typer.Option(min=2, max=12)] = None,
    template: str = "",
    reference: str = "",
    folder: Annotated[
        str,
        typer.Option(
            help="Reviewed folders or ranges, e.g. A065-A070,B069. One cut per distinct recipe."
        ),
    ] = "",
    preflight_only: Annotated[
        bool,
        typer.Option(
            "--preflight-only", help="Return checked scenes without submitting jobs."
        ),
    ] = False,
    count: Annotated[int | None, typer.Option(min=1, max=200)] = None,
    seed: int = 42,
    duration: int | None = None,
    width: int = 1080,
    height: int = 1920,
    fps: int = 30,
    output: Path = Path("storage/productions"),
    timeout: Annotated[int, typer.Option(min=1)] = 3600,
    params: Annotated[
        str,
        typer.Option(
            help="JSON object of shared template controls, applied after recipe settings."
        ),
    ] = "",
):
    """Generate, check, queue, wait and save MP4s. Repeat the same command to resume."""
    if sum(map(bool, (template, reference, folder))) != 1:
        raise ValueError("Choose exactly one of --template, --reference or --folder")
    recipes = reviewed()
    cuts = {key: r for r in recipes for key in r["files"]}
    refs = (
        folder_references(folder, recipes)
        if folder
        else expand_references(reference)
        if reference
        else []
    )
    for key in refs:
        if key not in cuts:
            raise ValueError(f"No reviewed recipe for {key}. See templates reviewed")
    if variant and not template:
        raise ValueError("--variant requires --template")
    names = [cuts[key]["template"] for key in refs] if refs else template.split(",")
    if count is None:
        count = len(names) if refs else 1
    if count > 200:
        raise ValueError("Split production into batches of at most 200")
    if len(names) > count:
        raise ValueError("Set --count at least as high as the number of inputs")
    opts = {
        "templates": names,
        **({"variant": variant} if variant else {}),
        "seed": seed,
        "count": count,
        "vary": True,
        "overrides": {
            "width": width,
            "height": height,
            "fps": fps,
            "duration": 10 if duration is None else duration,
            "format": "mp4",
        },
    }
    rows = call("simulations/generate", opts)
    if len(rows) != count:
        raise ValueError("Incomplete generation response")
    if refs:
        for i, c in enumerate(rows):
            recipe = cuts[refs[i % len(refs)]]
            if recipe["template"] != c["template"]:
                raise ValueError("Unexpected template order")
            c.update(recipe.get("settings", {}))
            c.update(recipe.get("presentation", {}))
            if duration is not None:
                c["duration"] = duration
    if params:
        if paddle or arms is not None:
            raise ValueError("Put paddle and arms inside --params when using it")
        apply_parameters(rows, params)
        if refs:
            for i, scene in enumerate(rows):
                recipe = cuts[refs[i % len(refs)]]
                rule = recipe.get("settings", {}).get("damage_rule")
                if rule and scene.get("damage_rule") != rule:
                    scene["name"] = "Swarm vs Solo"
    if paddle or arms is not None:
        # Explicit operator choices take precedence over reviewed preset settings.
        names = [row["template"] for row in rows]
        supported = {
            name
            for name in set(names)
            if "paddle" in call(f"templates/{name}")["parameters"]
        }
        if any(name not in supported for name in names):
            raise ValueError("Paddle overrides require a paddle template")
        for scene in rows:
            if paddle:
                scene["paddle"] = paddle.capitalize()
            if arms is not None:
                scene["arms"] = arms
    bundle = call("health").get("runtime")
    if not bundle:
        raise ValueError(
            "Missing runtime fingerprint. Build Studio and update the API before production."
        )
    key = (
        "produce-"
        + hashlib.sha256(
            json.dumps([bundle, refs, rows], sort_keys=True).encode()
        ).hexdigest()
    )
    reports = checked_scenes(rows)
    if preflight_only:
        emit(
            {
                "runtime": bundle,
                "references": [refs[i % len(refs)] for i in range(count)]
                if refs
                else [],
                "scenes": rows,
                "preflight": reports,
            }
        )
        return
    destination = output / key
    destination.mkdir(parents=True, exist_ok=True)
    ids = call("render/batch", rows, key=key)["ids"]
    if len(ids) != count or any(not re.fullmatch("[a-f0-9]{32}", i) for i in ids):
        raise ValueError("Invalid batch response")
    manifest = destination / "manifest.json"
    manifest.write_text(
        json.dumps(
            {
                "runtime": bundle,
                "ids": ids,
                "references": [refs[i % len(refs)] for i in range(count)]
                if refs
                else [],
                "scenes": rows,
                "preflight": reports,
            },
            indent=2,
        )
    )
    wait_for_exports(manifest, ids, rows, timeout)


@app.command()
def resume(manifest: Path, timeout: Annotated[int, typer.Option(min=1)] = 3600):
    """Collect existing MP4 jobs without generating scenes or submitting a new batch."""
    data = json.loads(manifest.read_text())
    if not isinstance(data, dict) or not data:
        raise ValueError("Expected a production manifest")
    ids, rows = data.get("ids"), data.get("scenes")
    if (
        not isinstance(ids, list)
        or not 1 <= len(ids) <= 200
        or any(
            not isinstance(i, str) or not re.fullmatch("[a-f0-9]{32}", i) for i in ids
        )
        or len(set(ids)) != len(ids)
        or not isinstance(rows, list)
        or len(rows) != len(ids)
        or not all(isinstance(row, dict) for row in rows)
    ):
        raise ValueError("Invalid production manifest")
    if not data.get("runtime") or data["runtime"] != call("health").get("runtime"):
        raise ValueError(
            "Runtime differs from the manifest. Use the original service build."
        )
    wait_for_exports(manifest, ids, rows, timeout)


def wait_for_exports(manifest: Path, ids: list[str], rows: list[dict], timeout: int):
    destination = manifest.parent
    pending = dict(zip(ids, rows, strict=True))
    results = {}
    deadline = time.monotonic() + timeout
    while pending:
        if time.monotonic() >= deadline:
            raise ValueError(
                f"Timed out. Jobs remain in queue. Use simstudio resume with {manifest}"
            )
        for job_id, scene in list(pending.items()):
            result = collect(job_id, destination, scene)
            if result:
                results[job_id] = result
                del pending[job_id]
        if pending:
            time.sleep(min(5, 1 + len(pending) / 25))
    emit({"manifest": str(manifest), "videos": [results[i] for i in ids]})


@app.command()
def validate(path: Path):
    rows = scenes(path)
    for c in rows:
        call("simulations/validate", c)
    emit({"valid": len(rows)})


@app.command()
def preflight(path: Path):
    emit(call("simulations/preflight-batch", scenes(path)))


@app.command()
def render(
    input: Annotated[Path, typer.Option()],
    workers: int | None = None,
    key: str | None = None,
):
    if workers is not None:
        call("settings", {"workers": workers}, method="PATCH")
    emit(call("render/batch", scenes(input), key=key))


@jobs.command("list")
def history(status: str = "", limit: int = 100, offset: int = 0):
    emit(call(f"render/jobs?status={status}&limit={limit}&offset={offset}"))


@jobs.command()
def status(job_id: str):
    emit(call("render/jobs/" + job_id))


@jobs.command()
def cancel(job_id: str):
    emit(call(f"render/jobs/{job_id}/cancel", {}))


@jobs.command()
def retry(job_id: str):
    emit(call(f"render/jobs/{job_id}/retry", {}))


@jobs.command()
def retry_failed():
    emit(
        [
            call(f"render/jobs/{row['id']}/retry", {})["id"]
            for row in call("render/jobs?status=failed&limit=500")
        ]
    )


@app.command()
def qa(video_id: str):
    emit(call(f"content/{video_id}/quality-check", {}))


@content.command("list")
def videos(limit: int = 100, offset: int = 0):
    emit(call(f"content?limit={limit}&offset={offset}"))


@content.command()
def export(video_id: str, output: Path = Path("storage/content-pack.zip")):
    with client.stream("POST", "content/export", json=video_id.split(",")) as r:
        r.raise_for_status()
        with output.open("xb") as f:
            for chunk in r.iter_bytes():
                f.write(chunk)
    emit({"path": str(output)})


if __name__ == "__main__":
    try:
        app(args=[x for x in sys.argv[1:] if x != "--json"])
    except (httpx.HTTPError, ValueError, OSError) as error:
        emit(
            {
                "error": str(error),
                "detail": error.response.text[:500]
                if isinstance(error, httpx.HTTPStatusError)
                else None,
            }
        )
        sys.exit(1)
