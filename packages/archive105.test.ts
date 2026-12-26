import { test, expect } from "vitest";
import { World, parse, catalog } from "./core";
import ledger from "./review.json";
function scene(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
import type { CloudFish } from "./collection/fish";
import type { PlusArena } from "./collection/pluses";
test("plus contacts add one marble until the arena fills", () => {
  const w = new World(scene("A103-2")),
    arena = w.system as PlusArena;
  expect(arena.active).toBe(3);
  w.advance(3);
  expect(arena.active).toBeGreaterThan(3);
  expect(arena.active).toBeLessThan(220);
  expect(w.score).toBe(arena.active - 3);
  w.advance(10);
  expect(w.score).toBe(217);
  expect(w.result?.label).toBe("NO ROOM LEFT");
});
test("fish crosses behind the cloud before emerging", () => {
  const w = new World(scene("A102-4")),
    fish = w.system as CloudFish;
  let crossed = false;
  for (let frame = 1; frame <= 240; frame++) {
    w.advance(frame / 24);
    crossed ||= fish.hiddenByCloud;
  }
  expect(crossed).toBe(true);
  expect(fish.hiddenByCloud).toBe(false);
  expect(w.result?.label).toBe("OUT OF THE CLOUD");
});
test.each([
  ["A101-2", "17 RAILS ALIGNED"],
  ["A104-4", "13 TOWERS"],
])("%s finishes the entire pattern", (cut, label) => {
  const w = new World(scene(cut));
  w.advance(10);
  expect(w.result?.label).toBe(label);
});
import type { Machine } from "./collection/machines";
test("rotor fixtures participate in the chamber and only moving pins change position", () => {
  for (const [cut, moving] of [
    ["A100-3", true],
    ["A101-1", false],
    ["A102-1", false],
    ["A103-1", true],
    ["A104-1", false],
    ["A105-1", false],
  ] as const) {
    const w = new World(scene(cut)),
      m = w.system as Machine;
    const bars = () => m.bars.filter((b) => b.index === 2 && b.r <= 4);
    const initial = JSON.stringify(bars());
    expect(bars().length, cut).toBeGreaterThan(0);
    w.advance(0.3);
    expect(JSON.stringify(bars()) !== initial, cut).toBe(moving);
    w.advance(10);
    expect(m.chamber?.burstAt, cut).toBeGreaterThan(0);
    expect(bars().length > 0, cut).toBe(w.c.retain_rotor);
  }
}, 60000);
test.each([
  ["A102-2", "PERFECT"],
  ["A105-2", "PERFECT"],
  ["B105-1", "16 NOTES"],
])("%s reaches its target", (cut, label) => {
  const w = new World(scene(cut));
  w.advance(10);
  expect(w.result?.label).toBe(label);
});
