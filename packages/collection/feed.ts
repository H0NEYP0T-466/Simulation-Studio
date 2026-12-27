import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  type Pen,
  dt,
  PI,
  T,
  sin,
  cos,
  min,
  max,
  line,
  ring,
  disk,
} from "./system";

// One angular spring per pivot. Store angular velocity across geometry rebuilds.
export class FeedPivot {
  angle = 0;
  omega = 0;
  constructor(
    readonly x: number,
    readonly y: number,
    readonly half: number,
    readonly vertical: boolean,
  ) {}
  strike(px: number, py: number, nx: number, ny: number) {
    const lever = ((px - this.x) * ny - (py - this.y) * nx) / this.half;
    this.omega = max(
      -8,
      min(8, this.omega - lever * (this.vertical ? 4.3 : 1.3)),
    );
  }
  update(bar: Segment, index: number) {
    const limit = this.vertical ? 1.5 : 0.58;
    this.omega -=
      dt * (this.angle * (this.vertical ? 6 : 9) + this.omega * 2.4);
    this.angle += dt * this.omega;
    if (Math.abs(this.angle) > limit) {
      this.angle = Math.sign(this.angle) * limit;
      this.omega *= -0.26;
    }
    const a = this.angle + (this.vertical ? PI / 2 : 0),
      dx = this.half * cos(a),
      dy = this.half * sin(a);
    bar(
      this.x - dx,
      this.y - dy,
      this.x + dx,
      this.y + dy,
      5,
      10 + index,
      this.y * this.omega,
      -this.x * this.omega,
      this.omega,
    );
  }
}
function hingedBoard(m: Machine, bar: Segment, vertical: boolean) {
  if (!m.feedPivots.length) {
    if (vertical) {
      for (const [y, gap] of [
        [-161, 71],
        [-55, 84],
        [42, 64],
      ]) {
        for (const i of [-1.5, -0.5, 0.5, 1.5])
          m.feedPivots.push(new FeedPivot(i * gap, y, 21, true));
      }
    } else {
      for (const [x, y, h] of [
        [0, -175, 90],
        [-107, -67, 70],
        [107, -67, 70],
        [-91, 45, 68],
        [91, 45, 68],
      ])
        m.feedPivots.push(new FeedPivot(x, y, h, false));
    }
  }
  for (const side of [-1, 1]) {
    for (const [x, y] of vertical
      ? [
          [51, -224],
          [71, -92],
          [168, 15],
          [55, 203],
        ]
      : [
          [61, -235],
          [159, -16],
          [55, 203],
        ]) {
      bar(side * x, y, side * x, y, 8, 0);
    }
  }
  for (const y of vertical ? [7, 114] : [-103, 7, 114]) bar(0, y, 0, y, 9, 0);
  m.feedPivots.forEach((pivot, i) => pivot.update(bar, i));
}

function rockingRamps(m: Machine, bar: Segment) {
  for (const side of [-1, 1]) {
    for (const [x, y] of [
      [55, -224],
      [132, -99],
      [58, -86],
      [165, 42],
      [67, 47],
    ])
      bar(side * x, y, side * x, y, 8, 0);
    bar(side * 188, 79, side * 102, 118, 5, 4);
  }
  for (const y of [-52, 87]) bar(0, y, 0, y, 9, 0);
  bar(0, -24, 0, 59, 5, 4);
  // The ramp velocity at contact is omega cross (contact - pivot).
  for (const [x, y, half, phase, ratio] of [
    [0, -157, 82, 0, 0.73],
    [-107, -21, 60, Math.PI, 0.96],
    [107, -21, 60, 0, 0.96],
  ]) {
    const t = ratio * m.a + phase + m.variant * 0.5;
    const angle = 0.36 * sin(t),
      omega = 0.36 * ratio * m.c.speed * cos(t);
    const dx = half * cos(angle),
      dy = half * sin(angle);
    bar(x - dx, y - dy, x + dx, y + dy, 5, 1, y * omega, -x * omega, omega);
  }
}

