import { test, expect } from "vitest";
import { World, catalog, parse, preflight } from "./core";
import { FeatherSneeze } from "./collection/featherSneeze";
function config(seed: number, rounds: number, radius: number) {
  return parse({
    ...catalog.find((t) => t.id === "blink")!.defaults,
    feather_sneeze: true,
    seed,
    rounds,
    radius,
    duration: 7,
  });
}
test.each([
  [1, 3],
  [4, 12],
  [20, 15],
])("sneeze triggered only by nose contact %i", (rounds, radius) => {
  const c = config(150, rounds, radius),
    w = new World(c),
    s = w.system as FeatherSneeze;
  expect(s).toBeInstanceOf(FeatherSneeze);
  expect(s.contacts).toBe(0);
  w.advance(3);
  expect(s.sneezedAt).toBeNull();
  expect(s.contacts).toBeLessThan(rounds);
  w.advance(5.6);
  expect(s.contacts).toBe(rounds);
  expect(s.sneezedAt).not.toBeNull();
  expect(s.squeeze).toBeGreaterThan(0);
  w.advance(7);
  expect(w.bodies[0].x).toBeGreaterThan(360);
  expect(w.result?.label).toBe("ACHOO!");
  expect(preflight(c).warnings).toEqual([]);
});
test("seed replays feather trajectory", () => {
  const position = (seed: number) => {
    const w = new World(config(seed, 4, 12));
    w.advance(6.4);
    return w.bodies[0].y;
  };
  expect(position(3)).toEqual(position(3));
  expect(position(3)).not.toEqual(position(5));
});
