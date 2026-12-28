import type { World } from "../core";
import {
  System,
  PI,
  abs,
  disk,
  floor,
  hue,
  line,
  max,
  min,
  sin,
  type Pen,
} from "./system";

export class Strands extends System {
  hideBodies = true;
  readonly rails: number;
  get single() {
    return (
      this.c.fold || this.c.single_rail || this.c.slow_pearl || this.c.odd_even
    );
  }
  readonly base: number;
  private departed = false;
  private readonly tails: number[] = [];

  constructor(w: World) {
    super(w);
    this.rails = this.single
      ? this.balls.length
      : Math.ceil(this.balls.length / 2);
    // Consecutive integer half-turn counts bring every pair back through
    // the center together, even when the playback speed changes.
    this.base = max(1, Math.round(this.c.speed * 4 + this.variant * 2));
    for (const b of this.balls) {
      b.vx = b.vy = b.lane = 0;
      b.y =
        this.rails === 1
          ? 0
          : 540 *
            ((this.single ? b.id : floor(b.id / 2)) / (this.rails - 1) - 0.5);
    }
    this.step();
  }

  step() {
    const phase = this.progress / (this.c.slow_pearl ? 0.94 : 0.87);
    const elapsed = this.finite ? min(1, phase) : phase;
    let aligned = true;
    for (const b of this.balls) {
      // The fold has one bead per rail. Opposite rows share a frequency.
      const rail =
        this.c.single_rail || this.c.slow_pearl || this.c.odd_even
          ? b.id
          : this.c.fold
            ? floor(abs(b.id - (this.rails - 1) / 2))
            : floor(b.id / 2);
      const turns = elapsed * (this.base + rail);
      const sign = this.c.odd_even && b.id % 2 ? -1 : 1;
      const offset = sign * 250 * this.c.spread * sin(PI * turns);
      if (this.single) {
        const past = max(0, elapsed - 0.005);
        this.tails[b.id] =
          elapsed === 1
            ? offset
            : sign * 250 * this.c.spread * sin(PI * past * (this.base + rail));
      }
      b.x = !this.single && b.id % 2 ? -offset : offset;
      if (abs(b.x) > 0.001) aligned = false;
      if (
        floor(turns) > b.lane &&
        (this.c.odd_even ||
          this.c.slow_pearl ||
          (this.c.fold ? b.id < this.rails / 2 : b.id % 2 === 0))
      )
        this.cue(b);
      b.lane = floor(turns);
    }
    if (!aligned) this.departed = true;
    this.label =
      aligned && this.departed ? "ALIGNED" : "WAIT FOR THE ALIGNMENT";
    if (this.c.slow_pearl && !aligned) this.label = "FOLLOW THE GOLD";
    if (this.finite && aligned && this.departed)
      this.w.finish(this.rails + " RAILS ALIGNED");
  }

  paint(g: Pen) {
    if (this.c.single_rail && this.label === "ALIGNED")
      line(g, 0, -300, 0, 300, "#ffffee", 3);
    const radius = min(this.c.radius, 218 / max(1, this.rails - 1));
    for (let i = 0; i < this.rails; i++) {
      const y = this.balls[this.single ? i : 2 * i].y;
      const tone = this.c.odd_even
        ? i % 2
          ? 348
          : 186
        : this.c.slow_pearl
          ? i === 0
            ? 45
            : 110 + (232 * i) / max(1, this.rails - 1)
          : this.c.fold
            ? 215 + (235 * i) / max(1, this.rails - 1)
            : 174 + (222 * i) / max(1, this.rails - 1);
      const color = hue(tone);
      line(g, -268, y, 268, y, "#34445d", 2);
      if (!this.c.slow_pearl) {
        disk(g, -268, y, 3.5, color);
        disk(g, 268, y, 3.5, color);
      }
      if (this.single) {
        const { x } = this.balls[i];
        if (!this.c.slow_pearl)
          line(g, this.tails[i], y, x, y, hue(tone, 26), radius * 1.1);
        else if (this.c.trails) {
          // Sample each rail's past phase so fast beads leave longer tapered trails.
          const q = this.progress / 0.94;
          for (let j = 12; j > 0; j--) {
            const past = q - j * 0.00065;
            if (this.finite && past >= 1) continue;
            const tail = 250 * this.c.spread * sin(PI * past * (this.base + i));
            g.globalAlpha = (13 - j) / 20;
            disk(g, tail, y, radius * (1 - j / 15), color);
          }
          g.globalAlpha = 1;
        }
        disk(g, x, y, radius, hue(tone, 39));
        disk(g, x, y - radius * 0.17, radius * 0.83, color);
        disk(g, x - radius * 0.3, y - radius * 0.48, radius * 0.25, "#eaffff");
      }
    }
    if (this.single) return;
    // Draw cyan last so the two strands read as one when aligned.
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const { x, y } = this.balls[i];
      const pink = i % 2 === 1;
      const r = pink ? radius * 0.9 : radius;
      disk(g, x, y, r, pink ? "#a3397d" : "#04789c");
      disk(g, x, y - r * 0.17, r * 0.83, pink ? "#ff85bf" : "#32dffc");
      disk(g, x - r * 0.3, y - r * 0.48, r * 0.25, "#eaffff");
    }
  }
}
