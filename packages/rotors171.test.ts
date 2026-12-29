import { expect, test } from "vitest";
import { catalog, World, parse } from "./core";
import ledger from "./review";
import type { Machine } from "./collection/machines";
const ids = Array.from({ length: 55 }, (_, i) => "A" + (171 + i) + "-1");
test.each(ids)(
  "%s fills its chamber and releases before the end",
  (id) => {
    const row = ledger.find((r) => r.files.includes(id))!;
    const c = parse({
      ...catalog.find((t) => t.id === "field_rotor")!.defaults,
      ...row.settings,
      ...row.presentation,
      seed: 40,
    });
    const w = new World(c);
    w.advance(c.duration);
    const m = w.system as Machine;
    expect(m.active).toBe(c.count);
    expect(m.chamber?.coverage).toBeGreaterThanOrEqual(0.6);
    expect(m.chamber?.burstAt).toBeTypeOf("number");
    expect(m.chamber?.burstAt).toBeLessThan(c.duration - 0.4);
    expect(w.bodies.every((b) => Number.isFinite(b.x + b.y))).toBe(true);
  },
  30000,
);
