import type { World } from "../core";
import {
  System,
  type Pen,
  type Marble,
  T,
  dt,
  cos,
  sin,
  min,
  max,
  abs,
  hypot,
  line,
  disk,
  ring,
} from "./system";

// Half rows from the centre out, mirrored across a 19-column grid.
const crown = [
  "0",
  "09",
  "019",
  "0189",
  "018",
  "01278",
  "01278",
  "0123678",
  "012367",
  "01234567",
  "01234567",
  "01234567",
  "012345678",
  "012345678",
  "012345678",
];
const bloom = [
  "45",
  "2345",
  "2345",
  "12345",
  "01234",
  "01234",
  "012345",
  "012345678",
  "0123456789",
];
export const bloomColors = [
  "#ffb834",
  "#fb4ace",
  "#ff4937",
  "#ae50ff",
  "#fffcec",
];
type Tile = { x: number; y: number; tint: number; due: number; gone: boolean };
export class Fuse extends System {
  tiles: Tile[] = [];
  remaining = 0;
  get moon() {
    return this.c.fuse_shape === "Moon";
  }
  spark?: { start: number; x: number; y: number; target: Tile };
  get bloom() {
    return this.c.fuse_shape === "Bloom";
  }
  get crown() {
    return this.c.fuse_shape === "Crown";
  }
  get pitch() {
    return 505 / (this.moon ? 19 : this.c.tiles);
  }
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    this.tiles = [];
    this.spark = undefined;
    const n = this.moon ? 19 : this.c.tiles;
    // Pixel spans from top to bottom. The separate star needs a second ignition.
    const crescent = [
      [6, 2],
      [4, 3],
      [3, 3],
      [2, 4],
      [2, 4],
      [1, 5],
      [1, 5],
      [0, 5],
      [0, 5],
      [0, 5],
      [0, 6],
      [0, 6],
      [1, 7],
      [1, 8],
      [2, 9],
      [2, 11],
      [3, 13],
      [4, 11],
      [6, 8],
    ];
    const star = [1, 3, 5, 5, 3, 1];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = ((i + 0.5) / n) * 2 - 1,
          y = ((j + 0.5) / n) * 2 - 1,
          a = abs(x);
        if (this.moon) {
          const [left, size] = crescent[j];
          const gold = abs(i - 14) < (star[j - 3] ?? 0) / 2;
          if (gold || (i >= left && i < left + size))
            this.tiles.push({
              x: x * 252.5,
              y: y * 252.5,
              tint: gold ? 3 : Math.floor(j / 7),
              due: Infinity,
              gone: false,
            });
          continue;
        }
        if (this.bloom) {
          const column = Math.round(a * 9.5),
            row = Math.round(abs(y) * 9.5);
          if (!bloom[8 - row]?.includes(String(column))) continue;
          const tint =
            row <= 2 && column <= 2
              ? 0
              : x * y > 0
                ? 2
                : column + row < 6
                  ? 3
                  : 1;
          this.tiles.push({
            x: x * 252.5,
            y: y * 252.5,
            tint,
            due: Infinity,
            gone: false,
          });
          continue;
        }
        if (this.crown) {
          // Sample all cells under a coarser pixel, preserving thin tips.
          const extent = 9.5 / n;
          const row = Math.floor(((j + 0.5) * 19) / n) - 2;
          const col = Math.round(a * 9.5);
          if (
            crown.some(
              (pattern, k) =>
                Math.abs(k + 2.5 - ((j + 0.5) * 19) / n) <=
                  Math.max(0.5, extent) &&
                [...pattern].some(
                  (v) => Math.abs(+v - a * 9.5) <= Math.max(0.5, extent),
                ),
            )
          ) {
            this.tiles.push({
              x: x * 252.5,
              y: y * 252.5,
              tint: row === 13 && col % 5 === 0 ? 2 : row >= 12 ? 1 : 0,
              due: Infinity,
              gone: false,
            });
          }
          continue;
        }
        const fruit = hypot(a - 0.51, y - 0.48) < 0.47;
        const stem =
          y < 0.12 && y > -0.96 && abs(a - max(0, (y + 0.7) * 0.64)) < 1.18 / n;
        const leaf = hypot((x - 0.26) * 0.65, (y + 0.71 + 0.38 * x) * 2) < 0.21;
        if (!fruit && !stem && !leaf) continue;
        this.tiles.push({
          x: x * 252.5,
          y: y * 252.5,
          tint: fruit ? (hypot(a - 0.58, y - 0.34) < 0.13 ? 2 : 0) : 1,
          due: Infinity,
          gone: false,
        });
      }
    this.remaining = this.tiles.length;
    for (const b of this.balls) b.hidden = true;
    const b = this.balls[0];
    Object.assign(b, {
      hidden: false,
      tint: this.bloom ? 4 : 2,
      x: this.moon
        ? 0
        : this.bloom
          ? (this.variant > 0 ? 1 : -1) * 112
          : this.crown
            ? 0
            : (this.variant > 0 ? 1 : -1) * 141,
      y: 391,
      vx: 0,
      vy: -490,
      trail: [],
    });
  }
  step() {
    const b = this.balls[0],
      pace = (7.1 + this.c.speed * 2.25) / this.c.duration;
    if (this.remaining === this.tiles.length) {
      b.y += b.vy * dt * pace;
      for (const cell of this.tiles)
        if (
          hypot(cell.x - b.x, cell.y - b.y) <
          this.pitch * 0.76 + this.c.radius
        ) {
          cell.due = this.t;
          b.vy = 120;
          break;
        }
    }
    if (this.spark) {
      const { start, target } = this.spark;
      const q = min(1, ((this.t - start) * pace) / 2.25);
      this.spark.x = target.x * q + sin(Math.PI * q) * this.variant * 87;
      this.spark.y = -235 + (target.y + 235) * q - 52 * sin(Math.PI * q);
      if (q === 1) {
        target.due = this.t;
        this.spark = undefined;
      }
    }
    for (const cell of this.tiles) {
      if (cell.gone || cell.due > this.t) continue;
      cell.gone = true;
      const marble =
        this.balls[(this.tiles.length - this.remaining) % this.balls.length];
      this.remaining--;
      Object.assign(marble, {
        hidden: false,
        x: cell.x,
        y: cell.y,
        tint: cell.tint,
        trail: [],
        vx: (this.w.rng() - 0.5) * 330,
        vy: -145 * this.w.rng(),
      });
      this.cue(marble, cell.tint * 4, true);
      // Only neighbors of an ignited cell can light up. Reuse the oldest falling bead at capacity.
      for (const next of this.tiles) {
        // At coarse resolutions the two fruits can share a pixel edge.
        // Keep the fuse on its own branch until it reaches the stem.
        if (
          next.gone ||
          (!this.moon &&
            !this.crown &&
            !this.bloom &&
            next.x * cell.x < 0 &&
            next.y > -100)
        )
          continue;
        const d = hypot(next.x - cell.x, next.y - cell.y) / this.pitch;
        if (d <= 1.5)
          next.due = min(
            next.due,
            this.t +
              (d *
                (0.72 + 0.58 * this.w.rng()) *
                (this.moon
                  ? 4.65
                  : this.bloom
                    ? 8.9
                    : this.crown
                      ? 8.65
                      : 4.25)) /
                ((this.moon ? 19 : this.c.tiles) * pace),
          );
      }
    }
    if (this.moon && this.remaining === 18 && !this.spark) {
      const target = this.tiles.find((c) => !c.gone && c.tint === 3);
      if (target && target.due === Infinity)
        this.spark = { start: this.t, x: 0, y: -235, target };
    }
    this.label = this.remaining + " TILES LEFT";
    if (!this.remaining && !this.w.result) {
      if (!this.finite) {
        this.reset();
        return;
      }
      this.w.finish("CHAIN COMPLETE", true, b);
    }
    if (this.remaining < this.tiles.length)
      for (const o of this.balls)
        if (!o.hidden) {
          this.move(o, 680);
          if (o.y > 430) {
            o.y = 430;
            o.vy = -abs(o.vy) * 0.33;
            o.vx *= 0.94;
          }
          if (abs(o.x) > 323) {
            o.x = Math.sign(o.x) * 323;
            o.vx *= -0.7;
          }
        }
  }
  paint(g: Pen) {
    if (this.spark) {
      const { x, y } = this.spark;
      disk(g, x, y, 8, "white");
      ring(g, x, y, 14, "#ffda7c", 2);
    }
    const r = this.pitch * 0.43;
    for (const cell of this.tiles) {
      if (cell.gone) continue;
      const lit = cell.due < Infinity;
      g.fillStyle = lit
        ? "white"
        : this.moon
          ? ["#56faff", "#3492ff", "#7445ff", "#ffbc33"][cell.tint]
          : this.bloom
            ? bloomColors[cell.tint]
            : this.crown
              ? ["#ffce49", "#ff872e", "#ff2956"][cell.tint]
              : ["#f42856", "#b3ec42", "#fff3bf"][cell.tint];
      g.beginPath();
      g.roundRect(cell.x - r, cell.y - r, r * 2, r * 2, 3);
      g.fill();
      line(
        g,
        cell.x - r * 0.65,
        cell.y - r * 0.65,
        cell.x + r * 0.65,
        cell.y - r * 0.65,
        "#ffffff7d",
        2,
      );
    }
  }
}

