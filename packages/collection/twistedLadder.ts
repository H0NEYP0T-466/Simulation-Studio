import type { World } from "../core";
import { System, type Pen, PI, cos, sin, line, disk, hue } from "./system";

// Opposite endpoints travel along each colored rung; the phase gradient
// expands and relaxes, returning every rung to its original alignment.
export class TwistedLadder extends System {
  hideBodies = true;
  label = "WAIT FOR THE ALIGNMENT";
  readonly lockTime = this.c.duration * 0.89;
  readonly rungCount = Math.max(2, Math.min(48, this.c.count));
  readonly width = 264;
  readonly spacing = 620 / (this.rungCount - 1);
  readonly direction = this.c.seed % 2 ? -1 : 1;
  readonly offset = 0.84 + this.w.rng() * 0.16;
  constructor(w: World) {
    super(w);
    this.step();
  }
  get twist() {
    const q = Math.max(0, Math.min(1, this.t / this.lockTime));
    return this.direction * this.c.rounds * PI * sin(PI * q) * this.offset;
  }
  endpoints(i: number) {
    const u = i / (this.rungCount - 1),
      y = -310 + u * 620;
    const end = (0.74 + 0.26 * sin(PI * u)) * this.width;
    const x = end * cos(this.twist * u);
    const a = (this.twist * u) % (2 * PI);
    return { x, y, end, a };
  }
  step() {
    if (this.t >= this.lockTime) this.w.finish("ALIGNED");
  }
  paint(g: Pen) {
    const r = Math.min(this.c.radius, this.spacing * 0.43);
    for (let i = 0; i < this.rungCount; i++) {
      const { x, y, end, a } = this.endpoints(i);
      const col = hue(35 + (i * 280) / (this.rungCount - 1), 50);
      line(g, -end - 22, y, end + 22, y, "#25273d", 2);
      disk(g, -end - 22, y, 2.5, col);
      disk(g, end + 22, y, 2.5, col);
      line(g, -x, y, x, y, col, 3.2);
      const order = sin(a) > 0 ? [1, -1] : [-1, 1];
      for (const side of order) {
        const px = side * x,
          color = side > 0 ? "#38dbef" : "#ee79bf";
        const shine = g.createRadialGradient(
          px - r * 0.35,
          y - r * 0.4,
          0,
          px,
          y,
          r,
        );
        shine.addColorStop(0, "#fff7ff");
        shine.addColorStop(0.32, color);
        shine.addColorStop(1, side > 0 ? "#106a95" : "#79285f");
        g.fillStyle = shine;
        g.beginPath();
        g.arc(px, y, r, 0, 2 * PI);
        g.fill();
      }
    }
  }
}
