import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import ledger from "./review";
import { PixelCuts } from "./collection/pixelCuts";
import { WinkLanes } from "./collection/winkLanes";
import { cards } from "./collection/cutPictures";

function config(i: number, params: Record<string, unknown> = {}) {
  const r = ledger.find((a) => a.files.includes("B" + i + "-1"))!;
  return parse({
    ...catalog.find((t) => t.id === r.template)!.defaults,
    ...r.settings,
    ...r.presentation,
    seed: 234,
    ...params,
  });
}
test.each(Array.from({ length: 25 }, (_, j) => 326 + j))(
  "B%i challenge and reveal",
  (i) => {
    const c = config(i);
    expect(preflight(c).warnings).toEqual([]);
    const w = new World(c);
    w.advance(4);
    expect(w.result).toBeUndefined();
    if (i <= 340) {
      const s = w.system as PixelCuts;
      expect(s.subject).toBe(c.cut_subject);
      expect(s.pixels).toBeGreaterThan(1);
      expect(s.pixels).toBeLessThan(16384);
      expect(s.hint).toBe(
        i <= 329
          ? "FRUIT"
          : i <= 334
            ? "GAME"
            : i <= 337
              ? "CRICKETER"
              : "FOOTBALLER",
      );
      w.advance(c.duration);
      expect(w.result?.label).toBe(c.cut_subject.toUpperCase());
      expect(s.cuts).toBe(254);
    } else {
      const s = w.system as WinkLanes;
      expect(s.notes).toHaveLength(c.blink_beats);
      expect(s.hits).toBeGreaterThan(0);
      expect(s.hits).toBeLessThan(c.blink_beats);
      expect(s.notes).toEqual((new World(c).system as WinkLanes).notes);
      w.advance(c.duration);
      expect(s.hits).toBe(c.blink_beats);
      expect(w.result?.label).toBe(
        s.notes.filter((n) => n.side === 2).length + " DOUBLE BLINKS",
      );
      expect(s.stage).toBe(3);
      const impacts = w.events.filter((e) => e.kind === "impact");
      expect(impacts).toHaveLength(c.blink_beats);
      impacts.forEach((e, i) =>
        expect(Math.abs(e.time - s.notes[i].at)).toBeLessThan(0.005),
      );
    }
  },
);
test.each(["Games", "Cricket", "Football", "Fruit"])(
  "%s decks stay in category and avoid early repeats",
  (cut_subject) => {
    const deck = (seed: number) =>
      (
        new World(config(326, { cut_subject, rounds: 3, seed }))
          .system as PixelCuts
      ).cards;
    expect(new Set(deck(5)).size).toBe(3);
    expect(deck(5)).toEqual(deck(5));
    expect(deck(5)).not.toEqual(deck(6));
    expect(deck(5).every((s) => cards[s][0] === cut_subject)).toBe(true);
  },
);
test("Double time halves intervals, echo repeats sides, seeded mascots vary", () => {
  const notes = (new World(config(350)).system as WinkLanes).notes;
  expect(notes[1].at - notes[0].at).toBeCloseTo(
    2 * (notes[25].at - notes[24].at),
  );
  const echo = (new World(config(348)).system as WinkLanes).notes;
  for (let i = 1; i < echo.length; i += 2)
    expect(echo[i].side).toBe(echo[i - 1].side);
  const faces = new Set(
    [1, 2, 3, 4, 5].map(
      (seed) =>
        (
          new World(config(341, { seed, blink_face: "Seeded" }))
            .system as WinkLanes
        ).face,
    ),
  );
  expect(faces.size).toBeGreaterThan(1);
});