export class Ferris extends System {
  active = 0;
  dumps = 0;
  get angle() {
    return this.a + this.variant;
  }
  cup(i: number) {
    const a = this.angle + (T * i) / this.c.arms;
    return {
      x: 239 * cos(a),
      y: 239 * sin(a),
      tilt: -max(0, 1 - abs(cos(a)) * 3) * 2.3 * +(sin(a) < 0),
    };
  }
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    this.active = min(13, this.c.count);
    for (const b of this.balls)
      Object.assign(b, {
        hidden: b.id >= this.active,
        x: 560 * (this.w.rng() - 0.5),
        y: 250 - this.w.rng() * 62,
        vx: 80,
        vy: 0,
        lane: 0,
        trail: [],
      });
    this.dumps = 0;
  }
  spill(b: Marble) {
    b.lane = 0;
    b.vx = -260 + this.w.rng() * 70;
    b.vy = -175;
    this.dumps++;
    this.cue(b, 12, true);
    for (let j = 0; j < 3 && this.active < this.c.count; j++) {
      const child = this.balls[this.active++];
      Object.assign(child, {
        x: b.x,
        y: b.y,
        vx: 470 * (this.w.rng() - 0.5),
        vy: -125 * this.w.rng(),
        hidden: false,
      });
    }
  }
  step() {
    if (this.w.result) {
      for (const b of this.balls) {
        this.move(b, 900);
        this.box(b, 325, 409);
      }
      return;
    }
    const cups = Array.from({ length: this.c.arms }, (_, i) => this.cup(i));
    const load = cups.map(() => 0);
    for (const b of this.balls) if (b.lane) load[b.lane - 1]++;
    for (const b of this.balls) {
      if (b.hidden) continue;
      if (b.lane) {
        const cup = cups[b.lane - 1];
        b.x = cup.x + (b.level! - 1) * this.c.radius * 1.45;
        b.y = cup.y + 6;
        if (cup.tilt < -1.28) this.spill(b);
        continue;
      }
      this.move(b, this.c.gravity);
      const floor = 269 - this.c.radius;
      if (b.y >= floor) {
        b.y = floor;
        b.vy = -abs(b.vy) * 0.31;
        b.vx += (-b.x * 1.62 - b.vx) * 0.045;
      }
      if (abs(b.x) > 310) {
        b.x = Math.sign(b.x) * 310;
        b.vx *= -0.67;
      }
      for (const [j, cup] of cups.entries())
        if (
          cup.y > 214 &&
          abs(cup.x - b.x) < 31 &&
          abs(cup.y - b.y) < 33 &&
          load[j] < 3
        ) {
          b.lane = j + 1;
          b.level = load[j]++;
          b.trail = [];
          this.cue(b, 4);
          break;
        }
    }
    this.label =
      this.dumps + " SPILLS   •   " + this.active + " / " + this.c.count;
    if (this.active === this.c.count && this.dumps) {
      if (!this.finite) {
        this.reset();
        return;
      }
      this.w.finish("WHEEL OVERLOAD");
      this.w.emit("burst", this.balls[0]);
      for (const b of this.balls) this.launch(b, 550);
    }
  }
  paint(g: Pen, p: string[]) {
    if (this.w.result) return;
    line(g, -319, 270, 319, 270, p[0], 6);
    ring(g, 0, 0, 239, "#88adc4", 5);
    for (let i = 0; i < this.c.arms; i++) {
      const { x, y, tilt } = this.cup(i);
      line(g, 0, 0, x, y, "#7294ab77", 3);
      g.save();
      g.translate(x, y);
      g.rotate(tilt);
      g.fillStyle = "#192c47";
      g.fillRect(-31, -23, 62, 46);
      line(g, -31, 23, 31, 23, p[1], 5);
      for (const side of [-31, 31]) line(g, side, -23, side, 23, p[1], 5);
      g.restore();
    }
    disk(g, 0, 0, 24, "#223949");
    ring(g, 0, 0, 24, p[0], 4);
    disk(g, 0, 0, 7, "white");
  }
}

