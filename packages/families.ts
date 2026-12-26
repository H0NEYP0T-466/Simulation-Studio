import definitions from "./families.json";
import { catalog, parse, type Scene } from "./core";

const byId = new Map(catalog.map((t) => [t.id, t]));
const groups = Object.entries(definitions).map(([id, g]) => ({
  ...g,
  id,
  variants: g.variants.map((key) => byId.get(key)!),
}));
export const families = catalog.flatMap((t) => {
  const group = groups.find((g) => g.variants.includes(t));
  if (group && group.variants[0] !== t) return [];
  return [
    {
      category: t.category,
      ...(group ?? { id: t.id, name: t.name, label: "", variants: [t] }),
    },
  ];
});
export const familyFor = (id: string) =>
  families.find((f) => f.variants.some((v) => v.id === id))!;
export function switchDesign(c: Scene, id: string) {
  const target = familyFor(c.template).variants.find((t) => t.id === id);
  if (!target) throw Error("Unknown design for this family");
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
