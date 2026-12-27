import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  dt,
  min,
  max,
  sin,
  cos,
  disk,
  line,
} from "./system";

export class KiteRescue extends System {
  hideBodies = true;
  tension = 0;
  releasedAt: number | null = null;
  private phase = this.w.rng() * PI;
  private leaves = this.balls
    .slice(1)
    .map(() => ({
      dx: 40 + this.w.rng() * 115,
      dy: 20 + this.w.rng() * 80,
      spin: 2 + this.w.rng() * 6,
    }));
  get wind() {
    return (this.c.pull / 75) * (0.78 + 0.22 * sin(this.a * 2 + this.phase));
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const b = this.balls[0],
      q = this.progress;
    if (this.releasedAt === null) {
      this.tension += (dt * this.wind) / this.c.duration;
      b.x = -50 + sin(this.a * 7 + this.phase) * 8 * this.wind;
      b.y = -135 + cos(this.a * 5) * 6 * this.wind;
      this.label = "SNAGGED";
      if (this.tension >= 0.3) {
        this.releasedAt = this.t;
        this.cue(b, 7, true);
      }
    } else {
      const f = min(1, (this.t - this.releasedAt) / (this.c.duration * 0.48));
      b.x = -50 + 280 * f + sin(this.a * 2) * 17;
      b.y = -135 - 255 * f + cos(this.a * 4) * 18;
      this.label = "FLY FREE";
      if (f >= 0.82) this.w.finish("KITE RESCUED");
    }
    b.vx = b.vy = 0;
    if (this.w.closing && this.releasedAt === null)
      this.w.finish("STILL SNAGGED", false);
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -650, 0, 350);
    sky.addColorStop(0, "#3e9fd1");
    sky.addColorStop(1, "#d5f0d9");
    g.fillStyle = sky;
    g.fillRect(-1500, -1500, 3000, 3000);
    const hill = (y: number, amp: number, shift: number, col: string) => {
      g.beginPath();
      g.moveTo(-1600, 1600);
      for (let x = -1600; x <= 1600; x += 8)
        g.lineTo(x, y + amp * sin(x / 125 + shift));
      g.lineTo(1600, 1600);
      g.closePath();
      g.fillStyle = col;
      g.fill();
    };
    hill(245, 115, 2.0, "#46d5a3");
    hill(422, 150, 0.4, "#2b7595");
    for (const [x, y] of [
      [-110, -440],
      [245, -335],
    ]) {
      disk(g, x - 32, y, 21, "#fff4d8");
      disk(g, x, y - 8, 31, "#fff4d8");
      disk(g, x + 34, y, 21, "#fff4d8");
    }
    g.fillStyle = "#935539";
    g.fillRect(-210, -42, 47, 323);
    disk(g, -187, -78, 134, "#247b60");
    const b = this.balls[0],
      s = 4.8 * this.c.radius;
    g.save();
    g.translate(b.x, b.y);
    g.rotate(0.15 + 0.12 * sin(this.a * 4));
    function poly(col: string, p: number[][]) {
      g.beginPath();
      for (const [x, y] of p) g.lineTo(x, y);
      g.closePath();
      g.fillStyle = col;
      g.fill();
    }
    poly("#ffd057", [
      [0, -s],
      [-s * 0.84, 0],
      [0, s * 1.05],
    ]);
    poly("#f85b5e", [
      [0, -s],
      [s * 0.84, 0],
      [0, s * 1.05],
    ]);
    line(g, 0, -s, 0, s * 1.05, "#8a5b35", 2);
    g.beginPath();
    g.moveTo(0, s);
    for (let j = 1; j <= 42; j++)
      g.lineTo(sin(j * 0.25 - this.a * 4) * 18 * (j / 42), s + j * 4.3);
    g.strokeStyle = "#735338";
    g.lineWidth = 3;
    g.stroke();
    for (let j = 1; j <= 4; j++) {
      const y = s + j * 40,
        x = sin(j * 2.3 - this.a * 4) * 18 * (j / 4);
      poly(j % 2 ? "#ffd057" : "#f85b5e", [
        [x - 12, y - 6],
        [x + 12, y + 6],
        [x + 12, y - 6],
        [x - 12, y + 6],
      ]);
    }
    g.restore();
    if (this.releasedAt !== null) {
      const t = (this.t - this.releasedAt) / this.c.duration;
      if (t < 0.35)
        for (const [i, p] of this.leaves.entries()) {
          const f = t / 0.35,
            x = -75 + p.dx * f + sin(p.spin * f + i) * 24,
            y = -115 + p.dy * f + 18 * sin(i);
          g.save();
          g.translate(x, y);
          g.rotate(p.spin * f + i);
          g.globalAlpha = max(0, 1 - f);
          g.fillStyle = i % 2 ? "#dfce5e" : "#67d68b";
          g.fillRect(-3, -5, 6, 10);
          g.restore();
        }
    }
  }
}
