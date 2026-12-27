import type { World } from "../core";
import { System, type Pen, T, sin, cos, line, disk } from "./system";

const spectrum = [
  "#ff5560",
  "#ff913a",
  "#ffce37",
  "#49e4af",
  "#59c9ff",
  "#ab82ff",
  "#ff85bf",
];
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export class ReversePrism extends System {
  hideBodies = true;
  joined = 0;
  beam = 0;
  focusY = 24 * this.variant;
  focusX = (170 * (this.focusY + 192)) / 366;
  rays = this.balls.map((b) => {
    const offset = b.id / Math.max(1, this.c.count - 1);
    const y = (2 * offset - 1) * 335 * this.c.spread;
    // The first bend lies on the inclined left face of the triangle.
    const entryY = y * 0.31 + this.focusY * 0.5;
    return {
      y,
      entryY,
      entryX: (-170 * (entryY + 192)) / 366,
      offset,
      color: spectrum[Math.round(offset * 6)],
    };
  });
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const p = this.progress,
      t = p + 0.27 * Math.tanh(this.c.speed - 1) * p * (1 - p);
    for (const b of this.balls) {
      const r = this.rays[b.id],
        f = clamp((t - 0.45 * r.offset + 0.012) / 0.26);
      const entering = clamp(f / 0.65),
        inside = clamp((f - 0.65) / 0.35);
      b.x =
        -360 + (r.entryX + 360) * entering + (this.focusX - r.entryX) * inside;
      b.y =
        r.y + (r.entryY - r.y) * entering + (this.focusY - r.entryY) * inside;
      b.vx = b.vy = 0;
      b.hidden = f === 0;
      if (f === 1 && !b.level) {
        b.level = 1;
        this.joined++;
        this.cue(b, Math.round(r.offset * 12), true);
      }
    }
    this.beam = this.joined === this.c.count ? clamp((t - 0.698) / 0.17) : 0;
    this.label = this.joined + " / " + this.c.count + " RAYS";
    if (this.beam === 1) this.w.finish("WHITE LIGHT");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -550, 0, 560);
    sky.addColorStop(0, "#10142b");
    sky.addColorStop(1, "#22143d");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.beginPath();
    g.moveTo(0, -192);
    g.lineTo(-170, 174);
    g.lineTo(170, 174);
    g.closePath();
    const glass = g.createLinearGradient(-115, -135, 115, 125);
    glass.addColorStop(0, "#4f6e93");
    glass.addColorStop(0.56, "#293c60");
    glass.addColorStop(1, "#354872");
    g.fillStyle = glass;
    g.fill();
    g.strokeStyle = "#fff5dc";
    g.lineWidth = 5;
    g.stroke();
    const width = Math.min(10, this.c.radius * 1.8, 115 / this.c.count);
    for (const b of this.balls) {
      if (b.hidden) continue;
      const r = this.rays[b.id];
      line(g, -2000, r.y, -360, r.y, r.color, width);
      if (b.x <= r.entryX) line(g, -360, r.y, b.x, b.y, r.color, width);
      else {
        line(g, -360, r.y, r.entryX, r.entryY, r.color, width);
        line(g, r.entryX, r.entryY, b.x, b.y, r.color, width * 0.74);
      }
      disk(g, b.x, b.y, width * 0.62, r.color);
    }
    if (this.beam > 0) {
      const x = this.focusX,
        y = this.focusY;
      const to = this.beam === 1 ? 2000 : x + (360 - x) * this.beam;
      line(g, x, y, to, y, "#fff4ca33", width * 4);
      line(g, x, y, to, y, "#fff9dd", width * 2);
      g.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i * T) / 12 + this.t * 0.65;
        const d =
          (i % 2 ? 17 : 43 + 7 * sin(4 * this.t)) * Math.min(1, this.beam * 2);
        g.lineTo(x + d * cos(a), y + d * sin(a));
      }
      g.closePath();
      g.fillStyle = "#fffce8";
      g.fill();
    }
  }
}
