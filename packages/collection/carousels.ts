import { wakeRotor } from "./wakes";
import { checkpoints } from "./checkpoints";
import { drawLattice, latticeRadius } from "./lattice";
import { rotorFixtures } from "./rotorFixtures";
import { paddle } from "./paddles";
import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  T,
  PI,
  sin,
  cos,
  min,
  max,
  hypot,
  ring,
  disk,
  text,
  line,
  type Pen,
  type Marble,
  dt,
} from "./system";

export const carousels = new Set([
  "eight_swarm",
  "field_rotor",
  "tripod",
  "tier_rotor",
  "split_vanes",
  "square_orbit",
  "rotor_duel",
  "spoke_maze",
  "cam_follower",
  "flip_capsule",
  "air_curtain",
  "twin_satellites",
  "crown_rotors",
  "bumper_capsule",
  "spring_jaws",
  "wave_rollers",
  "blade_bloom",
  "snail_sluice",
]);
export const loadAt = (a: number) => (1 + sin(a * 1.4)) / 2;

// A capsule is the radius-258 offset of a short vertical segment.
export function capsuleOffset(y: number) {
  return y - max(-82, min(82, y));
}

function hubRadius(m: Machine) {
  const { c } = m;
  if (
    c.growing_hub &&
    ["Tier pins", "Corner pins"].includes(c.rotor_pins) &&
    c.field_mode === "Halo"
  ) {
    const fill = max(0, (m.active - c.starters) / max(1, c.count - c.starters));
    return 24 + 54 * fill;
  }
  if (
    c.field_mode === "Halo" &&
    ["Giant core", "Implosion core"].includes(c.rotor_pins)
  ) {
    if (!m.chamber) return 26;
    const initial = m.chamber?.initial ?? c.starters;
    const fill = max(
      0,
      min(1, (m.active - initial) / max(1, c.count - initial)),
    );
    return c.rotor_pins === "Implosion core"
      ? 26 + 108 * Math.pow(fill, 3)
      : 26 + 108 * fill;
  }
  if (c.field_mode === "Halo" && c.rotor_pins === "Lattice pins")
    return latticeRadius(m);
  switch (c.field_mode) {
    case "Binary":
      return 35;
    case "Coriolis":
      return 72;
    case "Saddle":
    case "Whirlpool":
    case "Spiral":
    case "Turning saddle":
    case "Shockwave":
    case "Halo":
    case "Compass":
    case "Vortices":
    case "Toroid":
      return 46;
    default:
      return 26;
  }
}
export function spiralAngle(a: number, r: number) {
  return 0.43 * a - 2.48 + (1.69 * r) / 292;
}
export function compassAngle(m: Machine) {
  return PI / 2 + m.a * 0.75;
}
function orbitalField(mode: string) {
  return [
    "Vortices",
    "Whirlpool",
    "Pulse",
    "Compass",
    "Halo",
    "Shockwave",
    "Oval",
    "Orbiting poles",
    "Twin currents",
    "Turning saddle",
    "Spiral",
  ].includes(mode);
}
export function orbitingPoles(m: Machine) {
  return Array.from({ length: 4 }, (_, i) => {
    const angle = -0.53 * m.a + (i * PI) / 2 + m.variant;
    return { x: 101 * cos(angle), y: 101 * sin(angle), sign: i % 2 ? -1 : 1 };
  });
}
export function fieldNodes(m: Machine) {
  const mode = m.c.field_mode,
    binary = mode === "Binary";
  const rate = binary
    ? -m.c.speed * 0.71
    : orbitalField(mode)
      ? m.c.speed * 0.65
      : 0;
  const radius = binary ? 122 : orbitalField(mode) ? 149 : 172;
  const phase = rate * m.t + (mode === "Coriolis" ? PI / 4 : 0);
  const n = binary ? 2 : 4;
  return Array.from({ length: n }, (_, i) => ({
    x: radius * cos(phase + (T * i) / n),
    y: radius * sin(phase + (T * i) / n),
    rate,
  }));
}
// After release the packing solver needs a clear chamber. Once the
// burst starts, disperse() ignores the fixtures, so they can be drawn again.
function visibleCarousel(m: Machine) {
  if (!carousels.has(m.kind)) return false;
  if (m.chamber?.burstAt != null)
    return m.kind === "field_rotor" && m.c.retain_rotor;
  return m.kind !== "field_rotor" || !m.chamber?.released;
}
export function carousel(m: Machine, bar: Segment) {
  const { kind: k, c, a } = m;
  if (!carousels.has(k)) return false;
  if (!visibleCarousel(m)) return true;
  const { speed: s, arms: n, stroke } = c;
  const point = (t: number, r: number, size: number, i: number) => {
    const x = r * cos(t),
      y = r * sin(t);
    bar(x, y, x, y, size, i, -s * y, s * x);
  };
  const arc = (
    t: number,
    u: number,
    r: number,
    d: number,
    i: number,
    spin = s,
  ) => {
    bar(r * cos(t), r * sin(t), d * cos(u), d * sin(u), 5, i, 0, 0, spin);
  };
  if (k === "flip_capsule") return true;
  if (k === "rotor_duel") {
    const len = min(stroke, 165);
    for (const side of [-1, 1]) {
      const omega = side * s;
      const t = omega * m.t + side * m.variant;
      const x = len * cos(t),
        y = len * sin(t),
        h = side * 148;
      bar(-x, h - y, x, h + y, 9, side < 0 ? 0 : 1, h * omega, 0, omega);
    }
  } else if (k === "spoke_maze") {
    bar(0, 0, 0, 0, 43, 1);
    for (let j = 0; j < n; j++) {
      const t = a + (T * j) / n;
      arc(t, t, 41, 280, 0);
      for (let i = 0; i < 3; i++) {
        const r = stroke * 0.54 + 68 * i;
        const u = (T * (j + 0.26 * i)) / n;
        arc(u, u + (T * 0.31) / n, r, r + 9, i + 1, 0);
      }
    }
  } else if (k === "cam_follower") {
    const omega = 2 * s,
      t = 0.08 + 0.33 * sin(2 * a),
      rate = 0.33 * omega * cos(2 * a);
    const x = -168,
      y = -110,
      l = stroke + 88;
    // The double-lobe cam lifts a follower twice per revolution.
    for (let j = 0; j < 2; j++) point(a + j * PI, 44, 44, 2);
    bar(x, y, x + l * cos(t), y + l * sin(t), 7, 0, y * rate, -x * rate, rate);
    const u = x + l * cos(t),
      v = y + l * sin(t);
    bar(u, v, u, v, 25, 0, y * rate, -x * rate, rate);
    bar(48, 113, 151, 113, 9, 2);
    for (let j = 0; j < 8; j++) {
      const f = (d: number) => [
        151 + 107 * sin((d * PI) / 16),
        -15 + 128 * cos((d * PI) / 16),
      ];
      const [x, y] = f(j),
        [u, v] = f(j + 1);
      bar(x, y, u, v, 4, 2);
    }
    for (let j = 0; j < n; j++) {
      const t = -a + (T * j) / n;
      bar(0, 176, 63 * cos(t), 176 + 63 * sin(t), 6, 1, -176 * s, 0, -s);
    }
  } else if (k === "eight_swarm") {
    if (m.chamber?.released) return true;
    for (let i = 0; i < 3; i++) {
      const q = a + (T * i) / 3,
        x = stroke * sin(q),
        y = stroke * 0.64 * sin(2 * q);
      const vx = stroke * s * cos(q),
        vy = 1.28 * stroke * s * cos(2 * q),
        spin = s * (i === 1 ? -2 : 2);
      bar(x, y, x, y, 26, i, vx, vy);
      for (let j = 0; j < n; j++) {
        const theta = spin * m.t + (T * j) / n + i;
        bar(
          x,
          y,
          x + 57 * cos(theta),
          y + 57 * sin(theta),
          6,
          i,
          vx + spin * y,
          vy - spin * x,
          spin,
        );
      }
    }
  } else if (k === "field_rotor") {
    if (c.rotor_pins.startsWith("Wake ")) {
      wakeRotor(m, bar);
      return true;
    }
    const hub = hubRadius(m);
    rotorFixtures(m, bar);
    if (c.rotor_pins === "Tree core") {
      const fill = m.active / c.count,
        length = 42 + 44 * fill;
      for (let i = 0; i < c.arms; i++) {
        const q = a + (T * i) / c.arms,
          x = length * cos(q),
          y = length * sin(q);
        bar(0, 0, x, y, 5, 0, 0, 0, s);
        for (const side of [-1, 1]) {
          const d = 0.56 * length,
            q2 = q + side * 0.8,
            u = x + d * cos(q2),
            v = y + d * sin(q2);
          bar(x, y, u, v, 4, 0, 0, 0, s);
        }
      }
      return true;
    }
    // Stationary pins deflect marbles but never trigger multiplication.
    const pin = (x: number, y: number) => bar(x, y, x, y, 4, 2);
    if (c.rotor_pins === "Rails") {
      for (let i = 0; i < 6; i++) {
        const y = -200 + i * 80,
          sign = i % 2 ? 1 : -1;
        const span = i === 0 || i === 5 ? 108 : 162;
        bar(-span, y - sign * 29, span, y + sign * 29, 4, 2);
        pin(-span - 16, y);
        pin(span + 16, y);
      }
    } else if (c.rotor_pins === "Funnels") {
      for (const y of [-161, 0, 161])
        for (const side of [-1, 1]) {
          bar(182 * side, y - 54, 45 * side, y + 44, 4, 2);
        }
    } else if (c.rotor_pins === "Rings") {
      for (const n of [6, 12])
        for (let i = 0; i < n; i++) {
          const t = (T * i) / n,
            r = n === 6 ? 98 : 191;
          pin(r * cos(t), r * sin(t));
        }
    } else if (c.rotor_pins === "Spiral") {
      for (let i = 0; i < 27; i++) {
        const t = i * 2.399963,
          r = 72 + i * 6.8;
        pin(r * cos(t), r * sin(t));
      }
    } else if (c.rotor_pins === "Rows" || c.rotor_pins === "Spectrum") {
      const rows = c.rotor_pins === "Rows" ? 2 : 3;
      for (let i = -rows; i <= rows; i++)
        for (let j = -4; j <= 4; j++) {
          const x = j * 58,
            y = (i * 201) / rows,
            d = hypot(x, y);
          if (d > hub + 12 && d < 266) pin(x, y);
        }
    }
    if (c.field_mode !== "Binary") bar(0, 0, 0, 0, hub, 2);
    if (
      !(c.field_mode === "Halo" && coloredPins(c.rotor_pins)) &&
      (c.field_mode === "Binary" || orbitalField(c.field_mode))
    ) {
      for (const node of fieldNodes(m)) {
        const omega = node.rate;
        bar(
          node.x,
          node.y,
          node.x,
          node.y,
          c.field_mode === "Binary" ? 25 : 16,
          2,
          -omega * node.y,
          omega * node.x,
        );
      }
    }
    for (let j = 0; j < n; j++) {
      const t = a + (T * j) / n;
      if (c.rotor_pins === "Orbit bumpers" && c.paddle === "Straight") {
        const x = 165 * cos(t),
          y = 165 * sin(t);
        bar(hub * cos(t), hub * sin(t), x, y, 5, 0, 0, 0, s);
        bar(x, y, x, y, 17, 0, -s * y, s * x);
        continue;
      }
      if (c.paddle !== "Original") {
        paddle(
          c,
          bar,
          t,
          hub,
          [
            "Pulse ring",
            "Flared ramps",
            "Pulse wells",
            "Swing gates",
            "Team pins",
            "Flash pins",
            "Pulse sectors",
            "Corner pins",
            "Paired ramps",
            "Checkpoint pins",
          ].includes(c.rotor_pins)
            ? 158
            : c.rotor_pins === "Vented pins"
              ? 188
              : 239,
          5,
          0,
        );
        continue;
      }
      arc(t, t, hub, 121, 0);
      arc(t, t + c.bend * 0.56, 121, 239, 1);
    }
  } else if (k === "tier_rotor") {
    if (m.chamber?.released) return true;
    for (let i = 0; i < 4; i++) {
      const t = 1.33 * a + (i * PI) / 2;
      arc(t, t, 33, 94, 0, s * 1.33);
    }
    for (let i = 0; i < n; i++) {
      const t = -0.95 * a + (T * i) / n;
      arc(t, t - 0.31, 100, 167, 1, -0.95 * s);
      const u = 0.67 * a + (T * (i + 0.5)) / n;
      arc(u, u + c.bend * 0.52, 179, 209, 2, 0.67 * s);
      arc(u + c.bend * 0.52, u + c.bend, 209, 248, 2, 0.67 * s);
    }
  } else if (k === "tripod") {
    if (m.chamber?.released) return true;
    const orbit = min(stroke, 159);
    for (let i = 0; i < n; i++) {
      const t = a + (i * T) / n,
        x = orbit * cos(t),
        y = orbit * sin(t);
      bar(0, 0, x, y, 4, 2, 0, 0, s);
      bar(x, y, x, y, 21, 2, -y * s, x * s);
      // The elbow rocks relative to its rotating carrier.
      const angle = t + 0.93 * sin(1.76 * a),
        omega = s * (1 + 0.93 * 1.76 * cos(1.76 * a));
      const u = x + 61 * cos(angle),
        v = y + 61 * sin(angle);
      const vx = y * (omega - s),
        vy = x * (s - omega);
      bar(x, y, u, v, 6, 1, vx, vy, omega);
      bar(
        u,
        v,
        u + 58 * cos(angle - c.bend),
        v + 58 * sin(angle - c.bend),
        6,
        1,
        vx,
        vy,
        omega,
      );
    }
  } else if (k === "split_vanes") {
    if (m.chamber?.released) return true;
    bar(0, 0, 0, 0, 39, 2);
    for (let j = 0; j < 2 * n; j++) {
      const short = j % 2,
        length = (stroke + 50) * (short ? 0.74 : 1);
      const start = a + (T * j) / (2 * n),
        curve = c.bend * (short ? 0.71 : 1);
      for (let part = 0; part < 3; part++) {
        const f = part / 3,
          u = (part + 1) / 3;
        arc(
          start + curve * f,
          start + curve * u,
          30 + (length - 30) * f,
          30 + (length - 30) * u,
          short,
        );
      }
    }
  } else if (k === "square_orbit") {
    const orbit = min(stroke, 155);
    for (let i = 0; i < 4; i++) {
      const t = a + (i * PI) / 2,
        x = orbit * cos(t),
        y = orbit * sin(t);
      // Both endpoints of each rod share the orbital angular velocity.
      bar(x, y, -y, x, 5, 2, 0, 0, s);
      const direction = i % 2 === 0 ? 1 : -1,
        omega = direction * 1.6 * s;
      const reach = min(94, orbit * 0.88);
      for (let j = 0; j < n; j++) {
        const angle = omega * m.t + (j * T) / n + (i * PI) / 2;
        const midX = x + reach * 0.48 * cos(angle),
          midY = y + reach * 0.48 * sin(angle);
        const vx = y * (omega - s),
          vy = x * (s - omega);
        bar(x, y, midX, midY, 5, i % 2, vx, vy, omega);
        bar(
          midX,
          midY,
          midX + reach * 0.52 * cos(angle + 0.59 * direction),
          midY + reach * 0.52 * sin(angle + 0.59 * direction),
          5,
          i % 2,
          vx,
          vy,
          omega,
        );
      }
      bar(x, y, x, y, 20, 2, -s * y, s * x);
    }
  } else if (k === "twin_satellites") {
    for (const side of [0, PI]) {
      const t = a + side,
        x = stroke * cos(t),
        y = stroke * sin(t),
        spin = -1.5 * s;
      const reach = min(115, 289 - stroke);
      for (let i = 0; i < n; i++) {
        const u = side - 1.5 * a + (T * i) / n;
        bar(
          x,
          y,
          x + reach * cos(u),
          y + reach * sin(u),
          6,
          side ? 1 : 0,
          y * (spin - s),
          x * (s - spin),
          spin,
        );
      }
      bar(x, y, x, y, 19, side ? 1 : 0, -s * y, s * x);
    }
    bar(0, 0, 0, 0, 32, 2);
  } else if (k === "air_curtain") {
    const { angle, omega } = curtain(a, s);
    for (const side of [0, PI]) {
      const t = angle + side,
        r = c.gap / 2,
        x = r * cos(t),
        y = r * sin(t);
      const u = t + (side ? 1 : -1) * 0.32,
        reach = stroke * 0.74;
      bar(x, y, x + reach * cos(u), y + reach * sin(u), 8, 1, 0, 0, omega);
    }
    for (let j = 0; j < 8; j++) {
      const t = (T * j) / 8 - a * 0.42;
      arc(t, t, 282, 300, 2, -s * 0.42);
    }
  } else if (k === "bumper_capsule") {
    point(0, 0, 30, n);
    for (let j = 0; j < n; j++) point(a + (T * j) / n, stroke, 29, j);
  } else if (k === "crown_rotors") {
    bar(0, 0, 0, 0, 87, 0);
    for (let i = 0; i < 16; i++) {
      const t = a + (T * i) / 16;
      arc(t, t, 84, 99, 0);
    }
    for (let j = 0; j < n; j++) {
      const t = (T * j) / n,
        x = stroke * cos(t),
        y = stroke * sin(t),
        omega = -1.5 * s;
      for (let i = 0; i < 3; i++) {
        const u = -1.5 * a + (T * i) / 3 + t;
        bar(
          x,
          y,
          x + 60 * cos(u),
          y + 60 * sin(u),
          6,
          j + 1,
          omega * y,
          -omega * x,
          omega,
        );
      }
    }
  } else if (k === "blade_bloom") {
    for (let j = 0; j < n; j++) {
      const t = a + (T * j) / n;
      if (c.paddle !== "Original") {
        paddle(c, bar, t, 0, 245, 5, j);
        continue;
      }
      for (let i = 0; i < 12; i++) {
        const b = i / 12,
          d = (i + 1) / 12;
        arc(t + c.bend * b, t + c.bend * d, 245 * b, 245 * d, j);
      }
    }
  } else if (k === "wave_rollers") {
    const fill = m.active / c.count;
    const radius = (t: number) =>
      60 + max(0, 1 - fill ** 3) * (92 + 44 * cos(t * n));
    bar(0, 0, 0, 0, 52, 0);
    for (let i = 0; i < 36; i++) {
      const t = (T * i) / 36,
        u = (T * (i + 1)) / 36;
      arc(t + a, u + a, radius(t), radius(u), 0);
    }
    for (let i = 0; i < n; i++) point(a + (T * i) / n, stroke + 29, 30, i + 1);
  } else {
    // Both gates have outer contact pads. Their inner geometry differs.
    for (let j = 0; j < 8; j++) {
      const t = (T * j) / 8 - a * 0.42;
      arc(t, t, 282, 300, 2, -s * 0.42);
    }
    for (const side of [0, PI]) {
      if (k === "spring_jaws") {
        const load = loadAt(a),
          r = stroke - 36 * load;
        const speed = -25.2 * s * cos(1.4 * a);
        for (let i = -3; i < 3; i++) {
          const t = a + side + (i * c.gap * T) / 2160,
            u = t + (c.gap * T) / 2160;
          const mid = (t + u) / 2;
          bar(
            r * cos(t),
            r * sin(t),
            r * cos(u),
            r * sin(u),
            6,
            0,
            speed * cos(mid),
            speed * sin(mid),
            s,
          );
        }
      } else {
        for (let j = 0; j < 10; j++) {
          const t = side + a + (c.bend * 2 * j) / 10;
          arc(
            t,
            t + c.bend * 0.2,
            36 + ((stroke - 36) * j) / 10,
            36 + ((stroke - 36) * (j + 1)) / 10,
            1,
          );
        }
        const t = side + a + 2 * c.bend,
          x = stroke * cos(t),
          y = stroke * sin(t);
        const u = t + PI + 0.94 * sin(2 * a),
          relative = 1.88 * s * cos(2 * a);
        bar(
          x,
          y,
          x + 82 * cos(u),
          y + 82 * sin(u),
          6,
          0,
          relative * y,
          -relative * x,
          s + relative,
        );
      }
    }
  }
  return true;
}

