"""Deterministic recipe sampling and question identities. See packages/variation.ts."""

import json
from pathlib import Path
from typing import Any

Root = Path(__file__).resolve().parents[1]
countries = json.loads((Root / "packages/countries.json").read_text())
by_code = {r["code"]: r for r in countries}
decks: dict[str, list[str]] = json.loads((Root / "packages/decks.json").read_text())
FLAG_DIR = Root / "node_modules/flag-icons/flags/4x3"


def flag_pool(
    region: str, difficulty: str, codes: str, distinct: bool = False
) -> list[str]:
    selected = [s.strip().lower() for s in codes.split(",") if s.strip()]
    if len(set(selected)) != len(selected) or any(s not in by_code for s in selected):
        raise ValueError("Use unique two-letter country codes")
    pool = [
        r["code"]
        for r in countries
        if (not selected or r["code"] in selected)
        and (not distinct or r["design"] == r["code"] or bool(selected))
        and (region == "World" or region == r["region"])
        and (difficulty == "All" or (difficulty == "Starter") == r["starter"])
    ]
    if distinct and selected:
        return list({by_code[k]["design"]: k for k in pool}.values())
    return pool


def step(state: int) -> int:
    # Integer products stay below the exact integer limit in JavaScript.
    return state * 48271 % 2147483647


def deal(pool: list[str], seed: int, count: int) -> list[str]:
    # A fixed permutation distributes adjacent seeds over different starting cards.
    def shuffle(cards: list[str], state: int) -> None:
        for i in range(len(cards) - 1, 0, -1):
            state = step(state)
            j = state % (i + 1)
            cards[i], cards[j] = cards[j], cards[i]

    base = list(pool)
    shuffle(base, 71471)
    out: list[str] = []
    while len(out) < count:
        cards = base.copy()
        first = cards.pop((seed + len(out) // len(pool)) % len(pool))
        shuffle(cards, 1 + (seed + len(out)) % 2147483646)
        if out and out[-1] == first and cards:
            first, cards[0] = cards[0], first
        out.extend([first, *cards])
    return out[:count]


def pool_for(c: dict[str, Any]) -> list[str]:
    if c.get("variation") != "Dynamic":
        return []
    key = c["template"]
    return (
        flag_pool(
            c["region"], c["difficulty"], c["countries"], c.get("distinct_flags", False)
        )
        if key == "flag"
        else decks.get(key, [])
    )


def questions(c: dict[str, Any]) -> list[str]:
    pool = pool_for(c)
    if c.get("question_order"):
        order = c["question_order"].split(",")
        if (
            len(order) != c["rounds"]
            or len(set(order)) != len(order)
            or not set(order).issubset(pool)
        ):
            raise ValueError("Invalid question order for this template and pool")
        return order
    return deal(pool, c["seed"], c["rounds"]) if pool else []


def axes(key: str, params: dict[str, Any], fields: dict[str, Any]) -> list[list[Any]]:
    """Bounded neighborhoods of authored defaults. Preserve question counts and team identities."""
    result = []
    for name, value in params.items():
        if (
            name in ("rounds", "peg_sway", "ring_gaps", "gate_count", "bowl_pins", "pin_distance", "cut_levels", "arena_sides", "bridge_row", "bridge_position")
            or name == "count"
            and key
            in ("gate_drop", "sprint", "duel", "ring_duel", "star_maze", "paint_flood")
        ):
            continue
        if type(value) not in (float, int):
            continue
        meta = fields[name]
        scale = 1 if meta["type"] == "integer" else 100
        span = max(2, round(value * scale * 0.32))
        lo = max(round(meta["minimum"] * scale), round(value * scale) - span)
        hi = min(round(meta["maximum"] * scale), round(value * scale) + span)
        if name == "count":
            lo = max(lo, min(value, 3))
        if name == "arms" and key in ("snow", "size_trick", "web", "sound_flower"):
            lo = max(lo, 4)
        if name == "bounce":
            lo = max(lo, round(value * 100) - 6)
        if name == "speed":
            lo = max(lo, 50)
        if hi > lo:
            result.append([name, lo, hi, scale])
    return result


def remix(seed: int, template: dict[str, Any]) -> dict[str, Any]:
    rules = template["axes"]
    defaults = template["defaults"]
    if seed == defaults["seed"]:
        return {key: defaults[key] for key, *_ in rules}
    state = step(1 + seed % 2147483646)
    changes = {}
    for key, lo, hi, scale in rules:
        state = step(state)
        v = lo + state % (hi - lo + 1)
        changes[key] = v if scale == 1 else v / scale
    return changes


def identity(c: dict[str, Any], params: list[str]) -> tuple:
    """Ignore cosmetic fields. Finite quizzes are identified by their answer set."""
    key = c["template"]
    cards = questions(c)
    if cards:
        return (key, *sorted(cards))
    return (key, c.get("variation", "Classic"), c["seed"], *(c[k] for k in params))
