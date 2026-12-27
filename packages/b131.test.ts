import { expect, test } from "vitest";
import { World, catalog } from "./core";
import type { PivotChain } from "./collection/pivot";

function gate() {
  const w = new World({
    ...catalog.find((t) => t.id === "domino")!.defaults,
    chain_mode: "Vertical gate",
    count: 55,
    rows: 5,
    speed: 1.3,
    duration: 10,
    goal: "Finish",
  });
  return { w, chain: w.system as PivotChain };
}
test("the green gate seats from the right before the second column tips", () => {
  const { w, chain } = gate();
  const tiles = chain.pivots;
  expect(tiles).toHaveLength(63);
  expect(tiles[0].body).toMatchObject({ x: -255, y: -255 });
  expect(tiles[0].dy).toBe(51);
  expect(tiles[13].dy).toBe(-51);
  const lock = tiles[20];
  expect(lock.lock).toBe(true);
  expect(lock.body).toMatchObject({ x: -85, y: -102 });
  w.advance(2.1);
  expect(lock.body.x).toBeLessThan(-85);
  expect(lock.body.x).toBeGreaterThan(-127.5);
  w.advance(2.4);
  expect(chain.locked).toBe(true);
  expect(lock.body).toMatchObject({ x: -127.5, y: -102, lane: 0 });
  for (let i = 1; i < tiles.length; i++) {
    const { body, dx, dy } = tiles[i - 1];
    expect(body.x + dx).toBeCloseTo(tiles[i].body.x, 10);
    expect(body.y + dy).toBeCloseTo(tiles[i].body.y, 10);
  }
  expect(tiles[62].body).toMatchObject({ x: 255, y: 255 });
  w.advance(9);
  expect(w.result).toMatchObject({ success: true, label: "63 TILES DOWN" });
  expect(w.score).toBe(63);
});
test("holding the gate outside the socket stops all following pivots", () => {
  const { w, chain } = gate();
  const lock = chain.pivots[20].body;
  for (let i = 0; i < 2400; i++) {
    lock.x = -85;
    w.step();
  }
  expect(chain.locked).toBe(false);
  expect(chain.pivots.slice(20).every((p) => p.body.lane === 0)).toBe(true);
  expect(w.result?.success).toBe(false);
});
