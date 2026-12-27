import type { World } from "../core";
import { System, type Pen, T, min, max, cos, sin, disk, ring } from "./system";

// A finite accretion disk variant. Seeded dust paths spiral inward and
// are consumed permanently, rather than recycled or exploded as in Event Horizon.
export class HungryAccretion extends System {
  hideBodies = true;
  private dust = this.balls.map(() => ({
    radius: 105 + this.w.rng() * 244,
    phase: this.w.rng() * T,
    lifetime: 0.38 + this.w.rng() * 0.48,
    tint: this.w.rng(),
  }));
  constructor(w: World) {
    super(w);
    this.step();
  }
  get horizon() {
    return 45 + (32 * this.w.score) / this.c.count;
  }
  step() {
    const { c, w } = this;
    for (const b of this.balls) {
      if (b.hidden) continue;
      const d = this.dust[b.id];
      const life = min(0.93, d.lifetime * (1.05 - c.pull / 500));
      const q = min(1, this.progress / life);
      const r = d.radius * (1 - q * q) + this.horizon * q * q;
      const a = d.phase + this.t * c.speed * (0.85 + 2.2 * q * q);
      b.x = r * cos(a);
      b.y = r * sin(a);
      b.vx = -sin(a) * r * c.speed;
      b.vy = cos(a) * r * c.speed;
      if (q >= 1) {
        b.hidden = true;
        this.cue(b, (b.id % 5) * 2 + 2, true);
      }
    }
    this.label = w.score + " / " + c.count + " ABSORBED";
    if (w.score === c.count) w.finish("DISK CLEARED");
  }
  paint(g: Pen) {
    const { c } = this,
      r = this.horizon;
    for (const b of this.balls) {
      if (b.hidden) continue;
      const radius = Math.hypot(b.x, b.y),
        a = Math.atan2(b.y, b.x),
        d = this.dust[b.id];
      const color =
        d.tint < 0.45 ? "#e5b47e" : d.tint < 0.8 ? "#c987dd" : "#fff3d4";
      ring(
        g,
        0,
        0,
        radius,
        color,
        max(0.8, c.radius * 0.32),
        a - (c.trails ? 0.15 + 0.12 * d.tint : 0.04),
        a,
      );
    }
    g.save();
    g.rotate(-0.47);
    const gradient = g.createLinearGradient(-r * 2.5, 0, r * 2.5, 0);
    gradient.addColorStop(0, "#b66dff");
    gradient.addColorStop(0.5, "#ffb16d");
    gradient.addColorStop(1, "#d685ff");
    const arc = (start: number, end: number) => {
      g.beginPath();
      g.ellipse(0, 0, r * 2.6, r * 0.65, 0, start, end);
      g.strokeStyle = gradient;
      g.lineWidth = 7;
      g.stroke();
    };
    arc(Math.PI, T);
    g.restore();
    disk(g, 0, 0, r, "#030407");
    ring(g, 0, 0, r, "#e9ae64", 2);
    g.save();
    g.rotate(-0.47);
    arc(0, Math.PI);
    g.restore();
  }
}
