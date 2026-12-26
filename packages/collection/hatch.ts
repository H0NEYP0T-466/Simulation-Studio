import {
  System,
  type Pen,
  T,
  sin,
  min,
  max,
  hue,
  disk,
  line,
} from "./system";

const unit = (v: number) => min(1, max(0, v));
function ease(v: number) {
  const t = unit(v);
  return t * t * (3 - 2 * t);
}
function oval(
  g: Pen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, T);
  g.fillStyle = color;
  g.fill();
}
const cream = "#fff2d5",
  ink = "#17132d";
const tooth = (i: number) => (i === 0 || i === 18 ? 0 : i % 2 ? -16 : 16);

// The same seam is used for the growing crack and both shell boundaries.
function seam(g: Pen, progress = 1) {
  g.moveTo(-162, 0);
  for (let i = 1; i <= 18; i++) {
    const f = unit(progress * 18 - i + 1);
    if (!f) break;
    g.lineTo(-162 + 18 * (i - 1 + f), tooth(i - 1) * (1 - f) + tooth(i) * f);
  }
}
export class Hatch extends System {
  hideBodies = true;
  tint = 130 + this.w.rng() * 60;
  spots = Array.from({ length: this.c.count }, (_, i) => {
    const x = -126 + (252 * (i + this.w.rng())) / this.c.count;
    return {
      x,
      y: 45 + 80 * this.w.rng() - 0.002 * x * x,
      r: 8 + 7 * this.w.rng(),
    };
  });
  stars = Array.from({ length: 34 }, () => ({
    x: this.w.rng() * 620 - 310,
    y: this.w.rng() * 650 - 325,
    r: 1 + this.w.rng() * 2,
  }));
  get phase() {
    return min(1, this.progress) ** ((1.2 / this.c.speed) ** 0.22);
  }
  get rise() {
    return ease((this.phase - 0.56) / 0.245);
  }
  cracked = 0;
  emerged = false;
  step() {
    const progress = unit(this.phase / 0.52);
    while (this.cracked < Math.floor(progress * this.spots.length)) {
      const b = this.balls[this.cracked++];
      b.x = (324 * this.cracked) / this.spots.length - 162;
      b.y = 0;
      this.cue(b, this.cracked % 7, true);
    }
    this.label = "THE EGG HAS PLANS";
    if (!this.emerged && this.rise === 1) {
      this.emerged = true;
      this.cue(this.balls[0], 19);
      this.w.finish("HATCHED");
    }
  }
  paint(g: Pen) {
    const t = this.phase,
      lift = ease((t - 0.535) / 0.22),
      rise = this.rise;
    g.save();
    for (const s of this.stars) {
      const r = s.r * (1.2 + 0.6 * sin(this.a * 2 + s.y));
      line(g, s.x - r, s.y, s.x + r, s.y, "#f8ddff", 1.6);
      line(g, s.x, s.y - r, s.x, s.y + r, "#f8ddff", 1.6);
    }
    oval(g, 0, 202, 221, 33, ink);
    g.translate(0, 203);
    g.rotate(0.065 * sin(t * 56) * (1 - lift));
    g.translate(0, -203);
    if (lift > 0) {
      g.save();
      g.globalAlpha = unit(lift * 4);
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        g.translate(50, 10 - 50 * rise);
        g.rotate(-0.28 * rise + 0.12 * sin(this.a * 7));
        g.scale(0.1 + 0.9 * lift, 1);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(218, -60);
        g.lineTo(180, 72);
        g.quadraticCurveTo(118, 35, 80, 95);
        g.lineTo(0, 52);
        g.fillStyle = hue(this.tint + 47, 41);
        g.fill();
        g.restore();
      }
      g.translate(0, 110 - 263 * rise + rise * 6 * sin(this.a * 4));
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(69 * side, -56);
        g.lineTo(94 * side, -141);
        g.lineTo(106 * side, -27);
        g.fillStyle = "#ffc750";
        g.fill();
      }
      disk(g, 0, 0, 113, hue(this.tint, 57));
      oval(g, 0, 52, 74, 40, hue(this.tint - 32, 68));
      for (const side of [-1, 1]) {
        disk(g, side * 42, -14, 34, cream);
        disk(g, side * 42, -14, 19, ink);
        disk(g, side * 42 - 4, -20, 6, "white");
        disk(g, side * 25, 51, 7, ink);
      }
      g.restore();
    }
    g.beginPath();
    seam(g);
    g.bezierCurveTo(174, 267, -174, 267, -162, 0);
    g.fillStyle = cream;
    g.fill();
    g.save();
    g.clip();
    for (const s of this.spots)
      disk(g, s.x, s.y, s.r, hue(this.tint + 112, 69));
    g.restore();
    g.save();
    g.translate(0, -475 * lift);
    g.globalAlpha = 1 - ease((lift - 0.46) / 0.54);
    g.beginPath();
    seam(g);
    g.bezierCurveTo(125, -292, -125, -292, -162, 0);
    g.fillStyle = cream;
    g.fill();
    g.restore();
    if (lift === 0) {
      g.beginPath();
      seam(g, unit(t / 0.52));
      g.strokeStyle = ink;
      g.lineWidth = 5;
      g.stroke();
    }
    g.restore();
  }
}
