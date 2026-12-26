import { expect, test } from "vitest";
import { World, catalog } from "./core";
import { PivotChain } from "./collection/pivot";

function chain(chain_mode: "Joined" | "Gapped" | "Vertical") {
  const w = new World({
    ...catalog.find((t) => t.id === "domino")!.defaults,
    chain_mode,
    count: chain_mode === "Vertical" ? 66 : 55,
    rows: chain_mode === "Vertical" ? 6 : 5,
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
test("vertical turns bridge six runs and seat the purple tile before tipping", () => {
  const { w, system } = chain("Vertical");
  const tiles = system.pivots;
  expect(tiles).toHaveLength(71);
  expect(tiles[0].dy).toBeLessThan(0);
  expect(tiles[11].dx).toBe(51);
  expect(tiles[12].dy).toBeGreaterThan(0);
  const lock = tiles[53].body,
    x = tiles[52].body.x;
  expect(tiles[53].lock).toBe(true);
  expect(lock.x).toBe(x + 51);
  w.advance(5.55);
  expect(lock.x).toBeLessThan(x + 51);
  expect(lock.x).toBeGreaterThan(x);
  expect(lock.lane).toBe(0);
  w.advance(5.9);
  expect(system.locked).toBe(true);
  expect(lock.x).toBe(x);
  expect(lock.lane).toBe(0);
  w.advance(9);
  expect(w.result).toMatchObject({ success: true, label: "71 TILES DOWN" });
});
test("an obstructed vertical lock stops the following tile", () => {
  const { w, system } = chain("Vertical");
  const lock = system.pivots[53].body;
  const start = lock.x;
  for (let i = 0; i < 2400; i++) {
    lock.x = start;
    w.step();
  }
  expect(system.locked).toBe(false);
  expect(system.pivots[54].body.lane).toBe(0);
  expect(w.result?.success).not.toBe(true);
});
