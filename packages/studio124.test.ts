import { expect, test } from "vitest";
import { catalog, parse, World } from "./core";
import { ReversePrism } from "./collection/reversePrism";
import { FrogCatch } from "./collection/frogCatch";

const defaults = (id: string) => catalog.find((t) => t.id === id)!.defaults;
function rainbow(count = 7, seed = 42) {
  const w = new World(
    parse({
      ...defaults("prism"),
      prism_mode: "Reverse",
      count,
      seed,
      spread: 0.9,
      speed: 1,
      radius: 5,
      duration: 8,
      variation: "Dynamic",
      goal: "Finish",
    }),
  );
  return { w, s: w.system as ReversePrism };
}

test.each([3, 7, 21])(
  "A123 combines all %i rays before emitting one white beam",
  (count) => {
    const { w, s } = rainbow(count);
    expect(s).toBeInstanceOf(ReversePrism);
    w.advance(4);
    expect(s.joined).toBeGreaterThan(0);
    expect(s.joined).toBeLessThan(count);
    expect(s.beam).toBe(0);
    expect(w.result).toBeUndefined();
    w.advance(6);
    expect(s.joined).toBe(count);
    for (const b of w.bodies) {
      expect(b.x).toBeCloseTo(s.focusX);
      expect(b.y).toBeCloseTo(s.focusY);
    }
    expect(s.beam).toBeGreaterThan(0);
    w.advance(8);
    expect(s.beam).toBe(1);
    expect(w.result?.success).toBe(true);
    expect(w.score).toBe(count);
  },
);
test("prism seed changes the focal point and the original mode still splits", () => {
  expect(rainbow().s.focusY).not.toBe(rainbow(7, 43).s.focusY);
  expect(defaults("prism").prism_mode).toBe("Split");
  expect(new World(defaults("prism")).system).not.toBeInstanceOf(ReversePrism);
});

function pond(rounds: number, seed = 42) {
  const w = new World(
    parse({
      ...defaults("frog_catch"),
      rounds,
      count: 1,
      seed,
      spread: 0.85,
      speed: 1,
      duration: 10,
      variation: "Dynamic",
      goal: "Finish",
    }),
  );
  return { w, s: w.system as FrogCatch, b: w.bodies[0] };
}
test("A124 tracks the fly, reaches it, and returns it to the mouth", () => {
  const { w, s, b } = pond(1);
  expect(s).toBeInstanceOf(FrogCatch);
  w.advance(6);
  expect(s.tongue).toBe(0);
  const contact = s.flight(0.7);
  w.advance(7);
  expect(s.caught).toBe(true);
  expect(s.tongue).toBeCloseTo(1);
  expect(b.x).toBeCloseTo(contact.x);
  expect(b.y).toBeCloseTo(contact.y);
  w.advance(7.6);
  expect(b.x).toBeCloseTo(contact.x * s.tongue);
  expect(b.hidden).toBe(false);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(s.tongue).toBe(0);
  expect(b.x).toBe(0);
  expect(b.y).toBe(169);
  expect(b.hidden).toBe(true);
  expect(w.result?.success).toBe(true);
});
test("seeded flight paths replay and each catch scores once", () => {
  const { w, s } = pond(3);
  expect(s.flight(0.3)).toEqual(pond(3).s.flight(0.3));
  expect(s.flight(0.3)).not.toEqual(pond(3, 43).s.flight(0.3));
  w.advance(5);
  expect(w.score).toBe(1);
  expect(w.result).toBeUndefined();
  w.advance(10);
  expect(w.score).toBe(3);
  expect(w.result?.success).toBe(true);
});
