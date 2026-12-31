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
    from backend.variation import remix

    assert json.loads((ROOT / "packages/contract.json").read_text()) == {
        "schema": Scene.model_json_schema(),
        "templates": registry(),
    }
    for t in registry():
        defaults = t["defaults"]
        varied = defaults | remix(43, t)
        assert varied | remix(defaults["seed"], t) == defaults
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
    response = api.post("simulations/generate", json=b)
    assert response.status_code == 200, response.text
    a = response.json()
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


def test_country_catalog_and_seed_decks():
    from backend.variation import by_code, questions

    rows = api.get("countries").json()
    assert len(rows) == len(by_code) == 250
    assert all(
        (ROOT / "node_modules/flag-icons/flags/4x3" / (row["code"] + ".svg")).is_file()
        for row in rows
    )
    assert api.get("flags/de.svg").headers["content-type"] == "image/svg+xml"
    assert api.get("flags/zz.svg").status_code == 404
    flag = next(t for t in registry() if t["id"] == "flag")["defaults"]
    assert questions(flag) == ["vn", "sc"]
    assert questions(flag | {"seed": 43}) == ["me", "ve"]
    for bad in [
        {"countries": "IE,YY"},
        {"countries": "ie,IE"},
        {"countries": "IE"},
        {"question_order": "de,de"},
        {"question_order": "de,xx"},
        {"region": "Europe", "question_order": "de,jp"},
    ]:
        assert api.post("simulations/validate", json=flag | bad).status_code == 422


