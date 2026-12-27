import type { World } from "../core";
import { System, type Pen, T, PI, sin, line, ring, dt } from "./system";

type Joint = { x: number; y: number; px: number; py: number };
const floorY = 360;
const pole = 89;
const joint = (x: number, y: number): Joint => ({ x, y, px: x, py: y });

export class MagnetLift extends System {
  hideBodies = true;
  length = Math.min(70, 500 / Math.ceil(this.c.count / 2));
  chains: Joint[][] = [];
  tip = 161;
  raised = 0;
  constructor(w: World) {
    super(w);
    const left = Math.ceil(this.c.count / 2);
    for (const side of [-1, 1]) {
      const n = side < 0 ? left : this.c.count - left;
      const x = side * pole;
      const points = [joint(x, floorY - this.length - 10)];
      // Alternate folds on the deck, keeping the links connected from frame zero.
      for (let i = 1; i <= n; i++) {
        const prev = points[i - 1];
        const dx =
          (i % 2 ? 1 : -1) * side * this.length * (0.18 + 0.35 * w.rng());
        const dy = Math.sqrt(this.length ** 2 - dx ** 2) * (i % 2 ? 1 : -1);
        points.push(joint(prev.x + dx, Math.min(floorY - 6, prev.y + dy)));
      }
      this.chains.push(points);
    }
    this.step();
  }
  step() {
    const p = this.progress;
    const lift = Math.min(1, p / (0.905 - 0.07 * Math.tanh(this.c.speed - 1)));
    const pickup = Math.min(1, p / 0.098);
    this.tip = 161 - 380 * lift;
    const rootY =
      (floorY - this.length - 10) * (1 - pickup * pickup) +
      this.tip * pickup * pickup;
    let id = 0,
      raised = 0;
    for (const [side, points] of this.chains.entries()) {
      const root = points[0];
      root.y = rootY;
      root.x =
        (side ? 1 : -1) * pole + 4 * sin(this.a * 2.3 + this.variant) * pickup;
      // Verlet integration followed by distance projection. Only the pole
      // joint is prescribed. Interior joints share the correction equally.
      for (let i = 1; i < points.length; i++) {
        const b = points[i],
          vx = (b.x - b.px) * (b.y >= floorY - 6 ? 0.8 : 0.997),
          vy = (b.y - b.py) * 0.997;
        b.px = b.x;
        b.py = b.y;
        b.x += vx;
        b.y += vy + this.c.gravity * dt * dt;
      }
      for (let pass = 0; pass < 22; pass++) {
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1],
            b = points[i],
            dx = b.x - a.x,
            dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          const correction = ((d - this.length) / d) * (i === 1 ? 1 : 0.5);
          if (i > 1) {
            a.x += dx * correction;
            a.y += dy * correction;
          }
          b.x -= dx * correction;
          b.y -= dy * correction;
        }
        for (let i = 1; i < points.length; i++)
          points[i].y = Math.min(points[i].y, floorY - 6);
      }
      for (let i = 1; i < points.length; i++) {
        const b = this.balls[id++],
          a = points[i - 1],
          z = points[i];
        b.x = (a.x + z.x) / 2;
        b.y = (a.y + z.y) / 2;
        b.vx = b.vy = 0;
        if (Math.max(a.y, z.y) < floorY - 30) {
          raised++;
          if (!b.level) {
            b.level = 1;
            this.cue(b, 3 + i, true);
          }
        }
      }
    }
    this.raised = raised;
    this.label = raised + " / " + this.c.count + " LIFTED";
    if (lift === 1 && pickup === 1 && raised === this.c.count)
      this.w.finish("CHAINS CLEAR");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -540, 0, 590);
    sky.addColorStop(0, "#12132e");
    sky.addColorStop(1, "#223954");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const points of this.chains) {
      for (let i = points.length - 1; i > 0; i--) {
        const a = points[i - 1],
          b = points[i];
        g.save();
        g.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
        g.rotate(Math.atan2(a.x - b.x, b.y - a.y));
        g.beginPath();
        g.ellipse(
          0,
          0,
          this.length * (i % 2 ? 0.27 : 0.195),
          this.length * 0.652,
          0,
          0,
          T,
        );
        g.strokeStyle = "#18344e";
        g.lineWidth = this.length * 0.168;
        g.stroke();
        g.strokeStyle = i % 2 ? "#fff3d5" : "#88d8ff";
        g.lineWidth = this.length * 0.108;
        g.stroke();
        g.restore();
      }
    }
    g.fillStyle = "#376a8e";
    g.beginPath();
    g.roundRect(-314, floorY, 628, 37, 12);
    g.fill();
    line(g, -300, floorY + 3, 300, floorY + 3, "#5c94ad", 5);
    const x = this.chains[0][0].x + pole,
      y = this.tip;
    line(g, x, -467, x, y - 170, "#397095", 13);
    g.save();
    g.lineCap = "butt";
    ring(g, x, y - 101, pole, "#ff485d", 44, PI, T);
    for (const side of [-1, 1]) {
      const u = x + side * pole;
      line(g, u, y - 102, u, y - 28, "#ff485d", 44);
      line(g, u, y - 29, u, y, "#fff1db", 44);
    }
    g.restore();
  }
}
