"""Structured local client. All mutations go through the versioned API."""

import json
import os
import sys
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
def catalog():
    emit(call("templates"))


@templates.command()
def schema(template: str):
    emit(call(f"templates/{template}/schema"))


@app.command()
def generate(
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
