import { expect, test } from "vitest";
import { catalog, parse } from "./core";
import { flagChoices } from "./collection/quiz";
import { questions } from "./variation";
import ledger from "./review.json";

test("B128 reproduces Nigeria, Belgium and Germany with Germany in C", () => {
  const recipe = ledger.find((row) => row.files.includes("B128-1"))!;
  const scene = parse({
    ...catalog.find((item) => item.id === recipe.template)!.defaults,
    ...recipe.settings,
    seed: 63019582,
  });
  expect(questions(scene)).toEqual(["de"]);
  expect(flagChoices("de", scene.seed, 0).map(({ code }) => code)).toEqual([
    "ng",
    "be",
    "de",
  ]);
});
