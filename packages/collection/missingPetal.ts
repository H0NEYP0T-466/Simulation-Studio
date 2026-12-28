import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  T,
  sin,
  cos,
  min,
  max,
  hue,
  disk,
} from "./system";

export class MissingPetal extends System {
  hideBodies = true;
  readonly petals = max(3, this.c.count);
  readonly swing = 2.65 + 0.22 * this.variant;
  angle = 0;
  matches = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    // Start with the gold petal retreating towards its first reversal.
    // Each half-period sweeps across the missing slot at twelve o'clock.
    const phase = PI * (this.progress * this.c.rounds + 0.36);
    const offset = this.swing * sin(phase);
    const aligned = Math.abs(offset) < min(0.28, PI / this.petals);
    this.angle = aligned ? 0 : -offset;
    const b = this.balls[0];
    b.x = 156 * sin(this.angle);
    b.y = -156 * cos(this.angle);
    b.vx = b.vy = 0;
    if (aligned && this.label !== "PERFECT") {
      this.matches++;
      if (this.finite && this.matches === this.c.rounds)
        this.w.finish("PERFECT");
      else this.cue(b, 14);
    }
    this.label = aligned ? "PERFECT" : "PAUSE";
  }
  paint(g: Pen) {
    const width = min(3.25 * this.c.radius, 165 * sin(PI / this.petals));
    const petal = (a: number, color: string) => {
      g.beginPath();
      g.ellipse(156 * sin(a), -156 * cos(a), width, 123, a, 0, T);
      g.fillStyle = color;
      g.fill();
    };
    petal(0, "#345c80");
    for (let i = 1; i < this.petals; i++)
      petal(
        (T * i) / this.petals,
        hue(30 + (205 * (i - 1)) / (this.petals - 2), 58),
      );
    petal(this.angle, this.label === "PERFECT" ? "#40dfa3" : "#ffbe39");
    disk(g, 0, 0, 65, "#fff6cf");
  }
}
