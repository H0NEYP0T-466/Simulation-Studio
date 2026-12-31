import asyncio
import base64
import hashlib
import json
import random
import tempfile
import zipfile
from threading import BoundedSemaphore
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Body, FastAPI, Header, HTTPException, Query, Request
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import delete, func, select, update
from starlette.background import BackgroundTask
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .db import DATA, engine, ident, initialize, jobs, projects, read, settings
from .media import inspect, runtime
from .schema import ROOT, Field, Scene, Strict, control_summary, registry
from .variation import (
    FLAG_DIR,
    by_code,
    countries,
    deal,
    identity,
    pool_for,
    questions,
    remix,
)

initialize()
app = FastAPI(title="Simulation Studio", version="1.0")
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
api = APIRouter(prefix="/api/v1")
gate = BoundedSemaphore(1)


@app.middleware("http")
async def local(request: Request, call_next):
    h = request.headers
    if h.get("origin") and h["origin"] != "http://" + h.get("host", ""):
        return JSONResponse({"detail": "origin_denied"}, 403)
    if request.method in ("POST", "PATCH", "DELETE") and (
        "transfer-encoding" in h
        or not h.get("content-length", "0").isdigit()
        or int(h.get("content-length", "0")) > 1000000
    ):
        return JSONResponse({"detail": "body_limit"}, 413)
    return await call_next(request)


@api.get("/health")
def health():
    bundle = ROOT / "dist/runtime.js"
    return {
        "ok": True,
        "version": "1.0",
        "runtime": hashlib.sha256(bundle.read_bytes()).hexdigest()
        if bundle.is_file()
        else None,
    }


@api.get("/templates")
def catalog(grouped: bool = False):
    """Optionally return the gallery in display order without full scene defaults."""
    if not grouped:
        return registry()
    grouped_by_design = {v: group for group in families() for v in group["variants"]}
    result = []
    for t in registry():
        group = grouped_by_design.get(t["id"])
        if group is None:
            result.append({k: t[k] for k in ("id", "name", "category", "objective")})
        elif t["id"] == group["variants"][0]:
            result.append(group)
    return result


@api.get("/countries")
def country_list():
    return countries


@api.get("/flags/{code}.svg")
def flag_image(code: str):
    if code not in by_code:
        raise HTTPException(404, "unknown_flag")
    return FileResponse(
        FLAG_DIR / f"{code}.svg",
        media_type="image/svg+xml",
        headers={
            "Cache-Control": "public, max-age=86400",
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
        },
    )


def find(k):
    for t in registry():
        if t["id"] == k:
            return t
    raise HTTPException(404, "unknown_template")


FAMILIES = json.loads((ROOT / "packages/families.json").read_text())


@api.get("/templates/families")
def families():
    return [
        {
            "id": key,
            **family,
            "category": find(family["variants"][0])["category"],
            "choices": {v: find(v)["name"] for v in family["variants"]},
        }
        for key, family in FAMILIES.items()
    ]


def designs(key: str, variant: str = "") -> list[str]:
    if key not in FAMILIES:
        if variant:
            raise HTTPException(422, "variant_requires_family")
        return [key]
    options: list[str] = FAMILIES[key]["variants"]
    if variant and variant not in options:
        raise HTTPException(422, "invalid_family_variant")
    return [variant] if variant else options


api.get("/templates/{k}")(find)


@api.get("/templates/{k}/schema")
def schema(k: str, brief: bool = False, variant: str = ""):
    template = find(designs(k, variant)[0])
    if brief:
        return control_summary(template)
    return {**Scene.model_json_schema(), "templateDefaults": template["defaults"]}


def get(t, i):
    row = read(t, i)
    if not row:
        raise HTTPException(404, "not_found")
    return dict(row)


def listing(t, status=None, limit=100, offset=0):
    q = select(t).order_by(t.c.created.desc())
    if status:
        q = q.where(t.c.status == status)
    with engine.connect() as db:
        return [dict(r) for r in db.execute(q.limit(limit).offset(offset)).mappings()]


Limit = Annotated[int, Query(ge=1, le=500)]


@api.get("/projects")
def saved(limit: Limit = 100, offset: int = 0):
    return listing(projects, None, limit, offset)


@api.get("/projects/{i}")
def project(i: str):
    return get(projects, i)


