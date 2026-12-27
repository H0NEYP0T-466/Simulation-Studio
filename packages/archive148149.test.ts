import { expect, test } from "vitest";
import { catalog, parse, World, preflight } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function config(ref: string, seed: number) {
  const r = ledger.find((row) => row.files.includes(ref))!;
  return parse({
    ...catalog.find((t) => t.id === r.template)!.defaults,
    ...r.settings,
    ...r.presentation,
    seed,
  });
}
import { questions } from "./variation";
test.each(["A148-1", "A149-1"])("pair variants fill and release %s", (id) => {
  const c = config(id, 124),
    w = new World(c),
    m = w.system as Machine;
  let linked = false;
  for (let i = 1; i <= 40; i++) {
    w.advance((c.duration * i) / 40);
    linked ||= !!m.chamber!.links.length;
  }
  expect(linked).toBe(id === "A148-1");
  expect(m.chamber?.burstAt).not.toBeNull();
  expect(preflight(c).warnings).toEqual([]);
});
test("quiz replay and alternate seed", () => {
  expect(questions(config("B148-1", 127))).toEqual(["ua"]);
  expect(questions(config("B148-1", 42))).not.toEqual(["ua"]);
});
test("elevators finish both routes", () => {
  const c = config("B149-1", 131);
  expect(c.count).toBe(12);
  expect(preflight(c).warnings).toEqual([]);
});
