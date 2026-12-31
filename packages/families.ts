import definitions from "./families.json";
import { catalog, parse, type Scene } from "./core";

const byId = new Map(catalog.map((t) => [t.id, t]));
const groups = Object.entries(definitions).map(([id, g]) => ({
  ...g,
  id,
  variants: g.variants.map((key) => byId.get(key)!),
}));
const byDesign = new Map(
  groups.flatMap((g) => g.variants.map((v) => [v.id, g] as const)),
);
export const families = catalog.flatMap((t) => {
  const group = byDesign.get(t.id);
  if (group && group.variants[0] !== t) return [];
  return [
    {
      category: t.category,
      ...(group ?? { id: t.id, name: t.name, label: "", variants: [t] }),
    },
  ];
});
const familyIndex = new Map(
  families.flatMap((f) => f.variants.map((v) => [v.id, f] as const)),
);
export const familyFor = (id: string) => familyIndex.get(id)!;
export function switchDesign(c: Scene, id: string) {
  const target = familyFor(c.template).variants.find((t) => t.id === id);
  if (!target) throw Error("Unknown design for this family");
  if (id === c.template) return c;
  const source = byId.get(c.template)!;
  // Carry deliberate edits only. Untouched values should adopt the new design's defaults.
  const transferable = new Set([
    "speed",
    "pull",
    "gravity",
    "gap",
    "rows",
    "radius",
    "bounce",
    "count",
  ]);
  const shared = Object.fromEntries(
    target.parameters
      .filter((key) => source.parameters.includes(key) && transferable.has(key))
      .filter((key) => key !== "count" || c.count <= target.body_limit)
      .filter(
        (key) => c[key as keyof Scene] !== source.defaults[key as keyof Scene],
      )
      .map((key) => [key, c[key as keyof Scene]]),
  );
  const {
    name,
    seed,
    palette,
    background,
    trails,
    glow,
    sparks,
    hud,
    caption,
    zoom,
    audio,
    volume,
    pitch,
    width,
    height,
    fps,
    duration,
    quality,
    format,
  } = c;
  return parse({
    ...target.defaults,
    ...shared,
    variation: c.variation,
    name:
      name === byId.get(c.template)!.defaults.name
        ? target.defaults.name
        : name,
    seed,
    palette,
    background,
    trails,
    glow,
    sparks,
    hud,
    caption,
    zoom,
    audio,
    volume,
    pitch,
    width,
    height,
    fps,
    duration,
    quality,
    format,
    ...(c.goal === "Continuous" ? { goal: c.goal } : {}),
  });
}
