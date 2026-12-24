import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import { Machine } from "./collection/machines";
import { Demolition, Swarm } from "./collection/courses";
import { GateDrop } from "./collection/gateDrop";
import { Harvest } from "./collection/harvest";
import { Fuse } from "./collection/transport";
import ledger from "./review.json";
function config(cut: string, seed = 42) {
  const row = ledger.find((r) => r.files.includes(cut))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    seed,
  });
}
const refs = ledger.filter((r) => /^[AB]0(7[1-9]|80)-/.test(r.files[0]));
test.each(refs.map((r) => r.files[0]))(
  "%s resolves before the end",
  (id) => {
    const p = preflight(config(id));
    expect(p.warnings).toEqual([]);
    const at = p.result?.at ?? p.chamber?.burstAt;
    expect(at).toBeGreaterThan(4);
    expect(at).toBeLessThan(9.5);
  },
  20000,
);
test.each([
  ["B071-1", 155],
  ["A076-1", 167],
  ["B073-1", 195],
] as const)("%s conserves every hit and recruitment", (id, bricks) => {
  const w = new World(config(id)),
    s = w.system as Demolition;
  expect(s.initial).toBe(bricks);
  for (const t of [3, 5, 8, 10]) {
    w.advance(t);
    expect(w.score + s.blocks.length).toBe(bricks);
    expect(s.active).toBe(w.score + (s.claimWall ? 2 : 1));
    if (s.claimWall) {
      expect(s.teams[0] + s.teams[1]).toBe(w.score);
      for (const i of [0, 1])
        expect(s.balls.filter((b) => !b.hidden && b.tint === i)).toHaveLength(
          s.teams[i] + 1,
        );
    }
  }
  expect(w.score).toBe(bricks);
  expect(s.active).toBe(w.c.count);
});
test("sweeping from inside the wave reaches all four orbits", () => {
  const w = new World(config("A072-1")),
    s = w.system as Harvest;
  expect([...new Set(s.targets.map((t) => t.radius))]).toEqual([
    99, 164, 229, 294,
  ]);
  w.advance(6);
  expect(s.targets[w.score].radius).toBe(294);
  w.advance(10);
  expect(w.score).toBe(88);
});
test("single points and double bonus rules give distinct totals", () => {
  for (const [rule, total] of [
    ["Single", 10],
    ["Bonus", 13],
  ] as const) {
    const w = new World({ ...config("B072-1"), ring_value: rule });
    w.advance(10);
    const m = w.system as Machine;
    expect(m.points.reduce((a, b) => a + b)).toBe(total);
    expect(w.score).toBe(10);
  }
});
test("the fuse propagates through 171 tiles, including both sides", () => {
  const w = new World(config("A073-1")),
    s = w.system as Fuse;
  expect(s.remaining).toBe(171);
  w.advance(4);
  expect(s.remaining).toBeGreaterThan(0);
  expect(s.remaining).toBeLessThan(171);
  w.advance(10);
  expect(s.remaining).toBe(0);
  expect(w.score).toBe(171);
});
test("rotating fields change the same starter's trajectory", () => {
  const paths = ["A071-3", "A072-3", "A073-3", "A075-3", "A076-3"].map((id) => {
    const w = new World(config(id));
    w.advance(0.35);
    return w.bodies[0].x.toFixed(3);
  });
  expect(new Set(paths).size).toBe(5);
});
test("three moving axles follow the same figure eight", () => {
  const w = new World(config("A074-3")),
    s = w.system as Machine;
  for (const t of [0, 0.5, 1]) {
    w.advance(t);
    const hubs = s.bars.filter((b) => b.r === 26);
    expect(hubs).toHaveLength(3);
    for (const hub of hubs) {
      const x = hub.x / w.c.stroke,
        y = hub.y / (0.64 * w.c.stroke);
      expect(y * y).toBeCloseTo(4 * x * x * (1 - x * x));
    }
  }
});
test("points require the marble to fit through each moving slot", () => {
  const w = new World(config("B074-1")),
    s = w.system as GateDrop;
  let hits = 0;
  for (let tick = 0; tick < 2400; tick++) {
    w.step();
    if (w.score === hits) continue;
    const g = s.gate(hits++);
    expect(Math.abs(w.bodies[0].x - g.x) + w.c.radius + 5).toBeLessThanOrEqual(
      g.gap,
    );
    expect(s.lanes[0].depth).toBeGreaterThanOrEqual(g.y);
  }
  expect(hits).toBe(12);
  const stalled = new World({ ...w.c, gravity: 0 });
  stalled.advance(10);
  expect(stalled.score).toBe(0);
  expect(stalled.result?.success).toBe(false);
});
test("survival depends on the number of blues at the deadline", () => {
  for (const cooldown of [0.1, 1.5]) {
    const w = new World({ ...config("B075-1"), cooldown });
    w.advance(10);
    const left = (w.system as Swarm).balls.filter((b) => b.tint === 1).length;
    expect(left).toBe(138 - w.score);
    expect(w.result?.label).toBe(
      cooldown === 0.1 ? "TOTAL INFECTION" : left + " BLUE SURVIVED",
    );
  }
});
test("each independent gate track advances only when its own marble clears", () => {
  const w = new World(config("B079-1")),
    s = w.system as GateDrop;
  const counts = [0, 0];
  let separated = false;
  for (let i = 0; i < 2400 && !w.result; i++) {
    w.step();
    for (const side of [0, 1]) {
      const lane = s.lanes[side];
      if (lane.passed === counts[side]) continue;
      const g = s.gate(counts[side]++, side);
      expect(
        Math.abs(w.bodies[side].x - g.x) + w.c.radius + 5,
      ).toBeLessThanOrEqual(g.gap);
      expect(lane.depth).toBeGreaterThanOrEqual(g.y);
    }
    separated ||= Math.abs(s.lanes[0].camera - s.lanes[1].camera) > 50;
  }
  expect(separated).toBe(true);
  expect(Math.max(...counts)).toBe(8);
  expect(w.winner).toBe(
    counts[0] === counts[1] ? undefined : counts.indexOf(8),
  );
});
test("the first ice impact creates a crack before any recruits", () => {
  const w = new World(config("B078-1")),
    s = w.system as Demolition;
  expect(s.blocks).toHaveLength(113);
  for (let tick = 0; tick < 2400 && !s.blocks.some((b) => b.hp === 1); tick++)
    w.step();
  expect(s.blocks.some((b) => b.hp === 1)).toBe(true);
  expect(w.score).toBe(0);
  expect(s.active).toBe(1);
  w.advance(10);
  expect(w.score).toBe(113);
  expect(s.active).toBe(114);
});
test("each of four layers releases its original color", () => {
  const w = new World(config("B080-1")),
    s = w.system as Demolition;
  const expected = s.blocks.map((b) => b.tone).sort();
  expect(expected).toHaveLength(144);
  w.advance(10);
  expect(s.active).toBe(145);
  expect(s.blocks.length).toBe(0);
  expect(
    s.balls
      .slice(1)
      .map((b) => b.tint)
      .sort(),
  ).toEqual(expected);
});
test("moon contact advances the counter once per landing", () => {
  const w = new World(config("A079-1"));
  for (let i = 1; i <= 12; i++) {
    for (let tick = 0; tick < 240 && w.score < i; tick++) w.step();
    expect(w.score).toBe(i);
    expect(Math.abs(w.bodies[0].y)).toBeLessThan(0.001);
  }
  expect(w.result?.label).toBe("ALL MOONS LIT");
});
test("the additional hub modes produce distinct trajectories", () => {
  const paths = ["A077-3", "A078-3", "A079-3", "A080-3"].map((id) => {
    const w = new World(config(id));
    w.advance(2);
    return w.bodies[0].x.toFixed(3);
  });
  expect(new Set(paths).size).toBe(4);
});
