import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  sin,
  cos,
  disk,
  hue,
  line,
  min,
  max,
} from "./system";

export class RailWave extends System {
  hideBodies = true;
  label = "WAIT FOR THE ALIGNMENT";
  lastCue = -1;
  hits = this.balls.map(() => -1);
  spacing = 600 / max(1, this.balls.length - 1);
  radius = min(this.c.radius, 0.42 * this.spacing);
  lockTime = this.c.duration * (this.finite ? 0.88 : 1);
  // Consecutive integer half-period counts first coincide at the end.
  rates = this.balls.map(
    (b) =>
      (PI * (this.c.rounds + b.id + Math.round(Math.abs(this.variant) * 3))) /
      this.lockTime,
  );
  amplitude = this.c.seed % 2 ? 205 : -205;

  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.y = (b.id - (this.balls.length - 1) / 2) * this.spacing;
      b.vy = 0;
      b.tint = 260 + (235 * b.id) / max(1, this.balls.length - 1);
    }
    this.step();
  }

  step() {
    const locked = this.t >= this.lockTime;
    for (const b of this.balls) {
      const rate = this.rates[b.id];
      const x = locked ? 0 : this.amplitude * sin(rate * this.t);
      const crossed = b.x * x <= 0 && b.x !== 0;
      b.x = x;
      b.vx = locked ? 0 : this.amplitude * rate * cos(rate * this.t);
      if (!this.w.tick || !crossed) continue;
      this.hits[b.id] = this.t;
      if (
        !locked &&
        this.t - this.lastCue >= 0.075 &&
        this.lockTime - this.t > 0.075
      ) {
        this.lastCue = this.t;
        this.cue(b, 5 + (b.id % 19));
      }
    }
    if (locked) this.w.finish(this.balls.length + " ALIGNED");
  }

  paint(g: Pen) {
    const h = min(37, this.spacing * 0.9);
    const r = this.radius;
    for (const b of this.balls) {
      const color = hue(b.tint!, 55);
      line(g, -228, b.y, 228, b.y, "#333858", 3);
      for (const side of [-228, 228]) disk(g, side, b.y, 3.5, color);
      g.fillStyle = this.t - this.hits[b.id] < 0.1 ? color : "#2b405e";
      g.beginPath();
      g.roundRect(-15, b.y - h / 2, 30, h, min(4, h / 3));
      g.fill();
      if (this.c.trails && this.t < this.lockTime) {
        const tail =
          this.amplitude * sin(this.rates[b.id] * max(0, this.t - 0.055));
        g.globalAlpha = 0.35;
        line(g, tail, b.y, b.x, b.y, color, r);
        g.globalAlpha = 1;
      }
      const shine = g.createRadialGradient(
        b.x - r * 0.4,
        b.y - r * 0.54,
        0,
        b.x,
        b.y,
        r,
      );
      shine.addColorStop(0, "white");
      shine.addColorStop(0.25, color);
      shine.addColorStop(0.85, hue(b.tint!, 30));
      shine.addColorStop(1, color);
      g.fillStyle = shine;
      g.beginPath();
      g.arc(b.x, b.y, r, 0, PI * 2);
      g.fill();
    }
  }
}
