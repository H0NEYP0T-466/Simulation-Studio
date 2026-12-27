import type { World } from "../core";
import { System, type Pen, T, cos, sin, disk, line } from "./system";
const flavors = [
  "#ffbf39",
  "#41d9ad",
  "#56c2ff",
  "#a579f8",
  "#ff94c2",
  "#ff4f69",
  "#ff803c",
];
const rim = 136;

export class IceStack extends System {
  hideBodies = true;
  landed = 0;
  doneAt = -1;
  radius = Math.min(84, 675 / (this.c.count + 1));
  spacing = Math.min(0.89 * this.radius, 415 / Math.max(1, this.c.count - 1));
  interval =
    (this.c.duration * (0.883 - 0.06 * Math.tanh(this.c.speed - 1))) /
    this.c.count;
  // The effective gravity sets how much of each slot is spent falling.
  fall =
    this.interval * (0.82 - 0.15 * Math.tanh((this.c.gravity - 540) / 180));
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    for (const b of this.balls) {
      const elapsed = this.t - b.id * this.interval;
      const f = Math.max(0, Math.min(1, elapsed / this.fall));
      const y = rim - this.radius * 0.34 - this.spacing * b.id;
      const x = this.spacing * b.id * 0.17 * sin(this.a * 1.95 + this.variant);
      b.hidden = elapsed <= 0;
      b.x = x;
      b.y = -535 + (y + 535) * f * f;
      b.vx = 0;
      b.vy = f === 1 ? 0 : (2 * (y + 535) * f) / this.fall;
      if (f === 1 && !b.level) {
        b.level = 1;
        this.landed++;
        this.cue(b, 2 + (b.id % 8), true);
        if (this.landed === this.c.count) {
          this.doneAt = this.t;
          this.w.finish(this.landed + " SCOOPS");
        }
      }
    }
    this.label = this.landed + " / " + this.c.count + " SCOOPS";
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -630, 0, 550);
    sky.addColorStop(0, "#73449e");
    sky.addColorStop(1, "#ff9798");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.save();
    g.beginPath();
    g.moveTo(-112, rim);
    g.lineTo(112, rim);
    g.lineTo(0, 382);
    g.closePath();
    g.fillStyle = "#ef7633";
    g.fill();
    g.clip();
    for (let i = 0; i < 9; i++)
      line(g, -115, rim + i * 30, 115, rim + i * 30, "#ffc95a", 5);
    for (let i = -4; i <= 5; i++)
      line(g, i * 37, rim, i * 37 - 115, 382, "#ffb55380", 4);
    g.restore();
    line(g, -112, rim, 112, rim, "#ffce61", 10);
    for (const b of this.balls) {
      if (b.hidden) continue;
      const r = this.radius;
      g.save();
      g.translate(b.x, b.y);
      disk(g, 0, 0, r, flavors[b.id % flavors.length]);
      g.beginPath();
      g.ellipse(-0.3 * r, -0.45 * r, 0.37 * r, 0.2 * r, -0.56, 0, T);
      g.fillStyle = "#fff6dcbe";
      g.fill();
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4 + b.id + this.variant,
          d = r * (0.28 + (0.46 * j) / 12);
        const x = d * cos(a),
          y = d * sin(a);
        line(
          g,
          x,
          y,
          x + 0.1 * r * cos(2 * a),
          y + 0.1 * r * sin(2 * a),
          j % 3 ? "#784030" : "#fff2c9",
          r * 0.045,
        );
      }
      g.restore();
    }
    if (this.doneAt >= 0) {
      const f = Math.min(1, (this.t - this.doneAt) / (0.13 * this.c.duration)),
        top = this.balls.at(-1)!;
      for (let i = 0; i < 30; i++) {
        const a = i * 2.4,
          d = 30 + 125 * f;
        disk(
          g,
          top.x + d * cos(a),
          top.y + d * sin(a) + 65 * f * f,
          5 * (1 - f),
          "#fff5a8",
        );
      }
    }
  }
}
