import json

import pytest

import cli


def test_resume_collects_original_scene_order_without_new_jobs(
    tmp_path, monkeypatch, capsys
):
    path = tmp_path / "manifest.json"
    ids = ["a" * 32, "b" * 32]
    scenes = [{"seed": 4}, {"seed": 5}]
    data = {"ids": ids, "scenes": scenes, "runtime": "same"}
    path.write_text(json.dumps(data))

    def health(endpoint):
        assert endpoint == "health"
        return {"runtime": "same"}

    visits = []

    def collect(key, folder, scene):
        assert folder == tmp_path and scene == scenes[ids.index(key)]
        visits.append(key)
        return {} if len(visits) == 1 else {"id": key}

    monkeypatch.setattr(cli, "call", health)
    monkeypatch.setattr(cli, "collect", collect)
    monkeypatch.setattr(cli.time, "sleep", lambda _: None)
    cli.resume(path)
    assert visits == [ids[0], ids[1], ids[0]]
    assert [v["id"] for v in json.loads(capsys.readouterr().out)["videos"]] == ids
    for change in [
        {"runtime": "other"},
        {"ids": [ids[0]] * 2},
        {"ids": ["../bad", ids[1]]},
        {"scenes": []},
    ]:
        path.write_text(json.dumps(data | change))
        with pytest.raises(ValueError):
            cli.resume(path)
    assert len(visits) == 3
