import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  T,
  cos,
  sin,
  min,
  floor,
  ring,
  line,
  disk,
  hue,
} from "./system";

export class RippleClock extends System {
  hideBodies = true;
  label = "FOLLOW THE CREST";
  private lastSpoke = 0;

  constructor(w: World) {
    super(w);
    this.step();
  }

  step() {
    const q = this.finite ? min(1, this.progress / 0.9) : this.progress % 1;
    // Fade both traveling waves to zero for a smooth seam at either end.
    const blend = q === 1 ? 0 : sin(PI * q) ** 2;
    const phase = T * q * this.c.speed;
    const n = this.balls.length;
    for (const b of this.balls) {
      const a = (T * b.id) / n;
      const calm = sin(a) + 0.1 * cos(2 * a);
      const wave =
        0.48 * cos(2 * a - phase) +
        0.32 * cos(6 * a - 3 * phase + this.variant) +
        0.2 * sin(11 * a + 2 * phase);
      const r = 200 + 100 * this.c.spread * (calm * (1 - blend) + wave * blend);
      b.x = r * cos(a);
      b.y = r * sin(a);
      b.vx = b.vy = 0;
    }
    // Track one of the two main crests as it crosses successive spokes.
    const spoke = floor((phase * n) / (2 * T));
    if (spoke > this.lastSpoke && blend > 0.05) this.cue(this.balls[spoke % n]);
    this.lastSpoke = spoke;
    if (q === 1) this.w.finish("RIPPLE COMPLETE");
  }

  paint(g: Pen) {
    ring(g, 0, 0, 300, "#82baff42", 1.5);
    const n = this.balls.length;
    for (const b of this.balls) {
      const a = (T * b.id) / n;
      const next = this.balls[(b.id + 1) % n];
      line(g, 42 * cos(a), 42 * sin(a), b.x, b.y, "#629ee570", 1.6);
      line(g, b.x, b.y, next.x, next.y, "#73baff", 2);
    }
    for (const b of this.balls)
      disk(g, b.x, b.y, this.c.radius, hue(213 + (240 * b.id) / n));
  }
}
