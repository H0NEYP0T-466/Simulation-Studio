import { type Pen, line, disk, ring, sin, cos, T, PI, min } from "./system";
import { Story, box, sky, poly, oval, ease, unit } from "./story";
export class PlanetLayers extends Story {
  ending = "PLANET BUILT";
  beats = [0.13, 0.26, 0.39, 0.52, 0.65, 0.79, 0.94];
  paint(g: Pen) {
    const q = this.q,
      colors = [
        "#ffef6e",
        "#ffa331",
        "#f86737",
        "#944120",
        "#395f93",
        "#34beff",
      ];
    for (let i = 0; i < 80; i++)
      disk(
        g,
        388 * cos(i * 2.7 + this.variant),
        ((i * 13) % 820) - 410,
        1 + (i % 3),
        "#cee0ff",
      );
    for (const [i, c] of colors.entries()) {
      const v = unit(q * 7.8 - i);
      if (!v) continue;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 58 + i * 39, 0, T * v);
      g.fillStyle = c;
      g.fill();
    }
    if (q > 0.75) {
      g.save();
      g.beginPath();
      g.arc(0, 0, 253, 0, T);
      g.clip();
      g.globalAlpha = ease((q - 0.75) * 6);
      for (let i = 0; i < this.c.arms; i++) {
        const x = 225 * sin(i * 5 + this.variant),
          y = 175 * cos(3.7 * i);
        oval(g, x, y, 61, 104, "#48d889", i);
        if (q > 0.85)
          for (let j = -1; j <= 1; j++)
            disk(g, x + j * 23, y + 17 * Math.abs(j), 20, "white");
      }
      g.restore();
      ring(g, 0, 0, 285, "#b8e8ff", 3, -PI, T * ease((q - 0.8) * 5) - PI);
    }
  }
}
export class Balloon extends Story {
  ending = "AIR RELEASED";
  beats = [0.17, 0.38, 0.55, 0.63, 0.76, 0.88];
  paint(g: Pen) {
    sky(g, "#ef8e7a", "#ffcc8d");
    box(g, -720, 205, 1440, 57, "#2d7182");
    const q = this.q,
      f = unit((q - 0.53) / 0.47),
      r = 78 + 125 * ease(q * 2) - 165 * f;
    const x = (this.variant + 1) * 12 + 242 * this.c.spread * sin(f * 13),
      y = 105 - r + f * 105 - 335 * Math.abs(sin(f * 8));
    g.save();
    g.translate(x, y);
    g.rotate(0.46 * sin(11 * f));
    g.beginPath();
    g.moveTo(0, r);
    g.bezierCurveTo(83, r + 52, -92, r + 78, 0, r + 130);
    g.strokeStyle = "white";
    g.lineWidth = 4;
    g.stroke();
    oval(g, 0, 0, r * 0.87, r, "#fa3959");
    poly(g, "#dc3553", -10, r + 9, 0, r - 8, 10, r + 9);
    oval(g, -0.32 * r, -0.58 * r, 0.17 * r, 0.086 * r, "#ffd4da", -0.7);
    g.restore();
  }
}
export class Noodle extends Story {
  ending = "DINNER IS READY";
  beats = [0.1, 0.24, 0.4, 0.58, 0.82];
  paint(g: Pen) {
    sky(g, "#8a312b", "#ffb255");
    oval(g, 0, 151, 252, 131, "#fff1c6");
    oval(g, 0, 135, 251, 63, "white");
    oval(g, 0, 135, 223, 46, "#ff7831");
    for (let i = 0; i < 7; i++)
      disk(g, 190 * cos(i * 2.5), 135 + 28 * sin(i * 2.5), 11, "#5ab573");
    const q = ease(this.q),
      x = 91 * q,
      y = 115 - 411 * q;
    for (let i = 0; i < 2; i++)
      line(g, x, y, 330, y - 36 - i * 58, "#391924", 13);
    g.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const pt = (t: number) =>
        x + q * 47 * sin(T * t * this.c.rounds + this.variant * t);
      line(
        g,
        pt(i / 70),
        y + ((148 - y) * i) / 70,
        pt((i + 1) / 70),
        y + ((148 - y) * (i + 1)) / 70,
        "#ffca42",
        21,
      );
    }
    disk(g, -208, 260, 61, "#ffca46");
    for (let j = -1; j <= 1; j++) disk(g, -208 + j * 32, 199, 34, "white");
    for (const s of [-1, 1]) disk(g, -208 + s * 20, 255, 6, "#39211a");
    ring(g, -208, 267, 16, "#39211a", 5, 0, PI);
  }
}
export class CrabShelter extends Story {
  ending = "SAFE UNDER COVER";
  beats = [0.15, 0.34, 0.48, 0.62, 0.73];
  get slot() {
    return this.c.seed % this.c.arms;
  }
  paint(g: Pen) {
    sky(g, "#ffdf91", "#e89757");
    const n = this.c.arms,
      p = 610 / n;
    const q = this.q,
      f = ease((q - 0.46) * 4);
    const x = (this.slot - (n - 1) / 2) * p * f + 209 * sin(q * 10) * (1 - f),
      y = 152 - 123 * f;
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        line(
          g,
          x + s * 30,
          y + j * 7,
          x + s * 68,
          y + 16 + j * 14 + 9 * sin(this.a * 12 + j),
          "#d84742",
          6,
        );
      disk(g, x + s * 52, y - 32, 20, "#ff4958");
      disk(g, x + s * 17, y - 23, 11, "white");
      disk(g, x + s * 17, y - 23, 5, "#402d46");
    }
    oval(g, x, y, 45, 25, "#ff5254");
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * p,
        r = min(83, p * 0.44),
        v = 40 + (i === this.slot ? 32 * f : 0);
      for (let j = 0; j <= 6; j++)
        oval(
          g,
          u + r * 0.6 * cos((j * PI) / 6),
          v - r * 0.34 * sin((j * PI) / 6),
          r * 0.37,
          r * 0.55,
          ["#ff90ab", "#9771ee", "#fff1cf"][i % 3],
        );
      box(g, u - r, v, r * 2, r * 0.6, "#f5b86a");
    }
    g.fillStyle = "#47bcfd";
    g.beginPath();
    g.moveTo(-720, 900);
    for (let j = -720; j <= 720; j += 15)
      g.lineTo(
        j,
        460 - 650 * ease((q - 0.72) / 0.28) + 19 * sin(this.a * 4 + j * 0.022),
      );
    g.lineTo(720, 900);
    g.fill();
  }
}
