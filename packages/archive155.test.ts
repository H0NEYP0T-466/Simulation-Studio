import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
function scene(id: string) {
  const row = ledger.find((r) => r.files.includes(id))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed: 40,
  });
}
test.each([3, 4, 6, 12])(
  "bowl with %i deflectors reaches rupture",
  (bowl_pins) => {
    const c = parse({ ...scene("A155-1"), bowl_pins });
    const w = new World(c),
      m = w.system as Machine;
    w.advance(0.1);
    expect(
      m.bars.filter((b) => b.index === 2 && b.r === 12 && b.x === b.u),
    ).toHaveLength(bowl_pins);
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
  },
);
test("scanner reveals ten notes", () => {
  const c = scene("B155-1"),
    w = new World(c);
  w.advance(c.duration);
  expect(w.result?.label).toBe("10 NOTES");
});