export function feed(m: Machine, bar: Segment) {
  const { kind: k, c, a } = m;
  const { speed: s, stroke: h, arms: n } = c;
  const broken = m.chamber?.burstAt != null;
  const sides = [-1, 1];
  switch (k) {
    case "feed_mill":
    case "hopper_gears": {
      if (broken) break;
      if (k === "feed_mill" && c.feeder_layout !== "Single") {
        const rocking = c.feeder_layout !== "Twin plinko";
        const hinged =
          c.feeder_layout === "Seesaws" || c.feeder_layout === "Domino pivots";
        if (hinged) hingedBoard(m, bar, c.feeder_layout === "Domino pivots");
        else if (rocking) rockingRamps(m, bar);
        else {
          for (let row = 0; row < 4; row++) {
            const count = [7, 5, 3, 2][row];
            for (let j = 0; j < count; j++) {
              const x = (j - (count - 1) / 2) * 48,
                y = -219 + 47 * row;
              bar(x, y, x, y, 7, 0);
            }
          }
          bar(0, 156, 0, 156, 22, 3);
        }
        for (const side of sides) {
          if (!rocking) {
            bar(191 * side, -163, 28 * side, -10, 5, 1);
            bar(28 * side, -10, 28 * side, 74, 5, 1);
          }
          const cx = (rocking ? 127 : 151) * side,
            cy = hinged ? 159 : rocking ? 164 : 111,
            spin = -side * s;
          bar(cx, cy, cx, cy, 17, 3);
          for (let j = 0; j < n; j++) {
            const angle = -side * a + (T * j) / n;
            const reach = min(101, h);
            // Surface velocity about each shaft, expressed relative to the world origin.
            const vx = cy * spin,
              vy = -cx * spin;
            const elbowX = cx + reach * 0.55 * cos(angle),
              elbowY = cy + reach * 0.55 * sin(angle);
            bar(cx, cy, elbowX, elbowY, 5, 2, vx, vy, spin);
            bar(
              elbowX,
              elbowY,
              cx + reach * cos(angle - side * c.bend),
              cy + reach * sin(angle - side * c.bend),
              5,
              2,
              vx,
              vy,
              spin,
            );
          }
        }
        break;
      }
      const gears = k === "hopper_gears";
      for (const side of sides) {
        bar(96 * side, -271, 50 * side, -116, 7, 1);
        if (gears) bar(69 * side, 18, 163 * side, 95, 7, 1);
        else bar(41 * side, -68, 148 * side, -106, 7, 1);
      }
      const count = gears ? min(n, 6) : n;
      for (let j = 0; j < count; j++) {
        const t = a + (T * j) / count,
          x = cos(t),
          y = sin(t);
        if (!gears) {
          const l = t + c.bend;
          bar(0, 23, h * 0.55 * x, 23 + h * 0.55 * y, 6, j, 23 * s, 0, s);
          bar(
            h * 0.55 * x,
            23 + h * 0.55 * y,
            h * cos(l),
            23 + h * sin(l),
            8,
            j,
            23 * s,
            0,
            s,
          );
        } else {
          const u = 124 * x,
            v = 124 * y;
          bar(0, 0, u, v, 12, j, 0, 0, s);
          bar(u, v, u, v, 37, j, -s * v, s * u);
          for (let i = 0; i < 8; i++) {
            const angle = (i * T) / 8 - 2 * a;
            bar(
              u + 34 * cos(angle),
              v + 34 * sin(angle),
              u + 44 * cos(angle),
              v + 44 * sin(angle),
              7,
              j,
              -3 * s * v,
              3 * s * u,
              -2 * s,
            );
          }
        }
      }
      bar(0, gears ? 0 : 23, 0, gears ? 0 : 23, gears ? 53 : 18, 0);
      break;
    }
    case "deflector":
      if (!broken) {
        for (const f of sides) {
          bar(f * 165, -172, f * 94, -72, 8, 1);
          bar(f * 94, -72, f * 201, 126, 8, 1);
          bar(0, 48, f * 116, 135, 10, 2);
        }
        bar(
          -h * cos(a),
          -25 - h * sin(a),
          h * cos(a),
          -25 + h * sin(a),
          9,
          0,
          -25 * s,
          0,
          s,
        );
      }
      break;
    case "binary_bat":
      for (const f of sides) {
        const x = f * h * cos(a),
          y = f * h * sin(a);
        bar(0, 0, x, y, 8, 0, 0, 0, s);
        bar(x, y, x, y, 36, 1 + f, -s * y, s * x);
        for (const l of sides) bar(f * 138, l * 224, f * 222, l * 155, 7, 1);
      }
      break;
    case "orbit_well": {
      bar(0, 0, 0, 0, 31, 1);
      if (!broken)
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 8; i++) {
            const dt = (c.gap * PI) / 1440,
              t = j * PI + a + i * dt;
            bar(
              128 * cos(t),
              128 * sin(t),
              128 * cos(t + dt),
              128 * sin(t + dt),
              11,
              j + 1,
              0,
              0,
              s,
            );
          }
      break;
    }
    case "bellows": {
      const w = 234 - min(h, 177) * 0.5 * (1 - cos(2 * a));
      m.bin = { width: w, height: 300 };
      if (!broken)
        for (const f of sides)
          bar(
            f * (w + 7),
            -300,
            f * (w + 7),
            300,
            8,
            f + 1,
            -f * min(h, 177) * s * sin(2 * a),
          );
      break;
    }
    case "chute_stamp": {
      m.bin = { width: 223, height: 325 };
      const y = -237 + h * 0.61 * (1 - cos(2 * a));
      bar(-48, y, 48, y, 14, 1, 0, h * 1.22 * s * sin(2 * a));
      for (const f of sides) {
        bar(f * 167, -181, f * 81, -103, 8, 0);
        bar(f * 81, -103, f * 81, 3, 8, 0);
        bar(0, 25, f * 35, 82, 9, 2);
        bar(f * 172, 9, f * 172, 156, 7, 0);
      }
      break;
    }
    case "staged_jaws": {
      m.bin = { width: 162, height: 330 };
      const stages = min(n, 6);
      if (!broken)
        for (let j = 0; j < stages; j++) {
          const phase = 2 * a - (j * T) / stages,
            reach = min(130, h);
          const d = 145 - reach * 0.5 * (1 - cos(phase)),
            y = 420 * (j / (stages - 1) - 0.5);
          for (const f of sides) {
            bar(162 * f, y, d * f, y, 9, j, -f * reach * s * sin(phase));
            bar(
              d * f,
              y - 12,
              d * f,
              y + 12,
              13,
              j,
              -f * reach * s * sin(phase),
            );
          }
        }
      break;
    }
    case "spine_press": {
      m.bin = { width: 256, height: 301 };
      if (!broken) {
        bar(0, -135, 0, 186, 11, 1);
        for (const f of sides) {
          const d = 211 - min(172, h) * 0.5 * (1 - cos(2 * a));
          bar(
            d * f,
            -139,
            d * f,
            174,
            21,
            1 + f,
            -f * min(172, h) * s * sin(2 * a),
          );
        }
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
export function drawFeed(m: Machine, g: Pen, p: string[]) {
  const { kind: k, bars, bin } = m;
  if (k === "feed_mill" && m.c.feeder_layout === "Single" && bars.length)
    ring(g, 0, 23, m.c.stroke + 9, p[1] + "60", 2);
  if (k === "orbit_well") ring(g, 0, 0, 41, p[0], 2);
  if (!bin || m.rounded) return;
  const { width: w, height: h } = bin;
  const broken = m.chamber?.burstAt != null;
  const floorOpens = k === "staged_jaws" || k === "chute_stamp";
  if (!broken || floorOpens || k === "bellows") {
    const width = k === "bellows" ? 285 : w;
    for (const f of [-1, 1]) {
      line(g, f * width, -h, f * width, h, "#65768b", 8);
      if (!broken || f === -1 || !floorOpens)
        line(g, -width, f * h, width, f * h, "#65768b", 8);
      if (!broken && k === "bellows")
        for (let j = -225; j <= 225; j += 150) {
          line(g, f * width, j - 48, f * w, j + 48, p[1] + "aa", 4);
          line(g, f * width, j + 48, f * w, j - 48, p[1] + "aa", 4);
          disk(g, f * (width + w) * 0.5, j, 7, p[0]);
        }
    }
  }
  if (k === "chute_stamp") line(g, 0, -380, 0, bars[0].y, "#8ca7b9", 17);
  if (!broken) {
    const load = m.active / max(1, m.c.count);
    line(g, -w, -h - 13, w, -h - 13, "#374258", 5);
    line(g, -w, -h - 13, 2 * w * load - w, -h - 13, p[0], 5);
  }
}
