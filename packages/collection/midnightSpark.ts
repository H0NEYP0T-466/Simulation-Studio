import type { World } from "../core";
import { System, type Pen, T, sin, cos, disk, line } from "./system";

const gold = "#ffc342",
  cream = "#fff4dc";
const colors = [gold, "#ff4867", "#69defd", "#c5ff61"];
const radius = 265;

export class MidnightSpark extends System {
  hideBodies = true;
  lit = 0;
  remaining = this.c.rounds;
  midnight = this.c.duration * 0.9;
  stars = Array.from({ length: 70 }, () => ({
    x: this.w.rng() * 750 - 375,
    y: this.w.rng() * 950 - 475,
    size: 1 + this.w.rng() * 3,
  }));
  confetti = Array.from({ length: 164 }, (_, i) => {
    const a = T * this.w.rng(),
      v = 150 + this.w.rng() * 400;
    return {
      vx: cos(a) * v,
      vy: sin(a) * v - 90,
      spin: this.w.rng() * 10 - 5,
      color: colors[i % colors.length],
    };
  });
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      const a = (T * b.id) / this.c.count;
      b.x = radius * sin(a);
      b.y = -radius * cos(a);
      b.vx = b.vy = 0;
    }
    this.step();
  }
  get lap() {
    return this.t / this.midnight;
  }
  get spark() {
    return { x: radius * sin(T * this.lap), y: -radius * cos(T * this.lap) };
  }
  step() {
    const progress = Math.min(1, this.lap);
    this.lit = Math.floor(progress * this.c.count);
    const next = this.c.rounds - Math.floor(progress * this.c.rounds);
    if (next !== this.remaining) {
      this.remaining = next;
      this.cue(this.balls[this.lit % this.c.count], next ? 5 : 12, true);
    }
    this.label = this.remaining ? String(this.remaining) : "00:00";
    if (!this.remaining) this.w.finish("MIDNIGHT");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -640, 0, 640);
    sky.addColorStop(0, "#111329");
    sky.addColorStop(1, "#1d3050");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const star of this.stars) {
      const { x, y, size } = star;
      const d = size * (0.8 + 0.2 * cos(this.t * 2 + x));
      disk(g, x, y, d * 0.6, cream);
      if (size > 3.2) {
        line(g, x - d, y, x + d, y, cream, 1.6);
        line(g, x, y - d, x, y + d, cream, 1.6);
      }
    }
    const width = Math.min(8, 820 / this.c.count);
    for (const b of this.balls) {
      line(
        g,
        b.x * 0.95,
        b.y * 0.95,
        b.x * 1.05,
        b.y * 1.05,
        b.id < this.lit ? gold : "#2a3d5b",
        width,
      );
    }
    const { x, y } = this.spark,
      r = this.c.radius;
    const glow = g.createRadialGradient(x, y, 0, x, y, r * 4);
    glow.addColorStop(0, cream);
    glow.addColorStop(0.27, "#ffc66f");
    glow.addColorStop(0.58, "#bb5018c9");
    glow.addColorStop(1, "#36140000");
    g.fillStyle = glow;
    g.fillRect(x - 4 * r, y - 4 * r, 8 * r, 8 * r);
    disk(g, x, y, r, cream);
    g.fillStyle = cream;
    g.font = "900 208px sans-serif";
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.fillText(this.label, 0, 8, this.remaining ? 280 : 425);
    if (this.remaining) return;
    const f = (this.t - this.midnight) / (this.c.duration - this.midnight);
    for (const piece of this.confetti) {
      const x = piece.vx * f,
        y = piece.vy * f + 125 * f * f,
        a = f * piece.spin;
      line(g, x, y, x + 12 * cos(a), y + 12 * sin(a), piece.color, 5);
    }
  }
}