@api.post("/projects", status_code=201)
def create(c: Scene):
    i = ident()
    with engine.begin() as db:
        db.execute(projects.insert().values(id=i, config=c.model_dump()))
    return project(i)


@api.patch("/projects/{i}")
def save(i: str, c: Scene):
    with engine.begin() as db:
        db.execute(
            update(projects).where(projects.c.id == i).values(config=c.model_dump())
        )
    return project(i)


@api.delete("/projects/{i}")
def remove(i: str):
    with engine.begin() as db:
        db.execute(delete(projects).where(projects.c.id == i))
    return {"id": i}


@api.get("/settings")
def prefs():
    return get(settings, "defaults")["config"]


@api.patch("/settings")
def configure(changes: dict):
    s = prefs() | changes
    workers = s.pop("workers")
    if (
        type(workers) is not int
        or not 1 <= workers <= 4
        or set(s) != set(prefs()) - {"workers"}
    ):
        raise HTTPException(422, "invalid_settings")
    try:
        Scene(**s)
    except ValueError:
        raise HTTPException(422, "invalid_defaults")
    with engine.begin() as db:
        db.execute(update(settings).values(config=dict(s, workers=workers)))
    return prefs()


@api.post("/simulations/validate")
def validate(c: Scene):
    return c


class Batch(Strict):
    variant: str = Field("", max_length=80)
    flags: dict[str, Any] = Field(default_factory=dict)
    vary: bool = True
    unique: Literal["Scenes", "Questions", "Off"] = "Scenes"
    avoid_history: bool = False
    templates: list[str] = Field(min_length=1, max_length=max(200, len(registry())))
    seed: int = Field(42, ge=0, le=2147483000)
    count: int = Field(5, ge=1, le=200)
    ranges: dict[str, tuple[float, float]] | dict[str, list[float]] = Field(
        default_factory=dict
    )
    overrides: dict = Field(default_factory=dict)
    exclude: list[int] = Field(default_factory=list, max_length=500)


