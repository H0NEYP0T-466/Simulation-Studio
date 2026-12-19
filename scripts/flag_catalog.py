"""Refresh the offline index from the pinned flag-icons distribution."""

import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / "node_modules/flag-icons"
# Starter is an editorial subset, not an objective measure of difficulty.
starter = {
    "ar",
    "au",
    "at",
    "be",
    "br",
    "ca",
    "ch",
    "cl",
    "cn",
    "co",
    "de",
    "dk",
    "eg",
    "es",
    "fi",
    "fr",
    "gb",
    "gr",
    "ie",
    "in",
    "it",
    "jp",
    "kr",
    "mx",
    "nl",
    "no",
    "nz",
    "pk",
    "pl",
    "pt",
    "ru",
    "sa",
    "se",
    "tr",
    "ua",
    "us",
    "za",
}
# Shared or visually indistinguishable designs in the normalized 4:3 assets.
aliases = {
    **dict.fromkeys(["gf", "mf", "pm", "re", "wf", "yt", "bl", "gp"], "fr"),
    "bv": "no",
    "sj": "no",
    "um": "us",
    "hm": "au",
    "bq": "nl",
    "mc": "id",
}
rows = []
for row in json.loads((source / "country.json").read_text()):
    if row["iso"] or row["code"] == "xk":
        code = row["code"]
        assert (source / "flags/4x3" / f"{code}.svg").is_file()
        rows.append(
            {
                "code": code,
                "design": aliases.get(code, code),
                "name": row["name"],
                "region": row["continent"],
                "starter": code in starter,
            }
        )
assert len(rows) == 250
(root / "packages/countries.json").write_text(
    json.dumps(rows, ensure_ascii=False, indent=2) + "\n"
)
