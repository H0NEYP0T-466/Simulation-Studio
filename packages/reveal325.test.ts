import { expect, test } from "vitest";
import { catalog, parse, preflight, World } from "./core";
import ledger from "./review";
import { InkScene } from "./collection/inkScene";
import { PixelCuts } from "./collection/pixelCuts";
function config(i: number) {
  const row = ledger.find((r) => r.files.includes("B" + i + "-1"))!;
  return parse({
    ...catalog.find((t) => t.id === row.template)!.defaults,
    ...row.settings,
    ...row.presentation,
    seed: 40,
    duration: 6,
  });
}
test.each(Array.from({ length: 25 }, (_, i) => i + 301))(
  "B%i reveals its actual subject",
  (i) => {
    const c = config(i),
      w = new World(c);
    const s = w.system as PixelCuts | InkScene;
    expect(s.subject).toBe(i < 311 ? c.scene_subject : c.cut_subject);
    w.advance(2);
    expect(w.result).toBeUndefined();
    if (s instanceof PixelCuts) {
      expect(s.pixels).toBeGreaterThan(1);
      expect(s.pixels).toBeLessThan(s.edge ** 2);
    } else expect(s.amount).toBeLessThan(1);
    w.advance(6);
    if (s instanceof PixelCuts) expect(s.pixels).toBe(s.edge ** 2);
    expect(w.result?.label).toBe(
      s instanceof PixelCuts ? s.answer : s.subject.toUpperCase(),
    );
    expect(preflight(c).warnings).toEqual([]);
  },
);
test.each(["Cars", "Animals", "Landmarks", "Seeded"])(
  "deck %s changes with seed and replays",
  (cut_subject) => {
    const make = (seed: number) =>
      (
        new World(parse({ ...config(311), cut_subject, rounds: 4, seed }))
          .system as PixelCuts
      ).cards;
    expect(new Set(make(43)).size).toBe(4);
    expect(make(43)).toEqual(make(43));
    expect(make(43)[0]).not.toBe(make(44)[0]);
  },
);
