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
  readonly base: number;
  private departed = false;
  private readonly tails: number[] = [];

  constructor(w: World) {
    super(w);
    this.rails = this.c.fold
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
            ((this.c.fold ? b.id : floor(b.id / 2)) / (this.rails - 1) - 0.5);
    }
    this.step();
  }

  step() {
    const phase = this.progress / 0.87;
    const elapsed = this.finite ? min(1, phase) : phase;
    let aligned = true;
    for (const b of this.balls) {
      // The fold has one bead per rail. Opposite rows share a frequency.
      const rail = this.c.fold
        ? floor(abs(b.id - (this.rails - 1) / 2))
        : floor(b.id / 2);
      const turns = elapsed * (this.base + rail);
      const offset = 250 * this.c.spread * sin(PI * turns);
      if (this.c.fold) {
        const past = max(0, elapsed - 0.005);
        this.tails[b.id] =
          elapsed === 1
            ? offset
            : 250 * this.c.spread * sin(PI * past * (this.base + rail));
      }
      b.x = !this.c.fold && b.id % 2 ? -offset : offset;
      if (abs(b.x) > 0.001) aligned = false;
      if (
        floor(turns) > b.lane &&
        (this.c.fold ? b.id < this.rails / 2 : b.id % 2 === 0)
      )
        this.cue(b);
      b.lane = floor(turns);
    }
    if (!aligned) this.departed = true;
    this.label =
      aligned && this.departed ? "ALIGNED" : "WAIT FOR THE ALIGNMENT";
    if (this.finite && aligned && this.departed)
      this.w.finish(this.rails + " RAILS ALIGNED");
  }

  paint(g: Pen) {
    const radius = min(this.c.radius, 218 / max(1, this.rails - 1));
    for (let i = 0; i < this.rails; i++) {
      const y = this.balls[this.c.fold ? i : 2 * i].y;
      const tone = this.c.fold
        ? 215 + (235 * i) / max(1, this.rails - 1)
        : 174 + (222 * i) / max(1, this.rails - 1);
      const color = hue(tone);
      line(g, -268, y, 268, y, "#34445d", 2);
      disk(g, -268, y, 3.5, color);
      disk(g, 268, y, 3.5, color);
      if (this.c.fold) {
        const { x } = this.balls[i];
        line(g, this.tails[i], y, x, y, hue(tone, 26), radius * 1.1);
        disk(g, x, y, radius, hue(tone, 39));
        disk(g, x, y - radius * 0.17, radius * 0.83, color);
        disk(g, x - radius * 0.3, y - radius * 0.48, radius * 0.25, "#eaffff");
      }
    }
    if (this.c.fold) return;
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