def test_direct_allocation_across_an_entire_pool():
    from backend.variation import by_code, questions

    batch = {
        "templates": ["flag"],
        "count": 125,
        "unique": "Questions",
        "flags": {"distinct_flags": False},
    }
    result = api.post("simulations/generate", json=batch)
    assert result.status_code == 200
    rows = result.json()
    assert rows == api.post("simulations/generate", json=batch).json()
    assert len(rows) == 125
    assert sorted(answer for c in rows for answer in questions(c)) == sorted(by_code)
    r = api.post("simulations/generate", json=batch | {"count": 126})
    assert r.status_code == 409 and r.json()["detail"]["remaining"] == 0
    for name, size in [
        ("fit", 12),
        ("combination", 64),
        ("mosaic", 12),
        ("one_line", 8),
    ]:
        batch = {"templates": [name], "count": size // 2, "unique": "Questions"}
        result = api.post("simulations/generate", json=batch)
        assert len({v for c in result.json() for v in questions(c)}) == size


def test_history_and_manual_controls():
    from backend.variation import questions

    params = {
        "templates": ["flag"],
        "unique": "Questions",
        "flags": {"countries": "IE, DE, JP, PK"},
        "count": 1,
    }
    a = api.post("simulations/generate", json=params).json()[0]
    job = api.post("render/jobs", json=a).json()["id"]
    try:
        b = api.post(
            "simulations/generate", json=params | {"avoid_history": True}
        ).json()[0]
        assert set(questions(a) + questions(b)) == {"ie", "de", "jp", "pk"}
    finally:
        assert api.post(f"render/jobs/{job}/cancel").is_success
    assert api.post(
        "simulations/generate", json=params | {"avoid_history": True}
    ).json() == [a]
    params = {"templates": ["propeller"], "count": 1, "seed": 43}
    c = api.post("simulations/generate", json=params).json()[0]
    assert (c["count"], c["arms"], c["bend"]) == (89, 3, 0.93)
    params.update(ranges={"arms": [5, 5]}, overrides={"gravity": 405})
    c = api.post("simulations/generate", json=params).json()[0]
    assert (c["arms"], c["gravity"]) == (5, 405)


def test_machine_goals():
    old = {"template": "planetary", "count": 60}
    assert api.post("simulations/validate", json=old).json()["goal"] == "Continuous"
    assert api.get("templates/planetary").json()["defaults"]["goal"] == "Fill & burst"
    assert (
        api.post(
            "simulations/validate", json={"template": "flag", "goal": "Fill & burst"}
        ).status_code
        == 422
    )
    generated = api.post(
        "simulations/generate",
        json={"templates": ["planetary", "propeller"], "count": 4},
    )
    assert all(scene["goal"] == "Fill & burst" for scene in generated.json())


def test_finite_defaults_and_legacy_validation():
    recipes = api.get("templates").json()
    finite = [t for t in recipes if t["defaults"]["goal"] == "Finish"]
    assert len(finite) == 191
    assert all("goal" in t["parameters"] and t["objective"] for t in finite)
    for scene in (
        {"template": "planetary", "goal": "Finish"},
        {"template": "flag", "goal": "burst"},
    ):
        assert api.post("simulations/validate", json=scene).status_code == 422
    assert (
        api.post("simulations/validate", json={"template": "brick"}).json()["goal"]
        == "Continuous"
    )
    batch = api.post(
        "simulations/generate",
        json={"templates": ["brick", "flag", "thread"], "count": 6},
    )
    assert [scene["goal"] for scene in batch.json()] == ["Finish"] * 6


def test_reviewed_recipes():
    result = sp.run(
        [ROOT / "simstudio", "templates", "reviewed", "--json"],
        capture_output=True,
        check=True,
    )
    rows = json.loads(result.stdout)
    cuts = [k for row in rows for k in row["files"]]
    assert len(cuts) == len(set(cuts))
    templates = {t["id"]: t for t in registry()}
    for row in rows:
        t = templates[row["template"]]
        assert row["observation"]
        assert set(row.get("settings", {})).issubset(t["parameters"])
        Scene.model_validate(t["defaults"] | row.get("settings", {}))
    r = sp.run(
        [ROOT / "simstudio", "produce", "--reference", "A999-1", "--json"],
        check=False,
        capture_output=True,
    )
    assert r.returncode == 1 and "No reviewed recipe" in json.loads(r.stdout)["error"]


def test_produce_blocks_unsuccessful_preflight(monkeypatch):
    import cli

    monkeypatch.setattr(
        cli, "call", lambda path, rows: [{"chamber": {"burstAt": None}, "warnings": []}]
    )
    with pytest.raises(ValueError, match="Preflight rejected"):
        cli.checked_scenes(
            [next(t["defaults"] for t in registry() if t["id"] == "pulse_die")]
        )


def test_review_page_keeps_distinct_cuts_and_filters_failed_jobs(tmp_path):
    from scripts.review_page import build

    rows = json.loads((ROOT / "packages/review.json").read_text())
    next(row for row in rows if "A036-1" in row["files"])["files"].append("A999-7")
    batch = tmp_path / ("produce-" + "a" * 64)
    batch.mkdir()
    scenes = []
    jobs = []
    for i, name in enumerate(["geneva", "bolt_break", "geneva"]):
        scene = {"template": name, "seed": i, "name": f"<unsafe>{i}"}
        scenes.append(scene)
        job = str(i) * 32
        jobs.append(job)
        (batch / (job + ".json")).write_text(json.dumps(scene))
        (batch / (job + ".mp4")).write_bytes(b"test media")
        (batch / (job + ".qa.json")).write_text(json.dumps({"passed": i != 2}))
    (batch / "manifest.json").write_text(
        json.dumps(
            {
                "ids": jobs,
                "scenes": scenes,
                "references": ["A036-1", "A036-2"],
                "preflight": [
                    {"chamber": {"burstAt": 7}},
                    {"result": {"label": "FULL CHARGE"}},
                    {},
                ],
            }
        )
    )
    assert build(tmp_path, rows)["clips"] == 2
    html = (tmp_path / "review.html").read_text()
    assert "A036-1" in html and "A036-2" in html
    assert "<unsafe>" not in html and "&lt;unsafe&gt;1" in html
    assert "Covered cuts · A036-1, A999-7" in html
    assert "FULL CHARGE" in html and "Burst at 7.00s" in html
    assert jobs[2] not in html
    (tmp_path / "review.html").write_text("other page")
    with pytest.raises(ValueError, match="already in use"):
        build(tmp_path, rows)


def test_folder_production_selects_rules_without_duplicate_framings():
    import cli

    recipes = cli.reviewed()
    assert cli.folder_references("a045,A041,A045", recipes) == [
        "A045-1",
        "A045-3",
        "A045-4",
        "A041-1",
        "A041-2",
    ]
    with pytest.raises(ValueError, match="No reviewed recipe"):
        cli.folder_references("A045,B999", recipes)
    with pytest.raises(ValueError, match="numbered folders"):
        cli.folder_references("../A045", recipes)


def test_folder_preflight_only_keeps_settings_without_queue_or_disk(
    monkeypatch, tmp_path, capsys
):
    import cli

    def service(path, data=None):
        if path == "health":
            return {"runtime": "test"}
        if path == "simulations/generate":
            assert data["count"] == 2
            return [
                next(t["defaults"] for t in registry() if t["id"] == k) | {"count": 18}
                for k in data["templates"]
            ]
        assert path == "simulations/preflight-batch"
        return [
            {"chamber": {"burstAt": 7}, "warnings": []},
            {"result": {"success": True}, "warnings": []},
        ]

    monkeypatch.setattr(cli, "call", service)
    path = tmp_path / "production"
    cli.produce(folder="A041", preflight_only=True, output=path)
    result = json.loads(capsys.readouterr().out)
    assert result["references"] == ["A041-1", "A041-2"]
    assert result["scenes"][1]["count"] == 4
    assert result["scenes"][1]["rows"] == 12
    assert not path.exists()


def test_reviewed_folders_resolve_unique_cuts_with_valid_pins():
    import cli

    templates = {t["id"]: t for t in registry()}
    cuts = set()
    for recipe in cli.reviewed():
        template = templates[recipe["template"]]
        pins = recipe.get("settings", {})
        assert set(pins) <= set(template["parameters"])
        Scene.model_validate(template["defaults"] | pins)
        for key in recipe["files"]:
            assert key not in cuts
            cuts.add(key)
    assert cli.folder_references("A050,B047", cli.reviewed()) == [
        "A050-1",
        "A050-3",
        "B047-1",
    ]
    assert cli.folder_references("A058,B058,A059,B059,A060,B060", cli.reviewed()) == [
        "A058-1",
        "A058-3",
        "B058-1",
        "B058-3",
        "B058-5",
        "A059-1",
        "A059-3",
        "B059-1",
        "B059-3",
        "A060-1",
        "A060-3",
        "B060-1",
    ]


def test_template_pool_limits_are_enforced_before_rendering():
    from backend.schema import BODY_LIMITS

    for template, limit in {**BODY_LIMITS, "planetary": 100}.items():
        scene = {"template": template, "count": limit}
        assert api.post("simulations/validate", json=scene).status_code == 200
        assert (
            api.post(
                "simulations/validate", json=scene | {"count": limit + 1}
            ).status_code
            == 422
        )
    response = api.post(
        "simulations/generate",
        json={
            "templates": [
                "fork_tree",
                "gravity_reactor",
                "infinity_break",
                "focal_relay",
                "planetary",
            ],
            "count": 100,
            "seed": 78,
            "vary": True,
        },
    )
    assert response.status_code == 200
    assert len(response.json()) == 100
    for row in response.json():
        assert row["count"] <= BODY_LIMITS.get(row["template"], 100)


def test_production_resolves_shared_templates_as_separate_presets():
    import cli

    assert cli.folder_references("A063,B063,A064,B064", cli.reviewed()) == [
        "A063-1",
        "A063-3",
        "B063-1",
        "B063-3",
        "A064-1",
        "A064-3",
        "B064-1",
    ]


def test_trio_brush_count():
    scene = next(t["defaults"] for t in registry() if t["id"] == "paint_flood")
    with pytest.raises(ValueError, match="three brushes"):
        Scene.model_validate(scene | {"paint_mode": "Trio"})
    assert Scene.model_validate(scene | {"paint_mode": "Trio", "count": 3}).count == 3


def test_reviewed_ranges_preserve_order_and_fail_closed():
    import cli

    rows = cli.reviewed()
    refs = cli.folder_references("a069-a070, B069-B070,A069", rows)
    assert refs == [
        "A069-1",
        "A069-3",
        "A070-1",
        "A070-3",
        "B069-1",
        "B069-3",
        "B070-1",
        "B070-3",
    ]
    for invalid in ["A069-B070", "A070-A069", "A069-", "A069-A999"]:
        with pytest.raises(ValueError):
            cli.folder_references(invalid, rows)
    oversized = [{"files": [f"A001-{i}"]} for i in range(201)]
    with pytest.raises(ValueError, match="200"):
        cli.folder_references("A001", oversized)
    assert len(cli.folder_references("A001", oversized, batch=False)) == 201
    preview = sp.run(
        [
            ROOT / "simstudio",
            "templates",
            "reviewed",
            "--folder",
            "A069-A070,B069-B070",
            "--brief",
            "--json",
        ],
        check=True,
        capture_output=True,
    )
    assert [r["reference"] for r in json.loads(preview.stdout)] == refs


def test_agent_batch_plan_round_trip():
    import cli

    rows = cli.reviewed()
    folders = "A001-A080,B001-B080,A077"
    cuts = cli.folder_references(folders, rows, batch=False)
    assert len(cuts) == 218
    for size in (1, 17, 200):
        result = []
        for part in cli.planned_batches(folders, size, rows):
            command = part["argv"]
            assert command[:2] == ["./simstudio", "produce"] and command[-1] == "--json"
            if command[2] == "--reference":
                group = command[3].split(",")
                assert command[4:6] == ["--count", str(len(group))]
            else:
                assert command[2] == "--folder"
                group = cli.folder_references(command[3], rows)
            assert 0 < len(group) == part["count"] <= size
            result.extend(group)
        assert result == cuts
    with pytest.raises(ValueError):
        cli.planned_batches("A077-A999", 20, rows)


def test_offline_coverage_separates_cuts_templates_and_unreadable_files(monkeypatch):
    import cli

    report = {}
    monkeypatch.setattr(cli, "emit", report.update)
    cli.coverage()
    assert report["indexed_files"] == 2906
    assert report["numbered_folders"] == 720
    assert report["numbered_folders_accounted_for"] == 720
    assert report["pending_files"] == report["pending_unnumbered_files"]
    assert len(cli.folder_references("A351-A360,B351-B360", cli.reviewed())) == 30
    assert report["installed_templates"] == len(registry())
    assert report["recipes"] == len(cli.reviewed())
    cuts = {cut for row in cli.reviewed() for cut in row["files"]}
    cuts.update(source["id"] for source in cli.extras() if source["refs"])
    assert report["visually_sampled"] == len(cuts)
    assert not report["pending_files"]
    assert (
        report["visually_sampled"] + report["pending_files"] + len(report["unreadable"])
        == 2906
    )
    assert "B081-3" in report["unreadable"]
    assert "B260-3" in report["unreadable"]
    assert "B083-3" in report["partial_among_sampled"]
    assert "B085-3" in report["partial_among_sampled"]
    monkeypatch.setattr(
        cli, "reviewed", lambda: [{"files": ["B081-3"], "template": "sun_reel"}]
    )
    with pytest.raises(ValueError, match="conflicts"):
        cli.coverage()


def test_control_summary_uses_template_limits_and_editor_labels():
    data = api.get("templates/flat_focus/schema?brief=true").json()
    assert set(data["controls"]) == {"goal", "count", "spread", "mirror_mode"}
    assert data["controls"]["mirror_mode"]["enum"] == ["Flat", "Bent"]
    assert data["controls"]["count"] == {
        "type": "integer",
        "minimum": 1,
        "maximum": 400,
        "label": "Final mirrors",
        "default": 322,
    }
    assert data["controls"]["goal"]["enum"] == ["Finish", "Continuous"]
    rotor = api.get("templates/field_rotor/schema?brief=true").json()["controls"]
    assert "Orbiting poles" in rotor["field_mode"]["enum"]
    assert rotor["count"]["label"] == "Marble capacity"
    assert "Finish" not in rotor["goal"]["enum"]
    assert api.get("templates/missing/schema?brief=true").status_code == 404


def test_paddle_choices_override_reviewed_arms(monkeypatch, capsys):
    import cli

    def service(path, data=None):
        if path == "health":
            return {"runtime": "test"}
        if path == "simulations/preflight-batch":
            return [{"chamber": {"burstAt": 7}, "warnings": []}]
        response = api.post(path, json=data) if data else api.get(path)
        response.raise_for_status()
        return response.json()

    monkeypatch.setattr(cli, "call", service)
    cli.produce(reference="A004-1", paddle="whirl", arms=3, preflight_only=True)
    scene = json.loads(capsys.readouterr().out)["scenes"][0]
    assert scene["template"] == "propeller"
    assert scene["paddle"] == "Whirl"
    assert scene["arms"] == 3
    assert api.post("simulations/validate", json=scene).status_code == 200
    with pytest.raises(ValueError, match="paddle template"):
        cli.produce(template="flat_focus", paddle="Fork", preflight_only=True)


def test_cut_paths_preserve_archive_identity_and_cover_all_inventory_slots():
    paths = json.loads((ROOT / "docs/archive/cut-paths.json").read_text())
    counts = json.loads((ROOT / "packages/archive-index.json").read_text())[
        "cut_counts"
    ]
    assert set(paths) == {
        f"{folder}-{n}" for folder, count in counts.items() for n in range(1, count + 1)
    }
    assert len({(key[0], path) for key, path in paths.items()}) == len(paths)
    assert paths["A090-3"].endswith("/final.mp4")
    assert paths["A090-4"].endswith("/arcade/instagram-feed.mp4")
    assert paths["B091-5"].endswith("/connected-16/instagram-feed.mp4")
    assert paths["B091-6"].endswith("/original-16/instagram-feed.mp4")


def test_reference_list_defaults_to_one_video_per_cut(monkeypatch):
    import cli

    def check_request(path, opts):
        assert path == "simulations/generate"
        assert opts["count"] == 2
        assert opts["templates"] == ["strands", "cloud_fish"]
        raise StopIteration

    monkeypatch.setattr(cli, "call", check_request)
    with pytest.raises(StopIteration):
        cli.produce(reference="A101-2,A102-4")
    with pytest.raises(ValueError, match="200"):
        cli.produce(reference=",".join(["A101-2"] * 201))
    with pytest.raises(ValueError, match="at least"):
        cli.produce(reference="A101-2,A102-4", count=1)


def test_archive_aliases_share_mechanics_across_folders():
    import cli

    rows = cli.reviewed()
    assert cli.folder_references("B108,B109,B098,B099", rows) == ["B108-1", "B109-1"]
    assert cli.folder_references("B098,B099,B108,B109", rows) == ["B098-1", "B099-1"]


def test_design_families():
    groups = api.get("templates/families").json()
    known = {t["id"]: t for t in registry()}
    used: set[str] = set()
    for group in groups:
        variants = group["variants"]
        assert group["id"] not in known and len(variants) > 1
        assert len({known[k]["defaults"]["goal"] for k in variants}) == 1
        assert {known[k]["category"] for k in variants} == {group["category"]}
        assert not used.intersection(variants)
        used.update(variants)
        payload = {"templates": [group["id"]], "count": len(variants), "seed": 17}
        result = api.post("simulations/generate", json=payload)
        assert result.status_code == 200, result.text
        assert sorted(t["template"] for t in result.json()) == sorted(variants)
        assert result.json() == api.post("simulations/generate", json=payload).json()
    payload = {"templates": ["machine_gears"], "variant": "planetary", "count": 2}
    assert [
        t["template"] for t in api.post("simulations/generate", json=payload).json()
    ] == ["planetary"] * 2
    assert (
        api.post(
            "simulations/generate", json={**payload, "variant": "heart"}
        ).status_code
        == 422
    )


def test_review_presentation_and_lighting_migration():
    import cli

    templates = {t["id"]: t for t in registry()}
    for row in cli.reviewed():
        presentation = row.get("presentation", {})
        assert set(presentation) <= {
            "duration",
            "name",
            "background",
            "palette",
            "trails",
            "hud",
        }
        Scene.model_validate(
            templates[row["template"]]["defaults"]
            | row.get("settings", {})
            | presentation
        )
    for old, mode in [("neon_sign", "Neon"), ("midnight_spark", "Midnight")]:
        scene = Scene.model_validate({"template": old})
        assert (scene.template, scene.light_scene) == ("tower_lights", mode)


@pytest.mark.parametrize("duration,expected", [(None, 8), (13, 13)])
def test_review_duration_precedence(monkeypatch, capsys, duration, expected):
    import cli

    def service(path, data=None):
        if path == "health":
            return {"runtime": "test"}
        if path == "simulations/generate":
            return [next(t["defaults"] for t in registry() if t["id"] == "alignment")]
        assert path == "simulations/preflight-batch"
        return [{"result": {"success": True}, "warnings": []}]

    monkeypatch.setattr(cli, "call", service)
    cli.produce(reference="A144-2", duration=duration, preflight_only=True)
    scene = json.loads(capsys.readouterr().out)["scenes"][0]
    assert scene["duration"] == expected
    assert scene["alignment_mode"] == "Capsule landing"


def test_recipe_controls_apply_atomically_and_preserve_seed(monkeypatch):
    import cli
    from backend.schema import control_summary

    specs = {t["id"]: t for t in registry()}

    def fetch(path):
        return control_summary(specs[path.split("/")[1]])

    monkeypatch.setattr(cli, "call", fetch)
    rows = [{"template": "fusion", "seed": 12}, {"template": "gold_star", "seed": 14}]
    for raw in (
        '{"seed":42}',
        '{"bumper_count":2}',
        '{"count":true}',
        '{"count":999999}',
        '{"radius":NaN}',
        "[]",
        '{"fusion_vessel":"Missing"}',
    ):
        with pytest.raises(ValueError):
            cli.apply_parameters(rows, raw)
        assert rows == [
            {"template": "fusion", "seed": 12},
            {"template": "gold_star", "seed": 14},
        ]
    cli.apply_parameters(rows, '{"count":16}')
    assert [r["count"] for r in rows] == [16, 16]
    cli.apply_parameters(rows[:1], '{"fusion_vessel":"Circuit","team_margin":3}')
    assert rows[0]["team_margin"] == 3
    assert rows[0]["seed"] == 12


@pytest.mark.parametrize(
    "template,mode,minimum",
    [
        ("fusion", {"fusion_vessel": "Circuit"}, 3),
        ("gold_star", {"star_pattern": "Switch"}, 6),
    ],
)
def test_contest_minimum(template, mode, minimum):
    base = next(t["defaults"] for t in registry() if t["id"] == template)
    with pytest.raises(ValueError, match="at least"):
        Scene.model_validate(base | mode | {"count": minimum - 1})
    assert Scene.model_validate(base | mode | {"count": minimum}).count == minimum


def test_grouped_catalog_preserves_design_ids():
    entries = api.get("templates?grouped=true").json()
    ids = [key for entry in entries for key in entry.get("variants", [entry["id"]])]
    assert sorted(ids) == sorted(t["id"] for t in registry())
    assert len(entries) == len({entry["id"] for entry in entries})
    for entry in entries:
        if "variants" in entry:
            assert list(entry["choices"]) == entry["variants"]
    assert all("defaults" not in entry for entry in entries)
