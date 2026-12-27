import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  T,
  cos,
  sin,
  hue,
  line,
  ring,
  min,
  max,
} from "./system";

export class Spokes extends System {
  hideBodies = true;
  label = "ONE MARBLE PER SPOKE";
  private rate = (T * this.c.rounds) / this.c.duration;
  private radius = min(
    this.c.radius,
    135 * sin(PI / max(2, this.balls.length)),
  );
  private lastCue = -1;
  private axes = this.balls.map((b) => {
    const angle = (PI * b.id) / this.balls.length;
    b.tint = 344 + (238 * b.id) / this.balls.length;
    return { angle, x: cos(angle), y: sin(angle) };
  });

  constructor(w: World) {
    super(w);
    this.step();
  }

  step() {
    // Project a rotating point onto each diameter. The projections share a circle with the hub and point at opposite ends.
    const phase = this.rate * this.t + this.variant * 0.18;
    for (const b of this.balls) {
      const { angle, x, y } = this.axes[b.id];
      const distance = 285 * cos(phase - angle);
      const velocity = -285 * this.rate * sin(phase - angle);
      const crossed = (b.x * x + b.y * y) * distance <= 0;
      b.x = x * distance;
      b.y = y * distance;
      b.vx = x * velocity;
      b.vy = y * velocity;
      if (this.w.tick && crossed && this.t - this.lastCue >= 0.075) {
        this.lastCue = this.t;
        this.cue(b, 5 + (b.id % 19));
      }
    }
    if (this.w.closing) this.w.finish("STRAIGHT LINES ONLY");
  }

  paint(g: Pen) {
    for (const { x, y } of this.axes)
      line(g, -302 * x, -302 * y, 302 * x, 302 * y, "#2c3c60", 2);
    ring(g, 0, 0, 302, "#668bbe", 3);
    const r = this.radius;
    for (const b of this.balls) {
      if (this.c.trails)
        line(
          g,
          b.x,
          b.y,
          b.x - b.vx * 0.05,
          b.y - b.vy * 0.05,
          hue(b.tint!, 30),
          r,
        );
      const shine = g.createRadialGradient(
        b.x - r * 0.35,
        b.y - r * 0.45,
        0,
        b.x,
        b.y,
        r,
      );
      shine.addColorStop(0, "white");
      shine.addColorStop(0.34, hue(b.tint!, 57));
      shine.addColorStop(1, hue(b.tint!, 25));
      g.fillStyle = shine;
      g.beginPath();
      g.arc(b.x, b.y, r, 0, T);
      g.fill();
    }
  }
}
