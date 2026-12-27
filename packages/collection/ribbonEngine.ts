import type { World } from "../core";
import { System, type Pen, T, sin, cos, disk, line, hue } from "./system";

export class RibbonEngine extends System {
  hideBodies = true;
  label = "FIND THE CROSSING";
  private last = -1;
  step() {
    const q = Math.min(1, this.progress / 0.94);
    const phase = T * q * this.c.rounds * (0.8 + 0.15 * this.c.speed);
    for (const b of this.balls) {
      const a = (T * b.id) / this.balls.length + this.c.seed * 0.027;
      b.x = 258 * this.c.spread * sin(a);
      b.y = 262 * sin(2 * a + phase);
      b.vx = 0;
      b.vy = 262 * 2 * cos(2 * a + phase);
    }
    const beat = Math.floor(q * this.c.rounds * 8);
    if (beat !== this.last) {
      this.last = beat;
      if (this.w.tick) this.cue(this.balls[beat % this.balls.length]);
    }
    if (q >= 1) this.w.finish("RIBBON COMPLETE");
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  paint(g: Pen) {
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i],
        next = this.balls[(i + 1) % this.balls.length];
      line(
        g,
        b.x,
        b.y,
        next.x,
        next.y,
        hue((i * 360) / this.balls.length, 38),
        3,
      );
    }
    for (const b of this.balls) {
      const color = hue(170 + (b.id * 360) / this.balls.length, 55),
        r = this.c.radius;
      disk(g, b.x, b.y, r, color);
      disk(g, b.x - r * 0.24, b.y - r * 0.35, r * 0.28, "#eafaff");
    }
  }
}
