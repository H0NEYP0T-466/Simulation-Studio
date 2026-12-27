import type { World } from "../core";
import { System, type Pen, T, sin, cos, disk, line, dt } from "./system";

const anchor = -240,
  rim = 202,
  half = 41,
  mouth = 83;
export class GiftSwing extends System {
  hideBodies = true;
  side = this.c.seed % 2 ? -1 : 1;
  start = -this.side * (213 + 32 * this.variant);
  drop = 190 - 25 * this.variant;
  length = Math.hypot(this.start, this.drop);
  angle = Math.atan2(this.start, this.drop);
  omega = 0;
  basket = -this.start;
  gravity = Math.max(1, this.c.gravity);
  cutAt = 0.23 - 0.06 * Math.tanh(this.c.speed - 1);
  releasedAt = -1;
  caughtAt = -1;
  // Approximate half-period including the first two finite-amplitude
  // corrections. This sets playback rate only. Release uses angular velocity.
  k = sin(this.angle / 2) ** 2;
  halfPeriod =
    Math.PI *
    Math.sqrt(this.length / this.gravity) *
    (1 + this.k / 4 + (9 * this.k ** 2) / 64);
  fallTime = Math.sqrt((2 * (rim - anchor - this.drop)) / this.gravity);
  // Reserve a longer celebration for quicker drops.
  arrival =
    0.87 -
    0.045 * Math.tanh((this.gravity - 540) / 210) -
    0.03 * Math.tanh(this.c.speed - 1);
  rate =
    (this.halfPeriod + this.fallTime) /
    ((this.arrival - this.cutAt) * this.c.duration);
  constructor(w: World) {
    super(w);
    const b = this.balls[0];
    b.x = this.start;
    b.y = anchor + this.drop;
    b.vx = b.vy = 0;
    this.label = "TWO ROPES";
  }
  step() {
    if (this.progress < this.cutAt || this.caughtAt >= 0) return;
    const b = this.balls[0];
    const h = dt * this.rate;
    if (this.releasedAt < 0) {
      if (this.label === "TWO ROPES") {
        this.label = "SWING";
        this.cue(b, 2);
      }
      this.omega -= ((this.gravity * sin(this.angle)) / this.length) * h;
      this.angle += this.omega * h;
      b.x = this.length * sin(this.angle);
      b.y = anchor + this.length * cos(this.angle);
      b.vx = (b.y - anchor) * this.omega;
      b.vy = -b.x * this.omega;
      if (this.side * this.omega <= 0) {
        this.releasedAt = this.t;
        this.label = "DROP";
        this.cue(b, 7);
      }
      return;
    }
    b.x += b.vx * h;
    b.y += b.vy * h + 0.5 * this.gravity * h * h;
    b.vy += this.gravity * h;
    if (b.y >= rim + half + 18 && Math.abs(b.x - this.basket) + half <= mouth) {
      this.caughtAt = this.t;
      b.hidden = true;
      b.vx = b.vy = 0;
      this.label = "DELIVERED";
      this.cue(b, 10, true);
      this.w.finish(this.label);
    } else if (b.y > 440) {
      b.y = 440;
      b.vx = b.vy = 0;
      this.w.finish("MISSED", false);
    }
  }
  paint(g: Pen) {
    const b = this.balls[0];
    const sky = g.createLinearGradient(0, -580, 0, 580);
    sky.addColorStop(0, "#33486c");
    sky.addColorStop(1, "#10152b");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    const elapsed = this.t - this.cutAt * this.c.duration;
    for (const x of [0, this.start]) {
      disk(g, x, anchor, 23, "#ffbd3e");
      disk(g, x, anchor, 10, "#855230");
    }
    if (elapsed < 0) line(g, this.start, anchor, b.x, b.y, "#ff5463", 7);
    else {
      const a = 0.88 * sin(elapsed * 7) * Math.exp(-elapsed * 0.31);
      line(
        g,
        this.start,
        anchor,
        this.start + 80 * sin(a),
        anchor + 80 * cos(a),
        "#53dcbe",
        6,
      );
    }
    if (this.releasedAt < 0) line(g, 0, anchor, b.x, b.y, "#fff3d8", 7);
    if (this.caughtAt < 0) {
      g.save();
      g.translate(b.x, b.y);
      g.fillStyle = "#ff7737";
      g.beginPath();
      g.roundRect(-half, -half, half * 2, half * 2, 8);
      g.fill();
      g.fillStyle = "#ffc649";
      g.fillRect(-9, -half, 18, half * 2);
      g.fillRect(-half, -9, half * 2, 18);
      g.strokeStyle = "#ffce5e";
      g.lineWidth = 6;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.ellipse(side * 12, -half - 6, 13, 7, side * -0.45, 0, T);
        g.stroke();
      }
      g.restore();
    }
    g.save();
    g.translate(this.basket, rim);
    g.fillStyle = "#2c668c";
    g.beginPath();
    g.moveTo(-mouth, 0);
    g.lineTo(mouth, 0);
    g.lineTo(67, 104);
    g.lineTo(-67, 104);
    g.closePath();
    g.fill();
    for (let i = -3; i <= 3; i++) line(g, i * 20, 10, i * 17, 83, "#51cafa", 6);
    line(g, -mouth, 0, mouth, 0, "#42dba8", 18);
    g.restore();
    const sparks = (x: number, y: number, p: number) => {
      if (p < 0 || p > 1) return;
      for (let i = 0; i < 25; i++) {
        const a = i * 2.4;
        disk(
          g,
          x + 104 * p * cos(a),
          y + 104 * p * sin(a) + 61 * p * p,
          5 * (1 - p),
          "#ffdc73",
        );
      }
    };
    sparks(this.start, anchor + this.drop * 0.65, elapsed * 2);
    if (this.caughtAt >= 0)
      sparks(this.basket, rim, (this.t - this.caughtAt) * 1.6);
  }
}
