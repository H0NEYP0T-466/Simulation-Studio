import { expect, test } from "vitest";
import { World, catalog } from "./core";
import { PivotChain } from "./collection/pivot";

function chain(chain_mode: "Joined" | "Gapped") {
  const w = new World({
    ...catalog.find((t) => t.id === "domino")!.defaults,
    chain_mode,
    count: 55,
    rows: 5,
    goal: "Finish",
    duration: 10,
    speed: 1.3,
  });
  const system = w.system as PivotChain;
  return { w, system };
}
for (const mode of ["Joined", "Gapped"] as const) {
  test(mode + " passes the blue lock and finishes from the last pivot", () => {
    const { w, system } = chain(mode);
    w.advance(2.6);
    expect(system.locked).toBe(true);
    expect(w.result).toBeUndefined();
    w.advance(9);
    const count = mode === "Joined" ? 63 : 55;
    expect(w.score).toBe(count);
    expect(w.result).toMatchObject({
      success: true,
      label: count + " TILES DOWN",
    });
  });
  test(mode + " stalls when the first turn cannot tip", () => {
    const { w, system } = chain(mode);
    for (let i = 0; i < 2400; i++) {
      system.pivots[10].body.lane = 0;
      w.step();
    }
    expect(system.pivots[11].body.lane).toBe(0);
    expect(system.locked).toBe(false);
    expect(w.result?.success).not.toBe(true);
  });
}