// The outlet is fixed to the drum. The crank lifts the door periodically.
// A marble remains inside until its center crosses the open arc.
export class CamDoor extends System {
  active = 0;
  exits = 0;
  readonly axis = 1.11;
  readonly wall = 260;
  get half() {
    return (this.c.gap * T) / 720;
  }
  get camCycle() {
    return Math.floor((this.a * 2 + this.variant) / T);
  }
  get open() {
    return (
      this.camCycle !== this.latch && cos(this.a * 2 + this.variant) < -0.08
    );
  }
  latch = -2;
  overflow = 0;
  get limit() {
    return Math.max(1, Math.ceil((this.c.count - 14) / 18));
  }
  releasedThisCycle = 0;
  lastCycle = -2;
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    this.exits = 0;
    this.overflow = 0;
    this.lastCycle = -2;
    this.latch = -2;
    this.active = 0;
    for (const b of this.balls) b.hidden = true;
    this.load(14);
  }
  load(n: number) {
    for (let i = 0; i < n && this.active < this.c.count; i++) {
      const b = this.balls[this.active++];
      Object.assign(b, {
        hidden: false,
        x: this.w.rng() * 151 - 75,
        y: -109 + this.w.rng() * 82,
        vx: this.w.rng() * 225 - 95,
        vy: 320 + 175 * this.w.rng(),
        lane: 0,
        trail: [],
      });
    }
  }
  outlet(b: Marble) {
    if (b.lane) return;
    const d = hypot(b.x, b.y);
    if (d < this.wall - this.c.radius) return;
    const through =
      this.open &&
      cos(Math.atan2(b.y, b.x) - this.axis) >
        cos(this.half - this.c.radius / this.wall);
    if (through) {
      if (d >= this.wall) {
        b.lane = 1;
        this.exits++;
        this.cue(b, 7, true);
        if (this.active + 3 > this.c.count) this.overflow = this.active + 3;
        this.load(3);
        if (this.lastCycle !== this.camCycle) {
          this.releasedThisCycle = 0;
          this.lastCycle = this.camCycle;
        }
        if (++this.releasedThisCycle >= this.limit) this.latch = this.camCycle;
      }
    } else {
      b.x *= (this.wall - this.c.radius) / d;
      b.y *= (this.wall - this.c.radius) / d;
      if (
        this.bounce(
          b,
          -b.x / (this.wall - this.c.radius),
          -b.y / (this.wall - this.c.radius),
          0,
          0.69,
        )
      )
        this.cue(b);
    }
  }
  step() {
    for (let i = 0; i < this.active; i++) {
      const b = this.balls[i];
      this.move(b, this.c.gravity);
      // Tray and drum are separate collision groups until the wall breaks.
      for (let j = 0; j < i; j++) {
        const o = this.balls[j];
        if (!this.w.result && b.lane !== o.lane) continue;
        const dx = b.x - o.x,
          dy = b.y - o.y,
          r = this.c.radius;
        if (abs(dx) > 2 * r || abs(dy) > 2 * r) continue;
        const d = hypot(dx, dy) || 0.001;
        if (d >= 2 * r) continue;
        const x = dx / d,
          y = dy / d,
          over = r - 0.5 * d,
          impulse = max(0, (o.vx - b.vx) * x + (o.vy - b.vy) * y) * 0.88;
        b.x += x * over;
        b.y += y * over;
        o.x -= x * over;
        o.y -= y * over;
        b.vx += x * impulse;
        b.vy += y * impulse;
        o.vx -= x * impulse;
        o.vy -= y * impulse;
      }
      if (!this.w.result) this.outlet(b);
      else this.box(b, 320, 416);
      if (b.lane) {
        if (b.y > 416 - this.c.radius) {
          b.y = 416 - this.c.radius;
          b.vy = -abs(b.vy) * 0.25;
          b.vx *= 0.91;
        }
        if (abs(b.x) > 320 - this.c.radius) {
          b.x = Math.sign(b.x) * (320 - this.c.radius);
          b.vx *= -0.75;
        }
      }
      if (!this.w.result && this.overflow) {
        if (!this.finite) {
          this.reset();
          return;
        }
        this.w.finish(
          "OVERFLOW " + this.overflow + "  •  " + this.exits * 300 + " PTS",
          true,
          b,
        );
        this.w.emit("burst", b);
        for (const marble of this.balls)
          if (!marble.hidden) this.launch(marble, 530 + this.w.rng() * 355);
        break;
      }
    }
    this.label =
      (this.open ? "OPEN" : "SHUT") +
      "   " +
      this.active +
      " / " +
      this.c.count +
      "   •   " +
      this.exits * 300 +
      " PTS";
  }
  paint(g: Pen, p: string[]) {
    for (const f of [-1, 1]) line(g, f * 320, 131, f * 320, 416, "#90a4bb", 5);
    line(g, -320, 416, 320, 416, "#90a4bb", 5);
    if (this.w.result) {
      const radius = (this.t - this.w.result.at) * 545;
      if (radius < 530) ring(g, 0, 0, radius, p[0], 4);
      return;
    }
    const start = this.axis - this.half,
      end = this.axis + this.half;
    ring(g, 0, 0, this.wall, "#42546b", 15, end, T + start);
    ring(g, 0, 0, this.wall + 6, "#bed9ee", 3, end, T + start);
    const col = this.open ? "#60fcea" : "#ff6574";
    if (!this.open) ring(g, 0, 0, this.wall, col, 10, start, end);
    for (const a of [start, end])
      disk(g, this.wall * cos(a), this.wall * sin(a), 9, col);
    const crank = this.a * 2 + this.variant;
    ring(g, 0, 0, 27, "#1c3147", 12);
    line(g, 0, 0, 27 * cos(crank), 27 * sin(crank), col, 8);
    disk(g, 0, 0, 7, "white");
  }
}
