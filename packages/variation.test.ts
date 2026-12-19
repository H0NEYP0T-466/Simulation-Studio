import { test, expect } from "vitest";
import { catalog, parse, World } from "./core";
import { questions, answers, decks, remix, flagPool } from "./variation";
import { options, paths } from "./collection/quiz";
const flag = catalog.find((t) => t.id === "flag")!.defaults;
test("default scenes use new decks and missing variation preserves old projects", () => {
  expect(questions(flag)).toEqual(["vn", "sc"]);
  expect(questions({ ...flag, seed: 43, count: 99 })).toEqual(["me", "ve"]);
  const legacy = parse({ schema_version: "1.0", template: "flag" });
  expect(legacy.variation).toBe("Classic");
  expect(questions(legacy)).toEqual([]);
});
test("country coverage, filters and strict replay", () => {
  const starts = new Set(
    Array.from(
      { length: 250 },
      (_, seed) => questions({ ...flag, seed, distinct_flags: false })[0],
    ),
  );
  expect(starts.size).toBe(250);
  const europe = {
    ...flag,
    region: "Europe",
    countries: "DE,IE,jp",
    question_order: "ie,de",
  };
  expect(flagPool(europe)).toHaveLength(2);
  expect(answers(europe)).toEqual(["Ireland", "Germany"]);
  expect(() => parse({ ...europe, question_order: "ie,jp" })).toThrow();
  expect(() => parse({ ...europe, question_order: "ie,ie" })).toThrow();
  expect(() => parse({ ...flag, countries: "DE,ZZ" })).toThrow();
  const w = new World(parse(europe));
  w.advance(5.5);
  expect(World.restore(w.serialize()).system!.cards).toEqual(["ie", "de"]);
});
test("decks deal without replacement through each cycle", () => {
  for (const template of Object.keys(decks) as (keyof typeof decks)[]) {
    const rounds = Math.min(18, decks[template].length);
    const cards = questions({ ...flag, template, rounds });
    expect(new Set(cards).size).toBe(rounds);
  }
  for (const shape of decks.fit) {
    const { target, candidates } = options(shape, 42);
    expect(candidates[target]).toBeDefined();
    expect(new Set(candidates.map((p) => p.join())).size).toBe(3);
  }
});
test("new one-stroke diagrams never backtrack or repeat an edge", () => {
  for (const key of decks.one_line.filter((k) => k !== "HOUSE")) {
    const vertices = paths[key];
    const edges = new Set<string>();
    for (let i = 1; i < vertices.length; i++) {
      const a = vertices[i - 1],
        b = vertices[i];
      const edge = [a.join(), b.join()].sort().join(";");
      expect(edges.has(edge), key).toBe(false);
      edges.add(edge);
      if (i < 2) continue;
      const c = vertices[i - 2];
      const angles = [b, c].map(([x, y]) => Math.atan2(y - a[1], x - a[0]));
      expect(Math.cos(angles[0] - angles[1]), key).toBeLessThan(0.995);
    }
  }
});
test("seeded recipe axes respect the generated contract", () => {
  for (const t of catalog) {
    const seed = 43,
      c = parse({ ...t.defaults, seed, ...remix(seed, t) });
    const back = { ...c, seed: t.defaults.seed, ...remix(t.defaults.seed, t) };
    expect(back, t.id).toEqual(t.defaults);
    expect(c.seed).toBe(seed);
    if (t.id === "propeller")
      expect(c).toMatchObject({ count: 89, arms: 3, bend: 0.93 });
    if (t.id === "sprint") expect(c.count).toBe(12);
    expect(t.axes.length > 0 || questions(c).length > 0, t.id).toBe(true);
  }
});