@api.post("/simulations/generate")
def generate(b: Batch):
    if b.flags.keys() - {
        "region",
        "difficulty",
        "reveal",
        "countries",
        "rounds",
        "distinct_flags",
    }:
        raise HTTPException(422, "invalid_flag_options")
    result: list[Scene] = []
    if b.variant and len(b.templates) != 1:
        raise HTTPException(422, "variant_requires_one_family")
    groups = [designs(k, b.variant) for k in b.templates]
    keys = [find(k) for k in dict.fromkeys(v for group in groups for v in group)]
    lookup = {t["id"]: t for t in keys}
    seen: set[tuple] = set()
    distinct = b.flags.get("distinct_flags", b.overrides.get("distinct_flags", True))

    def card_key(template, card):
        return by_code[card]["design"] if template == "flag" and distinct else card

    def identities(data):
        if b.unique == "Off":
            return set()
        if cards := questions(data):
            key = data["template"]
            values = [card_key(key, card) for card in cards]
            if b.unique == "Questions":
                return {(key, card) for card in values}
            return {(key, *sorted(values))}
        return {identity(data, lookup[data["template"]]["parameters"])}

    if b.avoid_history and b.unique != "Off":
        with engine.connect() as db:
            for data in db.scalars(
                select(jobs.c.config).where(
                    jobs.c.status.in_(["queued", "running", "paused", "completed"])
                )
            ):
                if data["template"] in lookup:
                    seen.update(identities(Scene.model_validate(data).model_dump()))
    if {"seed", "template", "question_order"} & (b.ranges.keys() | b.overrides.keys()):
        raise HTTPException(422, "use_batch_seed_and_templates")
    fallback = b.seed + b.count
    for i in range(b.count):
        seed = b.seed + i
        if seed in b.exclude:
            continue
        group = groups[i % len(groups)]
        offset = b.seed if len(group) > 1 else 0
        t = lookup[group[(offset + i // len(groups)) % len(group)]]
        for attempt in range(2048):
            if attempt:
                seed = fallback % 2147483648
                fallback += 1
                if seed in b.exclude:
                    continue
            rng = random.Random(seed)
            data = {
                **t["defaults"],
                **(remix(seed, t) if b.vary else {}),
                "seed": seed,
                "name": f"{t['name']} {seed}",
                "palette": rng.choice(["Solar", "Aurora", "Sorbet", "Chrome"]),
            }
            try:
                for field, pair in b.ranges.items():
                    lo, hi = pair
                    if type(data.get(field)) not in (float, int) or lo > hi:
                        raise ValueError()
                    data[field] = (
                        rng.randint(int(lo), int(hi))
                        if type(data[field]) is int
                        else round(rng.uniform(lo, hi), 2)
                    )
                scene = Scene(
                    **(data | b.overrides | (b.flags if t["id"] == "flag" else {}))
                )
            except (ValueError, OverflowError):
                raise HTTPException(422, "invalid_generation_parameters")
            if b.unique == "Questions" and (pool := pool_for(scene.model_dump())):
                remaining = [
                    k
                    for k in pool
                    if (scene.template, card_key(scene.template, k)) not in seen
                ]
                if len(remaining) < scene.rounds:
                    raise HTTPException(
                        409,
                        {
                            "code": "question_pool_exhausted",
                            "template": scene.template,
                            "remaining": len(remaining),
                            "required": scene.rounds,
                            "generated": len(result),
                            "hint": "Expand the pool, lower the count, or allow repeated questions.",
                        },
                    )
                scene.question_order = ",".join(deal(remaining, seed, scene.rounds))
            signature = identities(scene.model_dump())
            if seen.isdisjoint(signature):
                seen.update(signature)
                result.append(scene)
                break
        else:
            raise HTTPException(
                409,
                {
                    "code": "no_unique_match",
                    "template": t["id"],
                    "generated": len(result),
                    "hint": "Expand the pool, lower the count, or relax duplicate protection.",
                },
            )
    return result


@api.post("/simulations/preflight")
def preflight(c: Scene):
    with gate, runtime() as page:
        return page.evaluate("c=>check(c)", c.model_dump())


@api.post("/simulations/preflight-batch")
def preflight_batch(items: Annotated[list[Scene], Body(min_length=1, max_length=200)]):
    if sum(c.count * c.duration for c in items) > 100000:
        raise HTTPException(422, "split_preflight_batch")
    with gate, runtime() as page:
        return [page.evaluate("c=>check(c)", c.model_dump()) for c in items]


@api.post("/simulations/preview")
def preview(c: Scene):
    with gate, runtime() as page:
        page.evaluate("c=>load(c)", c.model_dump())
        return Response(
            base64.b64decode(page.evaluate("n=>frame(n)", c.fps // 2)),
            media_type="image/jpeg",
        )


def digest(c):
    return hashlib.sha256(json.dumps(c, sort_keys=True).encode()).hexdigest()


def submit(items, key):
    ids = []
    with engine.begin() as db:
        db.exec_driver_sql("BEGIN IMMEDIATE")
        if (
            db.scalar(
                select(func.count()).select_from(jobs).where(jobs.c.status == "queued")
            )
            or 0
        ) + len(items) > 1000:
            raise HTTPException(429, "queue_full")
        for index, c in enumerate(items):
            data = c.model_dump()
            k = digest([key, index]) if key else None
            if k and (
                old := db.execute(select(jobs).where(jobs.c.key == k))
                .mappings()
                .first()
            ):
                if old["config"] != data:
                    raise HTTPException(409, "key_conflict")
                ids.append(old["id"])
                continue
            i = ident()
            ids.append(i)
            db.execute(jobs.insert().values(id=i, key=k, config=data))
    return ids


@api.post("/render/jobs", status_code=202)
def queue(c: Scene, idempotency_key: str | None = Header(None)):
    return {"id": submit([c], idempotency_key)[0]}


@api.post("/render/batch", status_code=202)
def batch(
    items: Annotated[list[Scene], Body(min_length=1, max_length=200)],
    idempotency_key: str | None = Header(None),
):
    if len({digest(c.model_dump(exclude={"name"})) for c in items}) != len(items):
        raise HTTPException(409, "duplicate_configuration")
    return {"ids": submit(items, idempotency_key)}


@api.get("/render/jobs")
def history(status: str | None = None, limit: Limit = 100, offset: int = 0):
    return listing(jobs, status, limit, offset)


@api.get("/render/jobs/{i}")
def job(i: str):
    return get(jobs, i)


@api.post("/render/jobs/{i}/{action}")
def change(i: str, action: str):
    options: dict[str, tuple[list[str], dict[str, Any]]] = {
        "cancel": (["queued", "running", "paused"], {"status": "cancelled"}),
        "retry": (
            ["failed", "cancelled"],
            {"status": "queued", "frame": 0, "elapsed": 0, "error": None},
        ),
        "pause": (["queued"], {"status": "paused"}),
        "resume": (["paused"], {"status": "queued"}),
        "boost": (["queued"], {"priority": jobs.c.priority + 1}),
    }
    if action not in options:
        raise HTTPException(404, "unknown_action")
    states, values = options[action]
    with engine.begin() as db:
        if not db.execute(
            update(jobs)
            .where(jobs.c.id == i, jobs.c.status.in_(states))
            .values(**values)
        ).rowcount:
            raise HTTPException(409, "invalid_transition")
    return job(i)


@api.get("/stats")
def stats():
    with engine.connect() as db:
        counts = {
            k: v
            for k, v in db.execute(
                select(jobs.c.status, func.count()).group_by(jobs.c.status)
            ).all()
        }
        size, seconds, frames = db.execute(
            select(
                func.sum(jobs.c.size), func.sum(jobs.c.elapsed), func.sum(jobs.c.frame)
            ).where(jobs.c.status == "completed")
        ).one()
        return {
            "counts": counts,
            "size": size or 0,
            "speed": frames / seconds if seconds else 0,
            "projects": db.scalar(select(func.count()).select_from(projects)),
        }


def job_stamp():
    with engine.connect() as db:
        q = select(
            jobs.c.status,
            func.count(),
            func.max(jobs.c.heartbeat),
            func.sum(jobs.c.priority),
            func.max(jobs.c.created),
        ).group_by(jobs.c.status)
        return digest([tuple(r) for r in db.execute(q)])


@api.get("/events")
async def events():
    async def stream():
        previous = None
        while True:
            stamp = await asyncio.to_thread(job_stamp)
            if stamp != previous:
                yield "data: " + stamp + "\n\n"
            previous = stamp
            await asyncio.sleep(1)

    return StreamingResponse(stream(), media_type="text/event-stream")


@api.get("/content")
def content(limit: Limit = 100, offset: int = 0):
    return listing(jobs, "completed", limit, offset)


@api.get("/content/{i}")
def item(i: str):
    j = job(i)
    if j["status"] != "completed":
        raise HTTPException(404, "not_ready")
    return j


def media(j):
    path = DATA / j["file"]
    if path.resolve().parent != DATA.resolve() or not path.is_file():
        raise HTTPException(410, "media_missing")
    return path


@api.get("/content/{i}/download")
def download(i: str):
    return FileResponse(media(item(i)))


@api.get("/content/{i}/thumbnail")
def thumb(i: str):
    return FileResponse(media(item(i)).with_suffix(".png"))


@api.post("/content/{i}/quality-check")
def check(i: str):
    j = item(i)
    with gate:
        return inspect(media(j), Scene(**j["config"]))


@api.patch("/content/{i}")
def favorite(i: str):
    info = item(i)["info"]
    info["favorite"] = not info["favorite"]
    with engine.begin() as db:
        db.execute(update(jobs).where(jobs.c.id == i).values(info=info))
    return info


@api.post("/content/export")
def pack(ids: Annotated[list[str], Body(min_length=1, max_length=100)]):
    with tempfile.NamedTemporaryFile(dir=DATA, delete=False, suffix=".zip") as f:
        try:
            with zipfile.ZipFile(f, "w") as z:
                for i in set(ids):
                    j = item(i)
                    path = media(j)
                    info = j["info"]
                    z.write(path, i + "/video" + path.suffix)
                    z.write(path.with_suffix(".png"), i + "/thumbnail.png")
                    for key, name in [
                        ("config", "configuration"),
                        ("info", "metadata"),
                        ("report", "quality-report"),
                    ]:
                        z.writestr(
                            i + "/" + name + ".json", json.dumps(j[key], indent=2)
                        )
                    for platform in ("youtube", "instagram", "tiktok"):
                        z.writestr(
                            i + "/" + platform + ".txt",
                            "\n".join(
                                [
                                    info["title"],
                                    info["description"],
                                    " ".join(info["hashtags"]),
                                ]
                            ),
                        )
        except Exception:
            import os

            os.unlink(f.name)
            raise
    import os

    return FileResponse(
        f.name,
        filename="content-pack.zip",
        background=BackgroundTask(os.unlink, f.name),
    )


app.include_router(api)
app.mount("/", StaticFiles(directory=ROOT / "dist", html=True, check_dir=False))
