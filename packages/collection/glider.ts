import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  sin,
  cos,
  min,
  max,
  atan2,
  disk,
  line,
  hypot,
  floor,
} from "./system";

function triangle(
  g: Pen,
  color: string,
  x: number,
  y: number,
  u: number,
  v: number,
  a: number,
  b: number,
) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.lineTo(a, b);
  g.closePath();
  g.fill();
}

export class Glider extends System {
  hideBodies = true;
  readonly bank: number;
  readonly cloudOffset: number;
  turned = false;
  heading = 0;
  phase = 0;
  constructor(w: World) {
    super(w);
    this.bank = 36 + 24 * w.rng();
    this.cloudOffset = 92 * w.rng();
    this.step();
  }

  // A narrow tilted orbit separates outbound and return paths. Its tangent
  // gives the plane a continuous heading through both banked turns.
  position(phase: number) {
    const a = T * phase;
    return {
      x:
        this.c.spread *
        (-192 * cos(a) - this.bank * (sin(a) - 0.5 * sin(2 * a))),
      y: -208 * cos(a) + this.bank * sin(a) - 17,
    };
  }
  step() {
    const b = this.balls[0];
    const cycles = this.finite
      ? min(1, this.progress * (1 + this.c.speed * 0.12))
      : this.a / 9;
    const pass = this.finite ? cycles : cycles - floor(cycles);
    if (pass < this.phase) this.turned = false;
    this.phase = pass;
    const p = this.position(pass);
    b.x = p.x;
    b.y = p.y;
    const a = T * pass;
    const rate =
      T *
      (this.finite
        ? (1 + this.c.speed * 0.12) / this.c.duration
        : this.c.speed / 9);
    b.vx =
      this.c.spread * (192 * sin(a) - this.bank * (cos(a) - cos(2 * a))) * rate;
    b.vy = (208 * sin(a) + this.bank * cos(a)) * rate;
    this.heading = atan2(b.vy, b.vx);
    if (!this.turned && pass >= 0.5) {
      this.turned = true;
      this.cue(b, 7);
    }
    this.label = this.turned ? "CLIMB" : "DIVE";
    const start = this.position(0);
    if (
      this.finite &&
      this.turned &&
      hypot(b.x - start.x, b.y - start.y) < 0.01
    ) {
      b.vx = b.vy = 0;
      this.w.finish("BACK AT LAUNCH", true, b);
    }
  }

  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -570, 0, 375);
    sky.addColorStop(0, "#2e80c9");
    sky.addColorStop(0.64, "#a1b2cb");
    sky.addColorStop(1, "#ffc79c");
    g.fillStyle = sky;
    g.fillRect(-1800, -1800, 3600, 3600);
    disk(g, 178, -236, 84, "#ffbb35");
    for (let i = 0; i < 6; i++) {
      const x =
        495 - ((i * 361 + this.cloudOffset + this.a * (34 + 5 * i)) % 990);
      const y = [-248, -142, -34, 121, -355, 66][i];
      const r = 17 + 6 * (i % 3);
      line(g, x - 1.8 * r, y, x + 1.8 * r, y, "#fff5da", r * 2);
      disk(g, x - r * 0.3, y - r * 0.78, r * 1.38, "#fff5da");
      disk(g, x + r, y - 0.36 * r, r, "#fff5da");
    }
    g.fillStyle = "#24688a";
    g.fillRect(-1800, 376, 3600, 1450);
    for (let i = -5; i <= 5; i++) {
      const x = 301 * i,
        y = 118 + 31 * sin(i * 4 + this.variant);
      triangle(g, "#24688a", x, y, x - 221, y + 300, x + 221, y + 300);
      triangle(g, "#fff5da", x, y, x - 96, y + 131, x + 96, y + 131);
      triangle(g, "#24688a", x - 96, y + 132, x - 47, y + 91, x + 18, y + 132);
      triangle(g, "#24688a", x - 9, y + 132, x + 35, y + 82, x + 96, y + 132);
    }
    const b = this.balls[0];
    for (let i = 1; i <= 22; i++) {
      const u = this.position(max(0, this.phase - i * 0.005));
      const v = this.position(max(0, this.phase - (i - 1) * 0.005));
      line(g, u.x, u.y, v.x, v.y, "#ffbf35", 6 - i * 0.22);
    }
    g.save();
    g.translate(b.x, b.y);
    g.rotate(this.heading);
    const wing = 52 - 15 * cos(this.phase * 2 * T);
    triangle(g, "#fff9e6", 107, 0, -75, -wing, -42, 0);
    triangle(g, "#dbe4fa", 107, 0, -42, 0, -75, wing);
    triangle(g, "#283753", 107, 0, -42, -9, -42, 9);
    g.restore();
  }
}
