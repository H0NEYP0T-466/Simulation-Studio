import type { World } from "../core";
import { System, type Pen, PI, cos, disk, line, ring } from "./system";
export class CapsuleLanding extends System {
  hideBodies = true;
  private last = -1;
  readonly offset = 0.05 + 0.12 * this.w.rng();
  readonly lockTime = this.c.duration * 0.88;
  readonly pad = 222;
  readonly order = [-224, 224, -100, 0, 166, -190, 0, 180];
  target(i: number) {
    return this.order[(i + (this.c.seed % 3)) % this.order.length];
  }
  step() {
    const total = this.c.rounds + 3,
      q = Math.min(1, this.t / this.lockTime) * total + this.offset;
    const index = Math.floor(q),
      local = q - index;
    const b = this.balls[0];
    const start = this.target(index),
      end = index >= total - 1 ? 0 : this.target(index + 1);
    const u = Math.min(1, local / 0.86),
      hold = local >= 0.86;
    b.x = start + (end - start) * u;
    b.y = this.pad - this.c.radius * 1.8 - 340 * 4 * u * (1 - u);
    b.vx = b.vy = 0;
    const landed = hold && Math.abs(end) < 35;
    if (this.t >= this.lockTime) {
      b.x = 0;
      b.y = this.pad - this.c.radius * 1.8;
      this.label = "PERFECT";
      this.w.finish("PERFECT");
      return;
    }
    if (landed && this.last !== index) {
      this.last = index;
      this.cue(b, 14);
    }
    this.label = landed ? "PERFECT" : "PAUSE";
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  paint(g: Pen) {
    line(g, -282, this.pad, 282, this.pad, "#3a506d", 15);
    line(g, -73, this.pad, 73, this.pad, "#42e5ae", 17);
    const { x, y } = this.balls[0],
      r = this.c.radius * 1.8,
      lit = this.label === "PERFECT";
    const color = lit ? "#55e0b0" : "#ffd146";
    for (const side of [-1, 1])
      line(
        g,
        x + side * r * 0.3,
        y + r * 0.35,
        x + side * r * 1.1,
        y + r * 0.9,
        color,
        6,
      );
    disk(g, x, y, r, color);
    disk(g, x, y - r * 0.18, r * 0.6, lit ? "#a5f9dd" : "#439cdf");
    ring(g, x, y - r * 0.18, r * 0.6, "#eef5dc", 3);
    disk(g, x - r * 0.2, y - r * 0.39, r * 0.18, "white");
  }
}
