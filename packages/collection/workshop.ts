import type { Machine } from "./machines";
import {
  type Pen,
  PI,
  T,
  max,
  min,
  sin,
  cos,
  sqrt,
  ring,
  line,
  disk,
  text,
} from "./system";
import { paddle } from "./paddles";

import { lattice } from "./machineLattice";
import { fieldNames } from "./rotorFields";
const tools = new Set([
  ...fieldNames,
  "Granite rollers",
  "Shredder belt",
  "Cross shears",
  "Stepping walls",
  "Citadel",
  "Hyperbolic rim",
  "Star chords",
  "Quasicrystal",
  "Twist ribbon",
  "Hypercube",
  "Fractal pegs",
  "Standing waves",
  "Territories",
  "Constant width",
  "Golden vanes",
  "Hex births",
  "Inverted rim",
  "Mirror sectors",
  "Portal rim",
  "Magnetic cage",
  "Geodesics",
  "Harmonics",
  "Shear fluid",
  "Gimbal",
  "Tunneling",

  "Shears",
  "Laser fan",
  "Mill twins",
  "Closing cell",
  "Swing blades",
  "Radial rams",
  "Acid bath",
  "Speed filter",
  "Drop gates",
  "Screw press",
  "Twin vent",
  "Conveyor",
  "Steel jaws",
  "Needle bed",
  "Rim flails",
  "Laser sieve",
  "Petal iris",
  "Drop hammer",
]);
export function isWorkshop(mode: string) {
  return tools.has(mode);
}
export type Emit = (
  x: number,
  y: number,
  u: number,
  v: number,
  r: number,
  color: string,
  kind?: string,
  vx?: number,
  vy?: number,
  spin?: number,
) => void;
const ice = "#a8edff",
  gold = "#ffbf57",
  red = "#ff758b",
  white = "#fff8ee";
