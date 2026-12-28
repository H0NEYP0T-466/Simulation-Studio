import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  sin,
  cos,
  disk,
  line,
  min,
} from "./system";

const bands = ["#ff6557", "#ffc858", "#91e56d", "#36d6fa", "#9177ff"];
export class StarBounce extends System {
  hideBodies = true;
  readonly stars = Array.from({ length: 86 }, () => [
    this.w.rng() * 760 - 380,
    this.w.rng() * 880 - 440,
    this.w.rng() * T,
  ]);
  readonly side = this.w.rng() < 0.5 ? -1 : 1;
  readonly startX = this.side * (143 + this.w.rng() * 35);
  readonly contact = 0.338 - 0.024 * Math.tanh(this.c.speed - 2.25);
  readonly radius = this.c.radius * 5;
  readonly rest = min(142, this.c.stroke);
  readonly drop = 410 + this.rest - this.radius;
  readonly acceleration = (2 * this.drop) / this.contact ** 2;
  readonly omega = PI / (1 - 2 * this.contact);
  readonly compression = min(
    182,
    ((this.acceleration * this.contact) / this.omega) *
      (0.47 + 0.16 * Math.tanh((this.c.gravity - 630) / 450)),
  );
  hit = false;
  released = false;
  sag = this.rest;
  constructor(w: World) {
    super(w);
    this.step();
  }
  surface(x: number) {
    return 46 + this.sag * (1 - (x / 292) ** 2);
  }
  step() {
    const p = this.progress,
      b = this.balls[0],
      f = min(p, 1 - p);
    b.x = this.startX * cos(PI * p);
    const angle = (p - this.contact) * this.omega;
    this.sag =
      this.rest + this.compression * (f >= this.contact ? sin(angle) : 0);
    // With the net engaged, constrain the star to the stretched surface.
    // Released motion retraces the drop on the opposite side.
    b.y =
      this.surface(b.x) -
      this.radius * 0.82 -
      (f < this.contact ? this.drop - 0.5 * this.acceleration * f * f : 0);
    b.vx = b.vy = 0;
    if (!this.hit && p >= this.contact) {
      this.hit = true;
      this.cue(b, -5);
    }
    if (!this.released && p >= 1 - this.contact) {
      this.released = true;
      this.cue(b, 9, true);
    }
    if (this.released && b.y < 0) this.w.finish("STAR LAUNCHED");
  }
  paint(g: Pen) {
    const bg = g.createLinearGradient(0, -620, 0, 640);
    bg.addColorStop(0, "#12132b");
    bg.addColorStop(1, "#1d304b");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.save();
    const scale = min(1, (g.canvas.height / g.canvas.width) * 0.69);
    g.scale(scale, scale);
    for (const [x, y, phase] of this.stars)
      disk(g, x, y, 1.8 + 0.9 * sin(phase + this.a), "#cecfff");
    for (const sign of [-1, 1])
      line(g, 292 * sign, 42, 292 * sign, 375, "#ff8b50", 20);
    for (let j = 0; j < bands.length; j++) {
      g.beginPath();
      for (let x = -292; x <= 292; x += 4) g.lineTo(x, this.surface(x) + j * 8);
      g.strokeStyle = bands[j];
      g.lineWidth = 9;
      g.stroke();
    }
    const b = this.balls[0];
    const burst = (this.progress - 0.48) / 0.16;
    if (burst > 0 && burst < 1) {
      for (let i = 0; i < this.balls.length; i++) {
        const a = (i * T) / this.balls.length;
        const r = this.radius * (0.5 + 1.1 * burst);
        disk(g, b.x + r * cos(a), b.y + r * sin(a), 6 * (1 - burst), "#fff8ba");
      }
    }
    g.translate(b.x, b.y);
    g.rotate(this.a);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = this.radius * (i % 2 ? 0.43 : 1);
      g.lineTo(r * sin((i * PI) / 5), -r * cos((i * PI) / 5));
    }
    g.closePath();
    g.fillStyle = "#ffcc42";
    g.fill();
    disk(g, 0, 0, this.radius * 0.19, "#141b37");
    g.restore();
  }
}
