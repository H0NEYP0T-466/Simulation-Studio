import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import ledger from "./review";
import { Attention, OrbShuffle } from "./collection/attention";
import { RhythmTask } from "./collection/rhythmTask";
import { Kingdoms } from "./collection/kingdoms";
import { BreathGuide } from "./collection/breathGuide";

function scene(id: number, seed = 40) {
  const row = ledger.find((row) => row.files.includes("A" + id + "-2"))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed,
    duration: 6,
  });
}
test.each(Array.from({ length: 25 }, (_, i) => 301 + i))(
  "A%i reaches its actual answer and restores through replay",
  (id) => {
    const c = scene(id),
      w = new World(c);
    expect(preflight(c).warnings).toEqual([]);
    w.advance(6);
    expect(w.result?.success).toBe(true);
    const replay = World.restore(w.serialize());
    expect(replay.result).toEqual(w.result);
    expect(replay.events).toEqual(w.events);
    if (id < 304) {
      const m = w.system as BreathGuide;
      expect(m.q).toBe(c.rounds);
    } else if (id === 306) {
      const m = w.system as OrbShuffle;
      const x = m.balls[m.marked[0]].x;
      expect(x).toBeCloseTo(546 * ((m.answers[0] - 0.5) / c.count - 0.5));
      expect(m.label).toBe(
        "GOLD IS AT " + String.fromCharCode(64 + m.answers[0]),
      );
    } else if (id <= 310) {
      const m = w.system as Attention;
      expect(w.result?.label).toBe(m.turns.at(-1)?.answer);
    } else if (id <= 320) {
      const m = w.system as RhythmTask;
      const audible = w.events.filter((e) => e.gain !== 0);
      expect(audible.length).toBeGreaterThan(0);
      expect(audible.length).toBe(m.events.length);
      for (const [i, tone] of m.events.entries()) {
        expect(Math.abs(audible[i].time - tone.at)).toBeLessThan(0.0042);
        expect(audible[i].hz).toBe(tone.hz);
        expect(audible[i].gain).toBe(tone.gain);
        expect(audible[i].sweep).toEqual(tone.sweep);
      }
      for (const { tones, target, answer } of m.turns) {
        if (id === 311)
          expect(answer).toBe(tones[0].hz < tones[1].hz ? "HIGHER" : "LOWER");
        if (id === 312) expect(tones.findIndex((t) => t.gain < 1)).toBe(target);
        if (id === 313)
          expect(answer).toBe(
            tones[1].hz === tones[3].hz ? "SAME" : "DIFFERENT",
          );
        if (id === 315) expect(tones[0].sweep).toHaveLength(2);
      }
      if (id === 314)
        expect(m.total).toBe(m.events.filter((e) => e.hz > 500).length);
      if (id === 320)
        expect(m.total).toBe(
          m.turns.filter((t) => t.target & 2 && t.tones.length).length,
        );
    } else {
      const m = w.system as Kingdoms;
      expect(m.conversions).toBeGreaterThan(0);
      expect(m.census).toEqual(
        [0, 1, 2].map(
          (team) =>
            w.bodies.filter((b) => "tint" in b && b.tint === team).length,
        ),
      );
      if (w.winner !== undefined)
        expect(m.census[w.winner]).toBe(Math.max(...m.census));
      expect(replay.snapshot()).toEqual(w.snapshot());
    }
  },
);
test("A304 keeps the twentieth position visible until reveal", () => {
  const w = new World(scene(304)),
    m = w.system as Attention;
  w.advance(5.36);
  expect(m.steps).toBe(19);
  expect(m.reveal).toBe(false);
  w.advance(5.43);
  expect(m.reveal).toBe(true);
  expect(m.corners).toEqual(
    [0, 3, 12, 15].map((c) => m.turns.filter((t) => t.target === c).length),
  );
});
test("A309 keeps exactly one winning row in every seeded board", () => {
  const sets = new Set();
  for (let seed = 0; seed < 8; seed++) {
    const m = new World(scene(309, seed)).system as Attention;
    for (const turn of m.turns) {
      sets.add(JSON.stringify(turn.cells));
      const sums = Array.from(
        { length: 4 },
        (_, j) => turn.cells.filter((c) => Math.floor(c / 4) === j).length,
      );
      expect(sums[turn.target]).toBe(3);
      expect(sums.filter((n) => n === 3)).toHaveLength(1);
    }
  }
  expect(sets.size).toBeGreaterThan(16);
});
test("A310 changes only one symbol per round", () => {
  const m = new World(scene(310)).system as Attention;
  for (const t of m.turns) expect(t.cells[9]).not.toBe(t.cells[t.target]);
});
test("all starting formations include every team at minimum population", () => {
  for (let i = 321; i <= 325; i++) {
    const m = new World({ ...scene(i), count: 3 }).system as Kingdoms;
    expect(m.census).toEqual([1, 1, 1]);
  }
});
test("short rhythm scenes never lose a scheduled sound", () => {
  for (let id = 311; id <= 320; id++) {
    const w = new World({ ...scene(id), duration: 1, rounds: 20 });
    w.advance(1);
    const m = w.system as RhythmTask;
    expect(m.events.length).toBeGreaterThan(0);
    expect(w.events.filter((e) => e.gain !== 0)).toHaveLength(m.events.length);
  }
});