export function workshop(m: Machine, bar: Emit, shade: string) {
  const { c, t, a } = m,
    { rotor_pins: k, arms: n, gate_count: g, speed: s, pin_distance: d } = c;
  const tip = (x: number, y: number, r: number, col: string, vx = 0, vy = 0) =>
    bar(x, y, x, y, r, col, "pin", vx, vy);
  if (k === "Shears" || k === "Laser fan") {
    for (let j = 0; j < n; j++) {
      const q = a + (T * j) / n;
      const r = d || 220;
      if (k === "Shears") {
        paddle(
          c,
          (x, y, u, v, w) => bar(x, y, u, v, w, shade, "steel", 0, 0, s),
          q,
          0,
          r * (j % 2 ? 1 - 0.55 * c.bend : 1),
          6,
          0,
        );
      } else {
        const rate = g === 1 ? s : s * (1 - j * 0.36),
          theta = g === 1 ? q : t * rate + 0.08 * j;
        bar(
          10 * cos(theta),
          10 * sin(theta),
          (r + 48) * cos(theta),
          (r + 48) * sin(theta),
          3,
          shade,
          "laser",
          0,
          0,
          rate,
        );
      }
    }
    if (k === "Laser fan" && g > 1)
      for (let j = 0; j < c.bowl_pins; j++) {
        const q = (T * j) / c.bowl_pins;
        tip(284 * cos(q), 284 * sin(q), 8, gold);
      }
    tip(0, 0, 15, shade);
  } else if (k === "Mill twins") {
    const distance = d || 110,
      radius = min(79, distance * 0.94, 285 - distance);
    const omega = s * c.bend * 0.45,
      phase = omega * t + 0.33;
    for (const side of [-1, 1]) {
      const x = side * distance * cos(phase),
        y = side * distance * sin(phase),
        spin = side * s;
      const vx = -omega * y + spin * y,
        vy = omega * x - spin * x;
      bar(x, y, x, y, radius, shade, "gear", vx, vy, spin);
      for (let i = 0; i < n; i++) {
        const q = (T * i) / n + spin * t,
          r = radius * 1.04;
        bar(
          x + r * cos(q),
          y + r * sin(q),
          x + r * cos(q),
          y + r * sin(q),
          min(9, radius * 0.16),
          shade,
          "tooth",
          vx,
          vy,
          spin,
        );
      }
    }
  } else if (k === "Closing cell") {
    m.wall = 305 - (d || 155) * min(1, m.progress * 1.45);
  } else if (k === "Drop hammer") {
    const beat = 0.5 - 0.5 * cos(a),
      y = -239 + (d || 245) * 1.4 * beat ** 4;
    bar(
      -116,
      y,
      116,
      y,
      25,
      gold,
      "ram",
      0,
      2.8 * (d || 245) * s * sin(a) * beat ** 3,
    );
    bar(-207, 181, 207, 181, 10, ice, "anvil");
  } else if (k === "Swing blades" || k === "Rim flails") {
    for (let j = 0; j < g; j++) {
      const rim = k === "Rim flails",
        theta = rim
          ? 0.22 * a + (T * j) / g
          : -PI / 2 + (g === 1 ? 0 : (j / (g - 1) - 0.5) * 1.1);
      const x = 275 * cos(theta),
        y = 275 * sin(theta),
        rate = rim ? 0.22 * s : 0;
      const q =
          theta +
          PI +
          0.82 * sin(a + PI * j + (rim ? 0.65 * j : 0.33 * c.bend * j)),
        omega =
          rate +
          0.82 * s * cos(a + PI * j + (rim ? 0.65 * j : 0.33 * c.bend * j)),
        length = d || 185;
      const u = x + length * cos(q),
        v = y + length * sin(q);
      bar(
        x,
        y,
        u,
        v,
        5,
        shade,
        "hinge",
        (omega - rate) * y,
        (rate - omega) * x,
        omega,
      );
      const size = rim ? 13 : c.bend * 28;
      if (size > 1)
        tip(
          u,
          v,
          size,
          shade,
          -rate * y - omega * (v - y),
          rate * x + omega * (u - x),
        );
    }
  } else if (k === "Radial rams" || k === "Petal iris") {
    const iris = k === "Petal iris";
    for (let i = 0; i < n; i++) {
      const q = (T * i) / n + (iris ? 0.26 * a : PI / 4),
        l = iris ? d || 150 : 286;
      const phase = a + (iris ? 0 : PI * i),
        r = l - (d || 138) * (0.5 + 0.5 * sin(phase)),
        dr = -(d || 138) * s * 0.5 * cos(phase);
      const x = cos(q),
        y = sin(q);
      bar(
        l * x,
        l * y,
        r * x,
        r * y,
        iris ? 9 : 14,
        shade,
        "ram",
        dr * x,
        dr * y,
        iris ? s * 0.26 : 0,
      );
      tip(l * x, l * y, 12, iris ? ice : red);
    }
  } else if (k === "Acid bath" || k === "Conveyor") {
    const h = d || 154,
      half = sqrt(305 ** 2 - h * h);
    bar(-half, h, half, h, 7, shade, k === "Acid bath" ? "acid" : "belt");
  } else if (k === "Speed filter") {
    const x = (d || 207) * sin(a),
      h = sqrt(304 ** 2 - x * x);
    bar(x, -h, x, h, 4, gold, "sensor", (d || 207) * s * cos(a));
  } else if (k === "Drop gates") {
    for (let j = 0; j < g; j++) {
      const x = ((j - (g - 1) / 2) * 432) / g,
        h = sqrt(296 ** 2 - x * x);
      const phase = a - (T * j) / g,
        f = max(0, cos(phase)),
        len = min(2 * h, (d || 228) * 2);
      if (f > 0)
        bar(
          x,
          -h,
          x,
          -h + len * f,
          10,
          white,
          "gate",
          0,
          -s * len * sin(phase),
        );
    }
  } else if (k === "Screw press") {
    const x = d || 167;
    for (let j = 0; j < n; j++)
      paddle(
        c,
        (x1, y, u, v, r) =>
          bar(x1 - 70, y, u - 70, v, r, ice, "steel", 0, 70 * s, s),
        a + (T * j) / n,
        0,
        123,
        5,
        j,
      );
    for (let j = 0; j <= g; j++) {
      const step = 348 / (g + 1),
        y = -174 + step * j + 18 * sin(a);
      bar(x, y, x, y + step * 0.53, 8, gold, "rail", 0, 18 * s * cos(a));
    }
  } else if (k === "Steel jaws") {
    for (const sign of [-1, 1]) {
      const x = sign * (d || 108),
        q = -PI / 2 - sign * (0.17 + 0.38 * sin(a)),
        rate = -sign * 0.38 * s * cos(a);
      bar(
        x,
        153,
        x + 251 * cos(q),
        153 + 251 * sin(q),
        7,
        gold,
        "hinge",
        rate * 153,
        -rate * x,
        rate,
      );
      for (let j = 1; j <= g; j++) {
        const length = (230 * j) / g,
          u = x + length * cos(q),
          v = 153 + length * sin(q);
        bar(
          u,
          v,
          u - 17 * sign,
          v,
          5,
          gold,
          "rail",
          rate * 153,
          -rate * x,
          rate,
        );
      }
    }
  } else if (k === "Needle bed") {
    for (let j = 0; j < n; j++) {
      const x = 405 * ((j + 0.5) / n - 0.5),
        h = sqrt(291 ** 2 - x * x),
        q = a + (T * j) / n,
        length = d || 150;
      bar(
        x,
        h,
        x,
        h - 19 - length * (0.5 + 0.5 * cos(q)),
        5,
        ice,
        "needle",
        0,
        0.5 * length * s * sin(q),
      );
    }
  } else if (k === "Laser sieve") {
    for (const sign of [-1, 1]) {
      const q = sign * (0.54 + 0.26 * sin(a)),
        omega = sign * 0.26 * s * cos(a);
      for (let j = 0; j < g; j++) {
        const r = (d || 155) * ((j + 0.5) / g - 0.5) * 2,
          h = sqrt(302 ** 2 - r * r),
          x = -r * sin(q),
          y = r * cos(q);
        bar(
          x - h * cos(q),
          y - h * sin(q),
          x + h * cos(q),
          y + h * sin(q),
          3,
          sign < 0 ? red : ice,
          "laser",
          0,
          0,
          omega,
        );
      }
    }
  } else lattice(m, bar, shade);
}
export function paintTool(
  m: Machine,
  g: Pen,
  kind: string,
  o: Machine["bars"][number],
  color: string,
  lit: boolean,
) {
  const { x, y, u, v, r } = o;
  if (kind === "acid") {
    g.beginPath();
    g.arc(0, 0, 305, Math.asin(y / 305), PI - Math.asin(y / 305));
    g.closePath();
    g.fillStyle = "#9dff4780";
    g.fill();
  } else if (kind === "belt") {
    for (let j = 0; j < 12; j++) {
      const l = x + (u - x) * ((j / 12 + m.a * 0.15) % 1);
      line(g, l, y, l + 7, y, gold, 12);
    }
  } else if (kind === "sensor") {
    text(g, 0, -318, "SPLIT BELOW " + m.c.split_speed, gold, 17);
  } else if (kind === "gear") {
    disk(g, x, y, r, lit ? gold : "#273442");
    ring(g, x, y, r, color, 4);
    disk(g, x, y, 12, gold);
    for (let i = 0; i < 4; i++) {
      const a = o.spin * m.t + (i * PI) / 2;
      disk(
        g,
        x + 0.57 * r * cos(a),
        y + 0.57 * r * sin(a),
        r * 0.125,
        "#101725",
      );
    }
    return true;
  } else if (kind === "tooth") {
    disk(g, x, y, r, lit ? white : color);
    return true;
  } else if (kind === "needle") disk(g, u, v, 6, red);
  else if (kind === "laser" || kind === "steel") {
    for (let j = 1; j <= 6; j++) {
      const q = -j * o.spin * 0.014;
      line(
        g,
        x,
        y,
        u * cos(q) - v * sin(q),
        u * sin(q) + v * cos(q),
        color + "22",
        r * 2,
      );
    }
    line(g, x, y, u, v, color, 3 * r);
    line(g, x, y, u, v, white, 1.1 * r);
    return true;
  } else if (kind === "ram" && m.c.rotor_pins === "Drop hammer") {
    for (const a of [-76, 0, 76]) line(g, a, -288, a, y, "#8294b1", 10);
  }
  return false;
}
