import type { World } from "../core";
import {
  System,
  type Marble,
  type Pen,
  T,
  dt,
  cos,
  sin,
  min,
  max,
  abs,
  hypot,
  disk,
  ring,
  line,
  text,
} from "./system";

const wall = 282;
type Peg = [number, number, number];
type Slot = [number, number];

// Each pair of gates traverses separate halves. Normalize widths to the
// available floor span so adjacent drains never cross.
export class SquareEscape extends System {
  pegs: Peg[] = [];
  slots: Slot[] = [];
  active = 0;
  clock = 0;
  fullAt?: number;
  resetAt?: number;
  falling: { x: number; y: number; color: number }[] = [];
  constructor(w: World) {
    super(w);
    const { drain_layout: layout, starters, count } = this.c;
    switch (layout) {
      case "Staggered": {
        // Two rows spread all the way to the side walls. Deeper arrays
        // alternate between four and three pins, leaving side channels.
        const rows = this.c.gate_count;
        const wide = rows === 2;
        const pitch = wide ? 141 : 98;
        const dy = wide ? 112 : min(86, 432 / max(1, rows - 1));
        const radius = min(
          this.c.peg_radius,
          0.42 * min(pitch, hypot(dy, pitch / 2)),
        );
        for (let j = 0; j < rows; j++) {
          const n = 4 + (j % 2) * (wide ? 1 : -1);
          for (let i = 0; i < n; i++)
            this.pegs.push([
              (i - (n - 1) / 2) * pitch,
              (j - (rows - 1) / 2) * dy,
              radius,
            ]);
        }
        break;
      }
      case "Spiral": {
        for (let j = 0; j < 17; j++) {
          const angle = (this.c.arena_turn * T) / 360 + 0.57 * j;
          const distance = 42 + 10.3 * j;
          this.pegs.push([
            distance * cos(angle),
            distance * sin(angle),
            min(18, this.c.peg_radius),
          ]);
        }
        break;
      }
      case "Side pockets": {
        const radius = this.c.peg_radius;
        for (const side of [-1, 1])
          for (const y of [-165, 135]) this.pegs.push([wall * side, y, radius]);
        this.pegs.push([0, -15, radius * 0.66]);
        break;
      }
      case "Funnel":
        for (const side of [-1, 1])
          for (let j = 0; j < 5; j++)
            this.pegs.push([side * (246 - 36 * j), -66 + 41 * j, 25]);
        break;
      case "Snake":
        for (let j = 0; j < 9; j++)
          this.pegs.push([132 * sin((j * T) / 8), -176 + 44 * j, 19]);
        break;
      case "Pin ring": {
        const { arms, arena_turn, pin_distance, peg_radius } = this.c;
        const distance = max(40, pin_distance);
        const size = min(peg_radius, distance * sin(T / (2 * arms)) - 1);
        for (let j = 0; j < arms; j++) {
          const a = T * (j / arms + arena_turn / 360);
          const x = distance * cos(a),
            y = distance * sin(a);
          this.pegs.push([x, y, min(size, wall - max(abs(x), abs(y)) - 3)]);
        }
        break;
      }
      case "Twin drains":
        this.pegs.push([0, 0, 83]);
        break;
      case "Peg storm":
        for (let r = 0; r < 3; r++)
          for (let i = 0; i < 4 - (r % 2); i++)
            this.pegs.push([
              (i - 1.5 + (r % 2) / 2) * 120,
              (r - 1) * 110 - 20,
              19,
            ]);
        break;
      case "Triple trap":
        this.pegs.push([-112, -10, 52], [112, -10, 52]);
        break;
      case "Pinwheel":
      case "Orbit": {
        const orbit = layout === "Orbit";
        const n = orbit ? 6 : 5;
        if (orbit) this.pegs.push([0, 0, 44]);
        for (let i = 0; i < n; i++) {
          const a = (i * T) / n,
            r = orbit ? 165 : 132;
          this.pegs.push([cos(a) * r, sin(a) * r, orbit ? 26 : 33]);
        }
        break;
      }
      case "Hourglass":
        this.pegs.push([-wall, 0, 155], [wall, 0, 155]);
        break;
      case "Diagonal":
        this.pegs.push([-168, -110, 102], [168, 80, 102]);
        break;
      case "Zigzag":
        for (let i = 0; i < 5; i++)
          this.pegs.push([(i - 2) * 94, (i % 2) * 74, 32]);
        break;
      case "Split lanes":
        for (let i = 0; i < 8; i++) this.pegs.push([0, -198 + i * 47, 23.5]);
        break;
    }
    this.slots = Array.from(
      {
        length:
          this.c.drain_count ||
          (layout === "Triple trap"
            ? 3
            : ["Twin drains", "Hourglass", "Diagonal", "Split lanes"].includes(
                  layout,
                )
              ? 2
              : 1),
      },
      () => [0, 0],
    );
    this.updateSlots();
    for (const b of this.balls) b.hidden = true;
    while (this.active < min(starters, count))
      this.drop(this.balls[this.active++]);
    this.label = this.active + " INSIDE";
  }
  updateSlots() {
    const span = (wall * 2) / this.slots.length;
    const width = min(
      span * 0.86,
      max(
        2 * this.c.radius + 14,
        ([0, 195, 135, 94, 72][this.slots.length] * this.c.gap) / 64,
      ),
    );
    for (let i = 0; i < this.slots.length; i++) {
      const x =
        -wall +
        span * (i + 0.5) +
        0.5 *
          (span - width) *
          sin(this.clock * 1.65 + i * Math.PI + this.variant * T);
      this.slots[i][0] = x - width / 2;
      this.slots[i][1] = x + width / 2;
    }
  }
  drop(b: Marble) {
    const rand = this.w.rng;
    b.hidden = false;
    b.trail = [];
    b.x = (rand() - 0.5) * 510;
    b.y = -wall + this.c.radius;
    b.vx = (rand() - 0.5) * 1100;
    b.vy = 465 + rand() * 310;
  }
  advanceBall(b: Marble, h: number) {
    const r = this.c.radius,
      limit = wall - r;
    b.vy += h * 780;
    const speed = hypot(b.vx, b.vy);
    const scale = min(1, 1300 / max(speed, 1));
    b.vx *= scale;
    b.vy *= scale;
    b.x += h * b.vx;
    b.y += h * b.vy;
    for (const [x, y, size] of this.pegs) {
      const dx = b.x - x,
        dy = b.y - y;
      if (dx * dx + dy * dy >= (size + r) ** 2) continue;
      const d = hypot(dx, dy) || 1,
        nx = dx / d,
        ny = dy / d;
      b.x = x + nx * (size + r);
      b.y = y + ny * (size + r);
      const normalSpeed =
        this.c.drain_layout === "Pinwheel" ? 0.35 * (-y * nx + x * ny) : 0;
      if (this.bounce(b, nx, ny, normalSpeed, 1)) this.cue(b);
    }
    if (abs(b.x) > limit) {
      b.x = Math.sign(b.x) * limit;
      b.vx = -Math.sign(b.x) * abs(b.vx);
    }
    if (b.y < -limit) {
      b.y = -limit;
      b.vy = abs(b.vy);
    }
    if (b.y < limit || b.vy <= 0) return;
    if (!this.slots.some(([l, u]) => b.x > l + r && b.x < u - r)) {
      b.y = limit;
      b.vy = -max(640, b.vy * 0.99);
      this.cue(b);
      return;
    }
    this.cue(b, b.id % 12, true);
    this.falling.push({ x: b.x, y: b.y, color: b.id });
    // Reuse the escapee's slot for one replacement. The net population
    // increase per crossing is the advertised drop count minus one.
    this.drop(b);
    for (let j = 1; j < this.c.escape_yield && this.active < this.c.count; j++)
      this.drop(this.balls[this.active++]);
    this.label = this.active + " INSIDE";
  }
  step() {
    const { c } = this;
    for (let i = this.falling.length - 1; i >= 0; i--) {
      this.falling[i].y += dt * 940;
      if (this.falling[i].y > 470) this.falling.splice(i, 1);
    }
    if (this.resetAt !== undefined) {
      // Hold the crowd briefly, then show a fresh drop without another score.
      if (this.t < c.duration - min(0.45, c.duration * 0.06)) {
        for (const b of this.balls) this.advanceBall(b, dt);
      } else if (this.resetAt >= 0) {
        for (const b of this.balls) {
          b.hidden = true;
          b.trail = [];
        }
        this.falling.length = 0;
        this.active = 0;
        while (this.active < min(c.starters, c.count))
          this.drop(this.balls[this.active++]);
        this.label = this.active + " INSIDE";
        this.resetAt = -1;
      }
      return;
    }
    if (this.fullAt !== undefined) {
      for (const b of this.balls) {
        if (b.hidden) continue;
        this.move(b, 840);
        if (hypot(b.x, b.y) > 540) b.hidden = true;
      }
      return;
    }
    // Adapt playback tempo to population, keeping late growth visible.
    // Every new body still requires an actual crossing.
    const fraction =
      Math.log(this.active / c.starters) /
      Math.log(max(2, c.count / c.starters));
    const rate = min(
      10,
      (((18 / c.duration) * c.speed) / 1.4) *
        max(0.35, min(4, 1.6 + 10 * (this.progress * 1.08 - fraction))),
    );
    const steps = Math.ceil(rate);
    const h = (dt * rate) / steps;
    for (let k = 0; k < steps; k++) {
      this.clock += h;
      if (c.drain_layout === "Pinwheel") {
        for (let i = 0; i < this.pegs.length; i++) {
          const angle = (T * i) / 5 + this.clock * 0.35;
          this.pegs[i][0] = 132 * cos(angle);
          this.pegs[i][1] = 132 * sin(angle);
        }
      }
      this.updateSlots();
      const n = this.active;
      for (let i = 0; i < n; i++) {
        this.advanceBall(this.balls[i], h);
        if (this.active === c.count && this.finite) {
          if (c.drain_reset) {
            this.resetAt = this.t;
            this.w.finish("RESET AT " + this.active);
            return;
          }
          this.fullAt = this.t;
          this.w.finish("FULL! " + this.active + " INSIDE");
          for (const b of this.balls) {
            b.vx = b.x * 1.7;
            b.vy = b.y * 1.7 - 160;
          }
          return;
        }
      }
    }
  }
  paint(g: Pen, p: string[]) {
    const accent = p[0],
      ink = "#e6f6ff";
    if (this.fullAt !== undefined) {
      text(g, 0, -32, "FULL!", accent, 74);
      text(g, 0, 35, this.active + " INSIDE", ink, 28);
      return;
    }
    g.save();
    g.beginPath();
    g.rect(-wall, -wall, 2 * wall, 2 * wall);
    g.clip();
    for (const [x, y, r] of this.pegs) {
      disk(g, x, y, r, "#080913");
      ring(g, x, y, r, accent, 3);
      ring(g, x, y, r * 0.78, accent + "44", 1);
      disk(g, x, y, 3, accent);
    }
    g.restore();
    line(g, -wall, wall, -wall, -wall, ink, 5);
    line(g, wall, wall, wall, -wall, ink, 5);
    line(g, -wall, -wall, wall, -wall, ink, 5);
    let last = -wall;
    for (const [l, u] of this.slots) {
      line(g, last, wall, l, wall, ink, 5);
      disk(g, l, wall, 7, accent);
      disk(g, u, wall, 7, accent);
      last = u;
    }
    line(g, last, wall, wall, wall, ink, 5);
    for (const b of this.falling)
      disk(g, b.x, b.y, this.c.radius, p[b.color % p.length]);
    const tall = g.canvas.height / g.canvas.width > 1.42;
    text(
      g,
      0,
      tall ? -370 : -315,
      "1 ESCAPES   /   " + this.c.escape_yield + " DROP IN",
      accent,
      tall ? 27 : 21,
    );
    text(g, 0, tall ? -313 : 317, String(this.active), ink, tall ? 33 : 24);
  }
}
