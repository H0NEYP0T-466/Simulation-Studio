"""Inventory installed metadata, without resolving anything over the network."""

import json
from collections import Counter
from importlib import metadata

from backend.schema import ROOT


def inventory():
    npm = json.loads((ROOT / "package-lock.json").read_text())["packages"]
    terms = {
        k.removeprefix("node_modules/"): v.get("license", "unknown")
        for k, v in npm.items()
        if k
    }
    py = {}
    for d in metadata.distributions():
        md = d.metadata
        label = (
            md.get("License-Expression")
            or md.get("License")
            or next(
                (
                    x.split(" :: ")[-1]
                    for x in md.get_all("Classifier", [])
                    if x.startswith("License :: OSI Approved ::")
                ),
                "unknown",
            )
        )
        py[d.name] = label.splitlines()[0][:100]
    result = dict(sorted(terms.items()))
    print(Counter(result.values()))
    print(py)
    (ROOT / "docs/dependency-inventory.json").write_text(
        json.dumps({"npm": result, "python": dict(sorted(py.items()))}, indent=2)
    )


if __name__ == "__main__":
    inventory()
