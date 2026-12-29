import { teamSets } from "./teamSets";
import type { Scene, catalog } from "./core";
import countries from "./countries.json";
import decks from "./decks.json";
export { countries, decks };
export const byCode = new Map(countries.map((row) => [row.code, row]));
export function flagPool(c: Scene) {
  const codes = c.countries
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  const unique = new Set(codes);
  if (codes.length !== unique.size || codes.some((v) => !byCode.has(v)))
    throw Error("Use unique two-letter country codes");
  const pool = countries
    .filter(
      (r) =>
        (!codes.length || unique.has(r.code)) &&
        (!c.distinct_flags || codes.length > 0 || r.code === r.design) &&
        (c.region === "World" || r.region === c.region) &&
        (c.difficulty === "All" || (c.difficulty === "Starter") === r.starter),
    )
    .map((r) => r.code);
  if (c.distinct_flags && codes.length)
    return Array.from(
      new Map(pool.map((k) => [byCode.get(k)!.design, k])).values(),
    );
  return pool;
}
// These streams are independent of body spawning, so adding a particle never changes a quiz.
const step = (v: number) => (v * 48271) % 2147483647;
export function shuffle<T>(cards: T[], state: number) {
  for (let i = cards.length - 1; i > 0; i--) {
    state = step(state);
    const j = state % (i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
export function deal(pool: string[], seed: number, count: number) {
  if (!pool.length) throw Error("Empty question pool");
  const base = shuffle([...pool], 71471),
    out: string[] = [];
  while (out.length < count) {
    const cards = [...base];
    let first = cards.splice(
      (seed + out.length / pool.length) % pool.length,
      1,
    )[0];
    shuffle(cards, 1 + ((seed + out.length) % 2147483646));
    if (out.at(-1) === first && cards.length)
      [first, cards[0]] = [cards[0], first];
    out.push(first, ...cards);
  }
  return out.slice(0, count);
}
export function teamName(code: string) {
  return byCode.get(code)?.name ?? code.split(" ")[0];
}
export function threadTeams(c: Scene) {
  if (c.template !== "thread") return [];
  if (c.team_set !== "Classic") {
    if (c.count < 2 || c.count > 6) throw Error("Choose two to six teams");
    return deal(
      c.team_set === "Mixed"
        ? Object.values(teamSets).flat()
        : teamSets[c.team_set],
      c.seed,
      c.count,
    );
  }
  if (!c.flag_teams) return [];
  const pool = flagPool(c);
  if (c.count < 2 || c.count > 6 || pool.length < c.count)
    throw Error("Choose two to six teams and enough unique countries");
  return deal(pool, c.seed, c.count);
}
export function questions(c: Scene) {
  if (c.variation !== "Dynamic") {
    if (c.question_order)
      throw Error("Classic scenes cannot have a question order");
    return [];
  }
  const pool =
    c.template === "flag"
      ? flagPool(c)
      : decks[c.template as keyof typeof decks];
  if (c.template === "flag" && pool.length < c.rounds)
    throw Error("Choose more countries or fewer rounds");
  if (c.question_order) {
    const order = c.question_order.split(",");
    if (
      !pool ||
      order.length !== c.rounds ||
      new Set(order).size !== order.length ||
      order.some((k) => !pool.includes(k))
    )
      throw Error("Invalid question order for this template and pool");
    return order;
  }
  return pool ? deal(pool, c.seed, c.rounds) : [];
}
export function answers(c: Scene) {
  return questions(c).map((key) =>
    c.template === "flag" ? byCode.get(key)!.name : key,
  );
}
export function remix(
  seed: number,
  { axes, defaults }: (typeof catalog)[number],
): Partial<Scene> {
  let state = step(1 + (seed % 2147483646));
  const patch: Record<string, number> = {};
  for (const [key, lo, hi, scale] of axes) {
    state = step(state);
    patch[key] =
      seed === defaults.seed
        ? Number(defaults[key as keyof Scene])
        : (+lo + (state % (+hi - +lo + 1))) / +scale;
  }
  return patch;
}
