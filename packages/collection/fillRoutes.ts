import { vessels, vesselFeed, paintVessel } from "./vessels";
import { cos, sin, T, min, max, line, ring, type Pen } from "./system";
import type { Reservoir } from "./reservoir";
export const routes = new Set([
  ...vessels,
  "Terraces",
  "Trapdoor",
  "U bend",
  "Spiral chute",
  "Peg bin",
]);
const clamp = (t: number) => min(1, max(0, t));
function spiral(u: number, turns: number) {
  const r = 18 + 256 * u,
    a = u * T * turns;
  return [r * cos(a), r * sin(a)];
}
// Guided fills use the same stacking slots and burst event as other reservoirs.
// Each route returns true only once its last moving marble is seated.
export function feed(r: Reservoir, i: number) {
  const { m, mode, jitter } = r,
    { c } = m,
    b = m.balls[i],
    n = c.count,
    g = c.gate_count;
  const age = m.t / c.duration - (0.77 * max(0, i + 1 - c.starters)) / n;
  const u = clamp(age * (6 + c.speed)),
    j = jitter[i];
  const cols = Math.ceil(Math.sqrt(n * 0.8)),
    rows = Math.ceil(n / cols);
  const x = 440 * (((i % cols) + 0.5) / cols - 0.5),
    y = 260 - (525 * (Math.floor(i / cols) + 0.5)) / rows;
  b.hidden = false;
  if (vessels.has(mode)) return vesselFeed(r, i, u);
  b.size = min(205 / cols, 238 / rows);
  if (mode === "Terraces") {
    const per = Math.ceil(n / g),
      slot = i % per,
      row = Math.floor(i / per),
      h = 550 / g;
    const across = Math.ceil(Math.sqrt((per * 440) / h)),
      levels = Math.ceil(per / across);
    b.size = min(198 / across, ((h - 20) / levels) * 0.45);
    b.x =
      (row % 2 ? -1 : 1) *
      (-208 + 416 * u * (1 - ((slot % across) + 0.5) / across));
    b.y =
      -275 +
      row * h +
      u *
        u *
        (h - 12 - ((h - 20) * (Math.floor(slot / across) + 0.5)) / levels);
  } else if (mode === "Trapdoor") {
    const open = clamp((m.t / c.duration - 0.29) * 6 - (i / n) * 0.4);
    const top =
      -68 -
      195 * clamp((Math.floor(i / cols) + 0.5) / Math.ceil((0.45 * n) / cols));
    const bottom = 260 - (296 * (Math.floor(i / cols) + 0.5)) / rows;
    b.x = x * (1 - 0.8 * sin(open * Math.PI));
    b.y =
      (-292 + (top + 292) * u) * (1 - open * open) +
      (-295 + (bottom + 295) * u * u) * open * open;
    b.size = min(b.size, 137 / rows);
    return open === 1 && u === 1;
  } else if (mode === "U bend") {
    const across = Math.ceil(Math.sqrt(n / 6)),
      levels = Math.ceil(n / (2 * across));
    const dest =
      (i % 2 ? 1 : -1) *
      (86 + 140 * (((Math.floor(i / 2) % across) + 0.5) / across));
    const height = (520 * (Math.floor(i / (2 * across)) + 0.5)) / levels;
    b.size = min(63 / across, 238 / levels);
    const t = clamp(u * 3),
      v = clamp(u * 3 - 1),
      w = clamp(u * 3 - 2);
    b.x = -157 + (dest + 157) * v;
    b.y = -275 + 515 * t * t - height * w;
  } else if (mode === "Spiral chute") {
    const turns = 1 + g * 0.25;
    const target = Math.sqrt((i + 0.5) / n);
    const [px, py] = spiral(1 - (1 - target) * u, turns);
    const angle = T * (1 - (1 - target) * u) * turns;
    b.x = px + cos(angle) * j * 62;
    b.y = py + sin(angle) * j * 62;
    b.size = min(24, 208 / Math.sqrt(n));
  } else {
    // The guides choose a seeded side at each staggered pin. Project
    // onto its clearance circle so a descending marble cannot cross it.
    b.size = min(b.size, 230 / g - 15);
    b.x = x + sin(u * Math.PI * g) * j * 50 * (1 - u);
    b.y = -290 + (y + 290) * u * u;
    for (let row = 0; row < g; row++) {
      const dy = b.y - pegY(row, g),
        clearance = b.size + 14;
      if (Math.abs(dy) >= clearance) continue;
      for (let col = 0; col < 4 - (row % 2); col++) {
        const px = pegX(row, col),
          dx = b.x - px;
        if (dx * dx + dy * dy < clearance ** 2)
          b.x =
            px +
            Math.sign(x - px || j || 1) * Math.sqrt(clearance ** 2 - dy ** 2);
      }
    }
  }
  return u === 1;
}
const pegX = (row: number, col: number) => (col - 1.5 + 0.5 * (row % 2)) * 100;
const pegY = (row: number, rows: number) => -245 + ((row + 0.5) * 455) / rows;
export function drawRoute(r: Reservoir, g: Pen) {
  const { m, mode } = r,
    k = m.c.gate_count,
    color = "#9ed4eb",
    gold = "#ffbf69";
  if (vessels.has(mode)) return paintVessel(r, g);
  const bar = (x: number, y: number, a: number, b: number) =>
    line(g, x, y, a, b, color, 4);
  if (mode === "Spiral chute") {
    ring(g, 0, 0, 307, color, 4);
    for (let i = 1; i <= 180; i++) {
      const [x, y] = spiral((i - 1) / 180, 1 + k * 0.25),
        [a, b] = spiral(i / 180, 1 + k * 0.25);
      bar(x, y, a, b);
    }
    return;
  }
  if (mode === "Terraces") {
    for (let i = 1; i <= k; i++) {
      const y = -275 + (550 * i) / k;
      bar(-220, y, 220, y);
      bar(-220, y, -220, y - 550 / k + 16);
      bar(220, y, 220, y - 550 / k + 16);
    }
    return;
  }
  bar(-235, -290, -235, 270);
  bar(235, -290, 235, 270);
  bar(-235, 270, 235, 270);
  if (mode === "Trapdoor") {
    const y = -52 - 155 * clamp((m.t / m.c.duration - 0.29) * 6);
    bar(-235, -52, -84, -52);
    bar(84, -52, 235, -52);
    line(g, -84, y, 84, y, gold, 10);
    bar(0, y, 0, -310);
  } else if (mode === "U bend") {
    bar(-74, -290, -74, 164);
    bar(74, -290, 74, 164);
    bar(-74, 164, 74, 164);
  } else {
    for (let i = 0; i < k; i++)
      for (let j = 0; j < 4 - (i % 2); j++)
        ring(g, pegX(i, j), pegY(i, k), 12, gold, 4);
  }
}
