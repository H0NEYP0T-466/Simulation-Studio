import { cos, sin, T, min, max, line, ring, disk, type Pen } from "./system";
import type { Reservoir } from "./reservoir";

export const vessels = new Set([
  "Twin bottles",
  "Spill shelves",
  "Ceiling",
  "Annulus",
  "Funnel gate",
  "Split bin",
  "Bottle",
  "Twin feeds",
  "Baffles",
  "Octagon rotor",
]);
const clamp = (v: number) => min(1, max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const wall = "#b7e5fa",
  gold = "#ffc566";
function shelf(row: number, count: number) {
  const y = -235 + (470 * (row + 1)) / (count + 1);
  return { y, sign: row % 2 ? -1 : 1 };
}
function crossAngle(r: Reservoir) {
  return r.m.a * 0.72;
}
export function vesselFeed(r: Reservoir, i: number, u: number) {
  const { m, mode } = r,
    { c } = m,
    n = c.count,
    b = m.balls[i],
    // Delay the right stream until pressure builds on the inlet side.
    lead = mode === "Split bin" ? Math.floor(n * 0.19) : 0,
    side = i < lead ? -1 : i >= n - lead ? 1 : (i - lead) % 2 ? 1 : -1,
    j = r.jitter[i],
    progress = m.t / c.duration;
  const dual = mode === "Twin bottles" || mode === "Split bin";
  const slot = dual
      ? i < lead
        ? i
        : i >= n - lead
          ? i - Math.ceil(n / 2)
          : Math.floor((i - lead) / 2) + (side < 0 ? lead : 0)
      : i,
    cols = Math.ceil(Math.sqrt(n * 0.88) / (dual ? 2 : 1)),
    rows = Math.ceil(n / (cols * (dual ? 2 : 1)));
  const span = dual ? 198 : 430,
    center = dual ? side * 116 : 0;
  const x = center + span * (((slot % cols) + 0.5 + 0.08 * j) / cols - 0.5);
  const height = mode === "Ceiling" ? -1 : 1;
  const y = height * (250 - (465 * (Math.floor(slot / cols) + 0.5)) / rows);
  b.size = min(span / cols, 465 / rows) * 0.45;
  b.x = x;
  b.y = mix(-284 * height, y, u * u);
  if (mode === "Ceiling") {
    b.x = mix(-154 + 30 * j, x, u);
    b.y = mix(-264, y, u * u);
  } else if (mode === "Twin bottles" || mode === "Bottle") {
    const opening = mode === "Bottle" ? 0 : center;

    b.y = mix(
      -310,
      260 - (397 * (Math.floor(slot / cols) + 0.5)) / rows,
      u * u,
    );
    b.x = mix(opening + 18 * j, x, clamp((b.y + 247) / 113));
    b.size = min(b.size, 173 / rows);
  } else if (mode === "Twin feeds") {
    const entry = clamp(3 * u),
      fall = clamp((3 * u - 1) / 2);
    b.x = mix(side * mix(245, 133, entry), x * 0.7, fall);
    b.y = mix(mix(-342, -205, entry), y * 0.9, fall * fall);
    b.size *= 0.69;
  } else if (mode === "Split bin") {
    const leak = side > 0 ? clamp((u - 0.23) * 2) : u;
    b.x = mix(-112 + 30 * j, x, leak);
    b.y = mix(-284, y, u * u);
  } else if (mode === "Annulus") {
    // Fill paired arcs from the lower crescent to the crown.
    const bands = Math.max(1, Math.round(Math.sqrt(n / 7))),
      band = Math.floor(i / 2) % bands;
    const rad = 106 + ((band + 0.5) * 185) / bands;
    const angle = T * (0.25 + side * clamp((i + 0.5) / n + 0.018 * j) * 0.5);
    const q = mix(-T / 4 + (side < 0 ? 0 : T), angle, u);
    b.x = cos(q) * rad;
    b.y = sin(q) * rad;
    b.size = min(25, 85 / bands, ((rad * T * bands) / n) * 0.45);
  } else if (mode === "Funnel gate") {
    const open = clamp((progress - 0.28 - (i / n) * 0.24) * 6);
    const base =
      -96 - 170 * clamp((Math.floor(i / cols) + 0.5) / (0.42 * rows));
    const top = mix(-296, base, u * u);
    const throat = clamp(open * 2);
    b.x = mix(x * clamp((-top - 36) / 245), j * 32, throat);
    b.y = mix(top, -68, throat);
    const drop = clamp(open * 2 - 1);
    b.x = mix(b.x, x, drop);
    b.y = mix(
      b.y,
      mix(-68, 255 - (302 * (Math.floor(i / cols) + 0.5)) / rows, u * u),
      drop * drop,
    );
    b.size = min(b.size, 130 / rows);
    return open === 1 && u === 1;
  } else if (mode === "Spill shelves" || mode === "Baffles") {
    const k = c.gate_count;
    const layer = min(k, Math.floor((i * (k + 1)) / n));
    const at = u * (layer + 1),
      row = min(layer, Math.floor(at)),
      f = at - row;
    const shelfX = (l: number) =>
      l < 0
        ? -170
        : mode === "Spill shelves"
          ? shelf(l, k).sign * 169
          : l % 2
            ? 165
            : 0;
    const shelfY = (l: number) =>
      l < 0 ? -280 : l === k ? 274 : shelf(l, k).y;
    const end = row === layer;
    const gap = shelfY(row) - shelfY(row - 1);
    const per = Math.ceil(n / (k + 1)),
      across = Math.ceil(per / 2);
    b.size = min(
      (mode === "Baffles" && row % 2 ? 119 : 139) / across,
      gap * 0.19,
    );
    const fraction = ((i % across) + 0.5) / across;
    let target = 400 * (fraction - 0.5);
    if (row < k) {
      if (mode === "Spill shelves")
        target = -shelf(row, k).sign * 79 + 285 * (fraction - 0.5);
      else if (row % 2) target = 246 * (fraction - 0.5);
      else target = Math.sign(target || 1) * (57 + Math.abs(target) * 0.8);
    }
    b.x = mix(shelfX(row - 1), end ? target : shelfX(row), f);
    b.y = mix(
      shelfY(row - 1),
      shelfY(row) - (end ? (1 + 2 * (Math.floor(i / across) % 2)) * b.size : 0),
      f * f,
    );
  } else if (mode === "Octagon rotor") {
    const chop = max(0, Math.abs(x) + Math.abs(y) - 320);
    b.x = mix(56 * j, x - Math.sign(x) * chop * 0.5, u * u);
    b.y = mix(-245, y - Math.sign(y) * chop * 0.5, u * u);
    // Resolve the two rotating bars in their local frame while the load falls.
    const a = crossAngle(r),
      ca = cos(a),
      sa = sin(a);
    let px = ca * b.x + sa * b.y,
      py = ca * b.y - sa * b.x;
    const pad = b.size + 5;
    if (Math.abs(px) < 84 && Math.abs(py) < pad) py = Math.sign(py || 1) * pad;
    if (Math.abs(py) < 84 && Math.abs(px) < pad) px = Math.sign(px || 1) * pad;
    b.x = px * ca - py * sa;
    b.y = py * ca + px * sa;
  }
  return u === 1;
}
export function paintVessel(r: Reservoir, g: Pen) {
  const { mode, m } = r,
    k = m.c.gate_count;
  function path(...p: number[]) {
    for (let i = 2; i < p.length; i += 2)
      line(g, p[i - 2], p[i - 1], p[i], p[i + 1], wall, 5);
  }
  if (mode === "Annulus") {
    ring(g, 0, 0, 292, wall, 5);
    ring(g, 0, 0, 105, gold, 4);
    return;
  }
  if (mode === "Octagon rotor") {
    const a = crossAngle(r);
    path(
      -108,
      -264,
      108,
      -264,
      264,
      -108,
      264,
      108,
      108,
      264,
      -108,
      264,
      -264,
      108,
      -264,
      -108,
      -108,
      -264,
    );
    for (let j = 0; j < 4; j++)
      line(
        g,
        0,
        0,
        84 * cos(a + (j * T) / 4),
        84 * sin(a + (j * T) / 4),
        gold,
        9,
      );
    disk(g, 0, 0, 12, wall);
    return;
  }
  if (mode === "Ceiling") {
    path(-229, -270, -229, 202, -165, 266, 165, 266, 229, 202, 229, -270);
    return;
  }
  if (mode === "Twin feeds") {
    path(-270, -336, -160, -198, -160, 266, 160, 266, 160, -198, 270, -336);
    path(-215, -362, -109, -224);
    path(215, -362, 109, -224);
    return;
  }
  path(-232, 270, 232, 270);
  for (const s of [-1, 1]) {
    if (mode === "Twin bottles") {
      path(s * 232, 270, s * 232, -134, s * 156, -247, s * 156, -310);
      path(s * 76, -310, s * 76, -247, s * 10, -134, s * 10, 270);
    } else if (mode === "Bottle") {
      path(s * 232, 270, s * 232, -134, s * 51, -247, s * 51, -310);
      line(g, -65, -310, 65, -310, gold, 8);
    } else path(s * 232, 270, s * 232, -288);
  }
  if (mode === "Funnel gate") {
    path(-232, -288, -39, -68);
    path(232, -288, 39, -68);
    if (m.t < m.c.duration * 0.28) line(g, -39, -68, 39, -68, gold, 8);
  } else if (mode === "Split bin") {
    for (let y = -280; y < 266; y += 33) path(0, y, 0, y + 17);
  } else if (mode === "Spill shelves" || mode === "Baffles") {
    for (let i = 0; i < k; i++) {
      const { y, sign } = shelf(i, k);
      if (mode === "Spill shelves")
        path(-232 * sign, y, 74 * sign, y, 74 * sign, y - 29);
      else if (i % 2) path(-133, y, 133, y);
      else {
        path(-232, y, -49, y);
        path(49, y, 232, y);
      }
    }
  }
}
