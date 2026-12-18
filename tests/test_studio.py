import json
import os
import uuid

os.environ["STUDIO_PROFILE"] = "test-" + uuid.uuid4().hex
import subprocess as sp
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import update

from backend.db import claim, engine, initialize, jobs, progress, read
from backend.main import app
from backend.media import inspect
from backend.schema import ROOT, Scene, registry

api = TestClient(app, base_url="http://testserver/api/v1/")


def test_contract():
    assert json.loads((ROOT / "packages/contract.json").read_text()) == {
        "schema": Scene.model_json_schema(),
        "templates": registry(),
    }
    for t in registry():
        assert (
            api.get("templates/" + t["id"] + "/schema").json()["templateDefaults"]
            == t["defaults"]
        )


def test_project():
    c = registry()[0]["defaults"]
    r = api.post("projects", json=c)
    assert r.status_code == 201
    path = "projects/" + r.json()["id"]
    assert api.patch(path, json=c | {"name": "Demo"}).json()["config"]["name"] == "Demo"
    assert api.delete(path).status_code == 200
    assert api.get(path).status_code == 404
    assert (
        api.post(
            "projects", json=c, headers={"origin": "https://evil.example"}
        ).status_code
        == 403
    )
    for patch in [
        {"width": 3},
        {"audio": "true"},
        {"template": "../../oops"},
        {"script": "test"},
    ]:
        assert api.post("render/jobs", json=c | patch).status_code == 422


def test_generate():
    b = {
        "count": 100,
        "templates": [t["id"] for t in registry()],
        "ranges": {"count": [2, 10]},
    }
    a = api.post("simulations/generate", json=b).json()
    assert a == api.post("simulations/generate", json=b).json()
    assert len({c["seed"] for c in a}) == 100
    assert all(2 <= c["count"] <= 10 for c in a)
    assert api.post("render/batch", json=[a[0], a[0]]).status_code == 409


def test_lease():
    h = {"Idempotency-Key": "render"}
    c = Scene().model_dump()
    path = "render/jobs"
    i = api.post(path, json=c, headers=h).json()["id"]
    assert api.post(path, json=c, headers=h).json()["id"] == i
    assert api.post(path, json=c | {"seed": 12}, headers=h).status_code == 409
    path += "/" + i + "/"
    assert api.post(path + "pause", json={}).status_code == 200 and claim("a") is None
    assert api.post(path + "resume", json={}).status_code == 200
    engine.dispose()
    initialize()
    with ThreadPoolExecutor(2) as pool:
        claims = [j for j in pool.map(claim, ["a", "b"]) if j]
    assert len(claims) == 1
    old = claims[0]
    with engine.begin() as db:
        db.execute(update(jobs).where(jobs.c.id == i).values(heartbeat=0))
    new = claim("replacement")
    assert new["attempt"] == 2 and progress(old, frame=1) == 0
    assert progress(new, status="failed", error="test")
    assert api.post(path + "retry", json={}).json()["status"] == "queued"
    assert api.post(path + "cancel", json={}).json()["status"] == "cancelled"
    assert read(jobs, i)["status"] == "cancelled"


def test_corrupt():
    f = ROOT / "storage" / os.environ["STUDIO_PROFILE"] / "bad.mp4"
    f.write_bytes(b"bad")
    with pytest.raises(sp.CalledProcessError):
        inspect(f, Scene())
