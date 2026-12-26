import type { World } from "../core";
import { System, type Pen, T, sin, cos, disk, ring } from "./system";

export class Citrus extends System {
  hideBodies = true;
  turns = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  get peel() {
    const t = Math.min(1, this.progress / 0.89);
    return t + Math.tanh(this.c.speed - 1) * 0.55 * t * (1 - t);
  }

  // Each material point descends one pitch per turn. Once it reaches
  // the base, the excess ribbon winds into a low, elliptical coil.
  point(u: number) {
    const depth = u + this.peel;
    const y = Math.min(1, depth) * 384 - 192;
    const a = T * (u * this.c.rounds + 0.17 + this.variant * 0.14);
    const coil = Math.min(1, Math.max(0, (depth - 0.89) / 0.14));
    const r = Math.sqrt(212 ** 2 - y * y);
    const radius = r + (164 + depth * 9 - r) * coil;
    return {
      x: (this.variant < 0 ? -1 : 1) * sin(a) * radius,
      y: y + coil * (44 + cos(a) * 16 + (depth - 1) * 12),
      front: cos(a) >= 0,
    };
  }
  step() {
    const b = this.balls[0],
      p = this.point(0);
    b.x = p.x;
    b.y = p.y;
    b.vx = b.vy = 0;
    while (
      this.turns < this.c.rounds &&
      this.peel * this.c.rounds >= this.turns + 1
    ) {
      this.cue(b, 4 + this.turns, true);
      this.turns++;
    }
    this.label = this.turns + " / " + this.c.rounds + " TURNS";
    if (this.peel >= 1) this.w.finish(this.c.tiles + " WEDGES REVEALED");
  }

  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -550, 0, 410);
    sky.addColorStop(0, "#25676a");
    sky.addColorStop(1, "#101329");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.beginPath();
    g.ellipse(0, 279, 213, 19, 0, 0, T);
    g.fillStyle = "#07132788";
    g.fill();
    g.lineJoin = "round";
    g.lineCap = "round";
    const width = Math.min(108, 353 / this.c.rounds);
    const steps = this.c.rounds * 90;
    const points = Array.from({ length: steps + 1 }, (_, i) =>
      this.point(i / steps),
    );
    // Split into runs at the silhouette. The fruit occludes the back runs.
    const ribbon = (front: boolean) => {
      for (let i = 0; i < steps;) {
        const start = i,
          face = points[i].front;
        while (i < steps && points[i].front === face) i++;
        if (face !== front) continue;
        const stroke = (dy: number, w: number, color: string) => {
          g.beginPath();
          for (let j = start; j <= i; j++) {
            const p = points[j];
            if (j === start) g.moveTo(p.x, p.y + dy);
            else g.lineTo(p.x, p.y + dy);
          }
          g.lineWidth = w;
          g.strokeStyle = color;
          g.stroke();
        };
        stroke(3, width + 3, front ? "#ac4018" : "#863416");
        stroke(0, width, front ? "#ff7626" : "#c54b16");
        if (front) {
          stroke(-width * 0.22, width * 0.28, "#ff9139");
          stroke(-width * 0.35, 3, "#ffbe6d");
          for (let k = start + 3; k < i; k += 3) {
            const p = points[k];
            disk(g, p.x, p.y + width * 0.15 * sin(k * 3.9), 2, "#de521b88");
          }
        }
      }
    };
    ribbon(false);
    g.save();
    g.rotate(this.variant * 0.4 + this.peel * 0.19);
    disk(g, 0, 0, 205, "#fff5d6");
    ring(g, 0, 0, 204, "#ffcb62", 5);
    const delta = T / this.c.tiles;
    const flesh = g.createRadialGradient(0, 0, 12, 0, 0, 192);
    flesh.addColorStop(0, "#ffe594");
    flesh.addColorStop(
      0.8,
      this.variant < -0.32
        ? "#ffa673"
        : this.variant > 0.32
          ? "#ffe06b"
          : "#ffbf4e",
    );
    flesh.addColorStop(1, "#ffac45");
    for (let i = 0; i < this.c.tiles; i++) {
      g.rotate(delta);
      g.beginPath();
      g.moveTo(17, 0);
      g.arc(0, 0, 192, -delta * 0.48, delta * 0.48);
      g.closePath();
      g.fillStyle = flesh;
      g.fill();
      g.strokeStyle = "#fff4cc";
      g.lineWidth = 4;
      g.stroke();
      for (let j = 0; j < 14; j++) {
        const a = delta * 0.36 * sin(j * 4.2 + i * 2.4 + this.variant);
        const d = 58 + ((j * 47 + i * 9) % 119);
        g.beginPath();
        g.ellipse(d * cos(a), d * sin(a), 10, 2.8, a, 0, T);
        g.fillStyle = "#fff5c967";
        g.fill();
      }
      if (i % 3 === 0) {
        g.beginPath();
        g.ellipse(62, 1, 13, 5, 0.1, 0, T);
        g.fillStyle = "#fff8df";
        g.fill();
      }
    }
    g.restore();
    ribbon(true);
  }
}
