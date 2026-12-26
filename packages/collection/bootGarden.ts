import type { World } from "../core";
import { System, type Pen, disk, line, ring, sin, cos, T } from "./system";

function ease(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export class BootGarden extends System {
  hideBodies = true;
  opened = 0;
  stage = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  // Warp the middle of the shot but leave time for the eyes to open.
  get phase() {
    const p = this.progress;
    return p + Math.tanh(this.c.speed - 1) * p * (1 - p) * 0.48;
  }
  get growth() {
    return ease((this.phase - 0.17) / 0.5);
  }
  get bend() {
    return 135 + this.variant * 56 + 14 * sin(this.a * 2);
  }
  step() {
    const b = this.balls[0],
      t = this.phase;
    b.x = -85 + this.bend * this.growth ** 2;
    b.y = 93 - 239 * this.growth;
    b.vx = b.vy = 0;
    const stage = [0.046, 0.106, 0.173, 0.29, 0.39, 0.5, 0.58].filter(
      (x) => t >= x,
    ).length;
    if (stage > this.stage) {
      this.stage = stage;
      this.cue(b, stage);
    }
    while (
      this.opened < this.c.tiles &&
      t >= 0.55 + 0.26 * (this.opened / this.c.tiles)
    ) {
      this.cue(b, 8 + (this.opened % 6), true);
      this.opened++;
    }
    this.label =
      t < 0.17
        ? "SOWING"
        : t < 0.55
          ? "SPROUTING"
          : this.opened + " / " + this.c.tiles + " PETALS";
    if (t >= 0.89) this.w.finish(this.c.tiles + " PETALS IN BLOOM");
  }
  paint(g: Pen) {
    const n = this.c.tiles,
      t = this.phase,
      [b] = this.balls;
    const [rubber, shade, light, petal, base] =
      this.c.seed % 3 === 0
        ? ["#ff4059", "#ce2347", "#ff8990", "#ffda34", "#ff8c22"]
        : this.c.seed % 3 === 1
          ? ["#059eaa", "#156479", "#60ded5", "#ffb498", "#f75f52"]
          : ["#8653cf", "#4c3397", "#b9a5ff", "#fff495", "#ffbb24"];
    const sky = g.createLinearGradient(0, -640, 0, 240);
    sky.addColorStop(0, "#3993bc");
    sky.addColorStop(1, "#fff1c8");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const side of [-1, 1]) {
      const x = side * 290 + 28 * sin(this.a * 0.44 + side);
      for (const j of [-1, 0, 1])
        disk(g, x + 45 * j, -115 + side * 80, j ? 32 : 54, "#ffffff73");
    }
    g.fillStyle = "#3ad9a6";
    g.fillRect(-2000, 216, 4000, 1800);
    for (let i = -8; i <= 8; i++)
      disk(g, i * 105, 301 + 18 * sin(i * 2), 112, "#3ad9a6");
    g.beginPath();
    g.ellipse(0, 303, 200, 19, 0, 0, T);
    g.fillStyle = "#19b695";
    g.fill();

    // The quadratic stem, its leaves and the bud share the same parameter.
    const h = this.growth;
    g.beginPath();
    g.moveTo(-85, 93);
    g.quadraticCurveTo(-85, 93 - 119.5 * h, b.x, b.y);
    g.strokeStyle = "#139464";
    g.lineWidth = 15;
    g.stroke();
    for (const [i, u] of [0.18, 0.39, 0.62].entries()) {
      const length = ease((h - u) / 0.27);
      if (!length) continue;
      g.save();
      g.translate(-85 + this.bend * u * u, 93 - 239 * u);
      g.scale((i === 1 ? 1 : -1) * length, length);
      g.rotate(0.07 * sin(this.a * 3 + i));
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(25, -65, 113, -52);
      g.quadraticCurveTo(72, 23, 0, 0);
      g.fillStyle = "#22ce86";
      g.fill();
      line(g, 0, 0, 73, -34, "#149865", 5);
      g.restore();
    }
    for (let i = 0; i < 3; i++) {
      const fall = (t - 0.06 * i) / 0.046;
      if (fall >= 0 && fall < 1)
        disk(g, -118 + 31 * i, -135 + 228 * fall * fall, 9, "#ffcc32");
    }

    const rect = (
      x: number,
      y: number,
      w: number,
      height: number,
      r: number,
      color: string,
    ) => {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, height, r);
      g.fill();
    };
    rect(-182, 88, 194, 205, 17, rubber);
    g.fillStyle = rubber;
    g.beginPath();
    g.moveTo(-55, 180);
    g.lineTo(120, 180);
    g.quadraticCurveTo(185, 180, 185, 246);
    g.lineTo(185, 286);
    g.lineTo(-55, 286);
    g.fill();
    rect(-182, 95, 25, 191, 10, shade);
    rect(-195, 70, 220, 39, 10, "#ffd04c");
    rect(-182, 76, 181, 7, 4, "#fff3a2");
    rect(-189, 270, 382, 36, 11, "#212039");
    rect(-92, 141, 16, 72, 8, "white");
    rect(-120, 169, 72, 16, 8, "white");
    line(g, 104, 201, 131, 201, light, 9);

    if (t < 0.49) return;
    g.save();
    g.translate(b.x, b.y);
    const size = ease((t - 0.49) / 0.19);
    g.scale(size, size);
    for (let i = 0; i < n; i++) {
      const unfurl = ease((t - 0.55 - (0.26 * i) / n) / 0.08);
      if (!unfurl) continue;
      g.save();
      g.rotate((T * i) / n + 0.08 * sin(this.a * 1.8) + this.variant * 0.3);
      const len = 49 + unfurl * (86 + 9 * sin(i * 8 + this.variant));
      g.beginPath();
      g.ellipse(
        0,
        -(len + 31) / 2,
        (unfurl * 330) / n,
        (len - 31) / 2,
        0,
        0,
        T,
      );
      g.fillStyle = i % 2 ? base : petal;
      g.fill();
      line(g, 0, -47, 0, -len * 0.83, "#ffffff55", 5 * unfurl);
      g.restore();
    }
    disk(g, 0, 0, 58, "#282039");
    const eyes = ease((t - 0.78) / 0.09);
    for (const x of [-20, 20]) {
      if (eyes) {
        g.save();
        g.translate(x, -5);
        g.scale(1, eyes);
        disk(g, 0, 0, 15, "white");
        disk(g, 3 * sin(this.a * 2), 1, 8, "#18223a");
        disk(g, 2, -3, 3, "white");
        g.restore();
      } else line(g, x - 9, -5, x + 9, -5, "white", 5);
    }
    ring(g, 0, 13, 15, "white", 4, 0.6, Math.PI - 0.6);
    g.restore();
    if (t > 0.82)
      for (let i = 0; i < 12; i++) {
        const a = (T * i) / 12 + this.variant,
          q = ease((t - 0.82 - 0.035 * (i % 3)) / 0.15);
        const x = b.x + cos(a) * (130 + 55 * q),
          y = b.y + sin(a) * (130 + 55 * q),
          r = 9 * sin(Math.PI * q);
        line(g, x - r, y, x + r, y, "#fffacf", 3);
        line(g, x, y - r, x, y + r, "#fffacf", 3);
      }
  }
}
