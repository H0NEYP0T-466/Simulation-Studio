import json
from pathlib import Path

import pytest

import cli


def test_extra_inventory_and_targets():
    inventory = json.loads(Path("packages/archive-index.json").read_text())
    sources = cli.extras()
    cuts = {key for row in cli.reviewed() for key in row["files"]}
    expected = {
        f"{prefix}-{n}"
        for prefix in ("Aext", "Bext")
        for n in range(1, inventory["cut_counts"][prefix] + 1)
    }
    assert len(sources) == len(expected) == 66
    assert {source["id"] for source in sources} == expected
    for source in sources:
        assert source["note"].strip()
        assert set(source["refs"]) <= cuts
        if source["refs"]:
            assert cli.expand_references(source["id"]) == source["refs"]
        else:
            assert source["id"] in inventory["unreadable"]
            with pytest.raises(ValueError, match="no playable"):
                cli.expand_references(source["id"])


def test_compilation_preserves_order_and_mixed_input(monkeypatch):
    expected = ["B341-1", "B348-1", "B351-1", "B352-1"]
    assert cli.expand_references(" bext-25, A003-1 ") == [*expected, "A003-1"]

    def capture(path, opts):
        assert path == "simulations/generate"
        assert opts["count"] == 4
        assert opts["templates"] == ["blink", "blink", "sprint", "sprint"]
        raise StopIteration

    monkeypatch.setattr(cli, "call", capture)
    with pytest.raises(StopIteration):
        cli.produce(reference="Bext-25")
    with pytest.raises(ValueError, match="at least"):
        cli.produce(reference="Bext-25", count=2)