export const isCapsule = (k: string) =>
  k === "bumper_capsule" || k === "flip_capsule" || k === "rotor_duel";
export const direction = (a: number) => (Math.cos(a * 2.2) >= 0 ? 1 : -1);
function curtain(a: number, s: number) {
  return { angle: 0.48 * sin(a), omega: 0.48 * s * cos(a) };
}
export function stream(m: Machine, b: Marble, x: number, y: number) {
  const { a, c } = m;
  const old = curtain(a - dt * c.speed, c.speed).angle;
  const { angle } = curtain(a, c.speed);
  const along = b.x * cos(angle) + b.y * sin(angle);
  const across = b.y * cos(angle) - b.x * sin(angle);
  if (Math.abs(along) > c.gap / 2 || Math.abs(across) > 145) return;
  b.vx += 1700 * dt * sin(angle);
  b.vy -= 1700 * dt * cos(angle);
  const from = y * cos(old) - x * sin(old);
  const entering =
    Math.abs(x * cos(old) + y * sin(old)) > c.gap / 2 || Math.abs(from) > 145;
  if (entering || from < 0 !== across < 0)
    m.chamber?.split(b, sin(angle), -cos(angle));
}
export function drawCarousel(m: Machine, g: Pen, p: string[]) {
  const { kind: k, a, c } = m;
  if (!visibleCarousel(m)) return;
  if (k === "rotor_duel") {
    for (const b of m.bars) {
      const col = b.index ? "#ff693b" : "#54e4ff";
      line(g, b.x, b.y, b.u, b.v, col, 7);
      disk(g, 0, (b.y + b.v) / 2, 18, col);
      disk(g, 0, (b.y + b.v) / 2, 10, "#101824");
    }
  }
  if (k === "cam_follower") {
    disk(g, 0, 0, 32, "#141f32");
    ring(g, 0, 0, 32, p[0], 4);
    disk(g, -168, -110, 16, p[1]);
    ring(g, 0, 176, 14, p[1], 4);
  }
  if (k === "split_vanes" && !m.chamber?.released) {
    disk(g, 0, 0, 38, "#0c1728");
    ring(g, 0, 0, 33, p[0], 3);
    disk(g, 0, 0, 8, "white");
  }
  if (k === "eight_swarm" && !m.chamber?.released) {
    g.beginPath();
    for (let j = 0; j <= 120; j++) {
      const q = (T * j) / 120;
      g.lineTo(c.stroke * sin(q), 0.64 * c.stroke * sin(2 * q));
    }
    g.strokeStyle = "#e4efff44";
    g.lineWidth = 2;
    g.stroke();
    for (const b of m.bars)
      if (b.r === 26) {
        disk(g, b.x, b.y, 25, "#112034");
        ring(g, b.x, b.y, 25, p[b.index], 5);
        disk(g, b.x, b.y, 12, p[b.index]);
      }
  }
  if (
    k === "field_rotor" &&
    c.field_mode === "Halo" &&
    coloredPins(c.rotor_pins)
  ) {
    if (!m.chamber?.released) {
      disk(g, 0, 0, hubRadius(m), "#071825");
      if (c.rotor_pins === "Checkpoint pins") checkpoints(m, undefined, g);
      if (c.rotor_pins === "Orbit bumpers") ring(g, 0, 0, 230, "#ffd89944", 2);
      if (c.rotor_pins === "Bowl pins")
        for (const r of [100, 172, 248, 285]) ring(g, 0, 0, r, "#f2a54d55", 2);
      if (c.growing_hub && ["Tier pins", "Corner pins"].includes(c.rotor_pins))
        ring(g, 0, 0, hubRadius(m), "#ffae43", 4);
    }
    if (
      !m.chamber?.released &&
      ["Giant core", "Implosion core"].includes(c.rotor_pins)
    ) {
      const r = hubRadius(m),
        f = (r - 26) / 108;
      const shine = g.createRadialGradient(-r * 0.35, -r * 0.35, 0, 0, 0, r);
      shine.addColorStop(0, "#fffbed");
      shine.addColorStop(
        0.34,
        c.rotor_pins === "Implosion core"
          ? "hsl(187 83% " + (47 + 44 * f) + "%)"
          : "hsl(" + (208 - 161 * f) + " 95% 67%)",
      );
      shine.addColorStop(1, "hsl(" + (218 - 174 * f) + " 90% 25%)");
      g.fillStyle = shine;
      g.beginPath();
      g.arc(0, 0, r, 0, T);
      g.fill();
      ring(g, 0, 0, r, "#fff4c5", 2 + 3 * f);
    }
    if (!m.chamber?.released && c.rotor_pins === "Lattice pins")
      drawLattice(m, g);
    if (c.rotor_pins === "Pollination pins" && !m.chamber?.released)
      line(g, 0, -300, 0, 300, "#ba8fe055", 2);
    if (c.rotor_pins === "Heat cycle pins" && !m.chamber?.released)
      ring(g, 0, 0, 280, "#f4526c", 4);
    if (c.rotor_pins === "Molten pins" && !m.chamber?.released)
      ring(g, 0, 0, 280, "#ff8224", 4);
    if (c.rotor_pins === "Thermal pins" && !m.chamber?.released) {
      for (const side of [0, 1]) {
        g.beginPath();
        g.arc(0, 0, 280, side * PI, (side + 1) * PI);
        g.strokeStyle = side ? "#38cfff" : "#ff8834";
        g.lineWidth = 4;
        g.stroke();
      }
    }
  } else if (
    k === "field_rotor" &&
    c.field_mode !== "Dipole" &&
    c.field_mode !== "Toroid"
  ) {
    const nodes = fieldNodes(m),
      binary = c.field_mode === "Binary";
    if (binary)
      line(g, nodes[0].x, nodes[0].y, nodes[1].x, nodes[1].y, "#fff4d999", 4);
    else {
      ring(g, 0, 0, hypot(nodes[0].x, nodes[0].y), "#ca9fff55", 2);
      const hub = hubRadius(m);
      disk(g, 0, 0, hub, "#071825");
      if (c.field_mode === "Oval") {
        for (const r of [36, 76, 116, 156]) {
          g.beginPath();
          g.ellipse(0, 0, r * 0.68, r, 0.4 * a, 0, T);
          g.strokeStyle = r === 36 ? "#ffdc76" : "#52cfff66";
          g.lineWidth = r === 36 ? 4 : 2;
          g.stroke();
        }
      } else if (c.field_mode === "Orbiting poles") {
        const poles = orbitingPoles(m);
        for (const [i, b] of poles.entries()) {
          const other = poles[(i + 1) % 4];
          line(g, b.x, b.y, other.x, other.y, "#80caff44", 2);
        }
        for (const b of poles) {
          const color = b.sign > 0 ? "#47dfff" : "#ff3975";
          disk(g, b.x, b.y, 21, "#121832");
          ring(g, b.x, b.y, 21, color, 3);
          disk(g, b.x, b.y, 7, color);
        }
      } else if (c.field_mode === "Twin currents") {
        for (const side of [-1, 1]) {
          const x = side * 95,
            color = side < 0 ? "#51caff" : "#ff71d1";
          disk(g, x, 0, 30, "#0f1835");
          ring(g, x, 0, 30, color, 3);
          disk(g, x, 0, 6, color);
          g.beginPath();
          for (let j = 0; j <= 100; j++) {
            const q = side * (2 * a + j * 0.14);
            g.lineTo(x + (15 + 0.72 * j) * cos(q), (15 + 0.72 * j) * sin(q));
          }
          g.strokeStyle = color;
          g.lineWidth = 1.5;
          g.stroke();
        }
      } else if (c.field_mode === "Turning saddle") {
        g.save();
        g.rotate(0.38 * a);
        for (const side of [-1, 1]) {
          for (const offset of [62, 108, 158]) {
            g.beginPath();
            for (let y = -148; y <= 148; y += 4)
              g.lineTo(side * Math.hypot(offset, y), y);
            g.strokeStyle = "#5ecfff66";
            g.lineWidth = 2;
            g.stroke();
          }
        }
        g.restore();
        for (const r of [16, 28, 38]) ring(g, 0, 0, r, "#59cdff", 2);
      } else if (c.field_mode === "Spiral") {
        for (const side of [-1, 1]) {
          g.beginPath();
          for (let r = hub; r <= 292; r += 3) {
            const q = spiralAngle(a, r);
            g.lineTo(side * r * cos(q), side * r * sin(q));
          }
          g.lineWidth = 10;
          g.strokeStyle = "#b687ff66";
          g.stroke();
        }
        ring(g, 0, 0, hub, "#cb97ff", 4);
        disk(g, 0, 0, 7, "white");
      } else if (c.field_mode === "Shockwave") {
        disk(g, 0, 0, hub, "#931334");
        ring(g, 0, 0, hub, "#ffae56", 3);
        disk(g, 0, 0, 7, "white");
        for (let i = 0; i < 3; i++) {
          const q = (a * 0.4 + i / 3) % 1;
          ring(
            g,
            0,
            0,
            hub + q * 214,
            "rgba(255,72,97," + 0.5 * (1 - q) + ")",
            3,
          );
        }
      } else if (c.field_mode === "Compass") {
        const q = compassAngle(m);
        for (let i = 0; i < 4; i++)
          disk(g, hub * cos((i * PI) / 2), hub * sin((i * PI) / 2), 3, "white");
        ring(g, 0, 0, hub, "#ffd252", 3);
        line(g, 0, 0, 37 * cos(q), 37 * sin(q), "#ffd252", 4);
        disk(g, 37 * cos(q), 37 * sin(q), 6, "white");
      } else if (c.field_mode === "Whirlpool") {
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          for (let j = 0; j < 40; j++) {
            const angle = (i * PI) / 2 + j * 0.055 - m.a;
            g.lineTo((j + 4) * cos(angle), (j + 4) * sin(angle));
          }
          g.strokeStyle = "#80ffcf";
          g.lineWidth = 2;
          g.stroke();
        }
      } else if (c.field_mode === "Pulse" || c.field_mode === "Halo") {
        const warm = c.field_mode === "Pulse";
        const r = warm ? 104 : 92;
        disk(g, 0, 0, r, warm ? "#ce66ff24" : "#18cdff18");
        ring(g, 0, 0, r, warm ? "#c475ff" : "#60dfff", 2);
        ring(
          g,
          0,
          0,
          hub + (r - hub) * (0.5 + 0.5 * sin(2 * a)),
          warm ? "#ff738788" : "#60dfff88",
          2,
        );
        disk(g, 0, 0, hub, warm ? "#913540" : "#0f273d");
        disk(g, 0, 0, 6, "white");
      } else
        for (let r = hub; r > 0; r -= 12)
          ring(
            g,
            0,
            0,
            r,
            c.field_mode === "Coriolis" ? "#43d4ff" : "#ffcd52",
            2,
          );
    }
    nodes.forEach(({ x, y }, i) => {
      const r = binary ? 25 : 17,
        col =
          c.field_mode === "Whirlpool"
            ? "#28ef98"
            : orbitalField(c.field_mode) || (binary && !i)
              ? "#ffbf42"
              : i % 2
                ? "#c079ff"
                : "#5bdfff";
      disk(g, x, y, r, "#10162b");
      ring(g, x, y, r, col, 3);
      disk(g, x, y, 7 + 3 * sin(2 * a + i * PI), col);
    });
  } else if (k === "field_rotor" && !m.chamber?.released) {
    const torus = c.field_mode === "Toroid";
    if (torus) ring(g, 0, 0, 172, "#62d6ff", 2);
    for (let i = 0; i < (torus ? 4 : 2); i++) {
      const angle = torus ? PI * 0.25 + i * PI * 0.5 : PI * 0.5 + i * PI;
      const x = (torus ? 172 : 155) * cos(angle),
        y = (torus ? 172 : 155) * sin(angle);
      const tint = torus || i ? "#35bfff" : "#fb3a60";
      disk(g, x, y, 21, "#06172d");
      ring(g, x, y, 21, tint, 3);
      disk(g, x, y, torus ? 8 : 9 + 3 * sin(2 * a + i * PI), "white");
    }
    disk(g, 0, 0, torus ? 46 : 26, "#132033");
    ring(g, 0, 0, torus ? 46 : 26, "#8098ac");
    disk(g, 0, 0, 12, "white");
  }
  if (k === "tier_rotor" && !m.chamber?.released) {
    ring(g, 0, 0, 44, "#ffbe43", 4);
    ring(g, 0, 0, 23, "#ffbe43", 2);
  }
  if (k === "tripod" && !m.chamber?.released) {
    ring(g, 0, 0, min(c.stroke, 159), "#ffffff30", 2);
    for (const b of m.bars)
      if (b.r === 21) {
        disk(g, b.x, b.y, 22, "#081320");
        ring(g, b.x, b.y, 22, p[0], 3);
        disk(g, b.x, b.y, 5, "white");
      }
  }
  if (k === "square_orbit") {
    for (let i = 0; i < 4; i++) {
      const t = a + (i * PI) / 2,
        orbit = min(c.stroke, 155),
        x = orbit * cos(t),
        y = orbit * sin(t);
      disk(g, x, y, 20, "#05070c");
      ring(g, x, y, 20, "#ffffff", 2);
      ring(g, x, y, 28, p[i % 2], 2);
    }
  }
  if (k === "twin_satellites") {
    for (const sign of [-1, 1])
      line(
        g,
        0,
        0,
        sign * c.stroke * cos(a),
        sign * c.stroke * sin(a),
        "#a7cce877",
        7,
      );
    ring(g, 0, 0, 43, p[2], 4);
  }
  if (k === "air_curtain") {
    const { angle } = curtain(a, c.speed);
    g.save();
    g.rotate(angle);
    line(g, 0, -143, 0, 143, "#58e5ff39", c.gap);
    line(g, -c.gap / 2, 0, c.gap / 2, 0, p[0], 4);
    for (let j = 0; j < 12; j++) {
      const y = 138 - ((a * 128 + j * 23) % 276);
      const x = sin(7 * j) * c.gap * 0.28;
      line(g, x, y, x, y - 15, "#adf4ff94", 3);
    }
    g.restore();
  }
  if (k === "flip_capsule") {
    for (const sign of [-1, 1]) {
      const angle = (sign * PI) / 2,
        h = (c.gap * T) / 720;
      ring(
        g,
        0,
        sign * 82,
        258,
        sign > 0 ? "#ff966b" : "#52efff",
        11,
        angle - h,
        angle + h,
      );
      for (let j = -3; j <= 3; j++) {
        const x = sign * 287,
          dy = direction(a) * 10,
          y = 54 * j,
          col = dy > 0 ? "#ff966b" : "#52efff";
        line(g, x - 10, y, x, y + dy, col, 4);
        line(g, x + 10, y, x, y + dy, col, 4);
      }
    }
  }
  if (k === "bumper_capsule") {
    for (const b of m.bars) {
      const age = m.w.tick - (m.hits.get(b.index) ?? -100);
      if (age < 48)
        ring(g, b.x, b.y, 33 + age * 0.54, p[b.index % p.length], 3);
      disk(g, b.x, b.y, 26, "#151729");
      text(g, b.x, b.y, "2×", "white", 22);
    }
  }
  if (k === "crown_rotors") {
    disk(g, 0, 0, 88, "#d5982c");
    disk(g, 0, 0, 34, "#171828");
    ring(g, 0, 0, 34, "#ffe69e");
    disk(g, 0, 0, 9, "white");
    for (let j = 0; j < c.arms; j++)
      ring(
        g,
        c.stroke * cos((T * j) / c.arms),
        c.stroke * sin((T * j) / c.arms),
        16,
        p[j % p.length],
      );
  }
  if (k === "wave_rollers") {
    for (const b of m.bars)
      if (b.index > 0) {
        disk(g, b.x, b.y, 28, "#e3ac38");
        disk(g, b.x, b.y, 8, "#181821");
      }
  }
  if (k === "blade_bloom") {
    disk(g, 0, 0, 17, p[0]);
    disk(g, 0, 0, 9, "#101320");
  }
  if (k === "spring_jaws") {
    const r = c.stroke - 36 * loadAt(a);
    g.save();
    g.rotate(a);
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, side * 20);
      for (let j = 1; j <= 10; j++)
        g.lineTo(j % 2 ? 9 : -9, side * (20 + ((r - 20) * j) / 10));
      g.strokeStyle = p[1];
      g.lineWidth = 4;
      g.stroke();
    }
    g.restore();
  }
  if (k === "spring_jaws" || k === "snail_sluice") {
    disk(g, 0, 0, 24, "#12182b");
    ring(g, 0, 0, 24, p[1], 3);
    text(g, 0, 0, "2×");
  }
}
export const capsuleGap = (x: number, y: number) =>
  258 - hypot(x, capsuleOffset(y));

function coloredPins(layout: string) {
  return [
    "Thermal pins",
    "Shell pins",
    "Pair pins",
    "Light pins",
    "Droplet pins",
    "Takeover pins",
    "Vented pins",
    "Bowl pins",
    "Orbit bumpers",
    "Team pins",
    "Flash pins",
    "Pulse sectors",
    "Corner pins",
    "Broken halo",
    "Pulse ring",
    "Flared ramps",
    "Pulse wells",
    "Swing gates",
    "Crossed rails",
    "Paired ramps",
    "Spiral rails",
    "Checkpoint pins",
    "Charge pins",
    "Molten pins",
    "Giant core",
    "Implosion core",
    "Pollination pins",
    "Heat cycle pins",
    "Lattice pins",
    "Tier pins",
    "Cluster pins",
    "Ink pins",
    "Growth pins",
    "Density pins",
    "Evolution pins",
  ].includes(layout);
}
