import { expect, test } from "vitest";
import { families, switchDesign } from "./families";
import { catalog } from "./core";

test("every design remains reachable once and switches with valid defaults", () => {
  expect(families.flatMap((f) => f.variants.map((t) => t.id)).sort()).toEqual(
    catalog.map((t) => t.id).sort(),
  );
  for (const f of families.filter((x) => x.variants.length > 1)) {
    const initial = f.variants[0].defaults;
    for (const v of f.variants) {
      const scene = switchDesign(
        { ...initial, name: "My studio", seed: 731, width: 720, height: 1280 },
        v.id,
      );
      expect(scene).toMatchObject({
        name: "My studio",
        seed: 731,
        width: 720,
        height: 1280,
        template: v.id,
        count: v.defaults.count,
      });
      expect(switchDesign(initial, v.id).name).toBe(v.defaults.name);
    }
  }
  expect(() => switchDesign(catalog[0].defaults, "heart")).toThrow();
});
