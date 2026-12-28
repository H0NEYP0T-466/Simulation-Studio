import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import type { Machine } from "./collection/machines";
import ledger from "./review.json";
test.each([2, 4, 6, 8])(
  "closed gates block and clear before burst, %i gates",
  (gate_count) => {
    const row = ledger.find((r) => r.files.includes("A154-1"))!;
    const c = parse({
      ...catalog.find((t) => t.id === row.template)!.defaults,
      ...row.settings,
      ...row.presentation,
      gate_count,
      seed: 40,
    });
    const w = new World(c),
      m = w.system as Machine;
    w.advance(0.1);
    const gates = () =>
      m.bars.filter((b) => b.index === 2 && (b.x !== b.u || b.y !== b.v));
    expect(gates()).toHaveLength(gate_count / 2);
    const first = gates()[0];
    w.advance(0.85);
    expect(gates()[0].x).not.toBeCloseTo(first.x);
    w.advance(c.duration);
    expect(m.chamber?.burstAt).not.toBeNull();
    expect(gates()).toHaveLength(0);
  },
);
test("B154 reuses six-cell quarter turns", () => {
  expect(ledger.find((r) => r.files.includes("B154-1"))?.files).toContain(
    "B094-1",
  );
});
