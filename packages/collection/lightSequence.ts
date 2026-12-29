import { Story, ease } from "./story";
import { type Pen, T, sin, cos, hue, disk, text } from "./system";
const counts = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610];
const optics = [
  "Focus",
  "Swivel",
  "Twins",
  "Corners",
  "Petals",
  "Tumble",
  "Suns",
  "Hops",
  "Loops",
  "Lanes",
];
export class LightSequence extends Story {
  ending = "IN SYNC";
  phases = Math.min(counts.length, this.c.rounds);
  beats = Array.from({ length: this.phases }, (_, i) => i / this.phases);
  get paired() {
    return ["Twins", "Suns", "Lanes"].includes(this.c.light_path);
  }
  get population() {
    return counts[Math.max(0, this.stage - 1)] * (this.paired ? 2 : 1);
  }
  paint(g: Pen) {
    const mode = this.c.light_path,
      phase = this.q * this.phases,
      k = Math.min(this.phases - 1, Math.floor(phase)),
      t = phase - k,
      n = counts[k],
      offset = (this.c.seed * 137.508) % 360;
    g.save();
    g.lineCap = "round";
    const size = Math.min(1.15, 0.7 + 0.3 * this.c.spread);
    g.scale(size, size);
    if (optics.includes(mode)) {
      for (const side of this.paired ? [-1, 1] : [1]) {
        g.save();
        const turn = k + ease(t),
          swing = sin((turn * T) / 4);
        let a = 152,
          b = 265;
        switch (mode) {
          case "Twins":
            g.translate(side * 119, 0);
            a = 98;
            b = 218;
            break;
          case "Swivel":
            g.rotate((swing * T) / 4);
            break;
          case "Corners":
            g.translate(110 * cos((turn * T) / 4), 110 * swing);
            g.rotate((turn * T) / 4 - 0.8);
            a = 86;
            b = 155;
            break;
          case "Petals":
            g.rotate((turn * T) / 12);
            a = 75;
            break;
          case "Tumble":
            g.rotate(T / 4 + (turn * T) / 8);
            break;
          case "Suns":
            a = 110;
            b = 158;
            g.translate(0, side * 113 * Math.abs(swing));
            break;
          case "Hops":
            g.translate(0, 145 * swing);
            a = 83;
            b = 147;
            break;
          case "Loops":
            g.translate(100 * swing, 0);
            g.rotate(T / 4);
            a = 92;
            b = 160;
            break;
          case "Lanes":
            g.rotate(side * swing * 0.84);
            a = 103;
            break;
        }
        const f = Math.sqrt(b * b - a * a) * (k % 2 ? 1 : -1);
        for (
          let j = mode === "Petals" ? 5 : mode === "Loops" ? 2 : 0;
          j >= 0;
          j--
        ) {
          g.beginPath();
          g.ellipse(
            0,
            mode === "Loops" && j ? 100 * swing + (j === 1 ? 100 : -100) : 0,
            a,
            b,
            mode === "Petals" ? (j * T) / 12 : 0,
            0,
            T,
          );
          g.strokeStyle = j ? "#91bcff30" : "#b9dfffaa";
          g.lineWidth = 2;
          g.stroke();
        }
        for (let i = 0; i < n; i++) {
          const angle = T * (i / n + this.variant * 0.34 + k * 0.163),
            x = a * cos(angle),
            y = b * sin(angle);
          // Elliptical reflection has constant optical path length 2b.
          const hit = Math.hypot(x, y + f) / (2 * b);
          const point = (u: number) => {
            if (u < hit) g.lineTo((x * u) / hit, -f + ((y + f) * u) / hit);
            else {
              const v = (1 - u) / (1 - hit);
              g.lineTo(x * v, f + (y - f) * v);
            }
          };
          const start = Math.max(0, t - 0.18),
            color = hue(offset + (i * 360) / n);
          g.beginPath();
          point(start);
          if (start < hit && hit < t) point(hit);
          point(t);
          g.strokeStyle = color;
          g.lineWidth = n < 30 ? 5 : 2;
          g.globalAlpha = 1 - ease((t - 0.88) / 0.12);
          g.stroke();
        }
        g.globalAlpha = 1;
        disk(g, 0, -f, 5, "white");
        disk(g, 0, f, 5 + 9 * ease((t - 0.9) * 10), "white");
        g.restore();
      }
    } else {
      const scale =
        1 - ease((t - 0.72) / 0.28) * (k >= this.phases - 2 ? 1 : 0);
      const expand = k === this.phases - 1 && k > 0 ? ease(t * 4) : 1;
      g.scale(scale * expand, scale * expand);
      for (let i = 0; i < n; i++) {
        g.beginPath();
        for (let j = 0; j <= 8; j++) {
          const u =
              (i / n + phase * 0.35 + this.variant * 0.5 - j * 0.003 + 2) % 1,
            r = T * u,
            x = cos(r),
            y = sin(r);
          // Avoid a chord across the discontinuity of an open path.
          if (
            j > 0 &&
            ((u >= 0.997 &&
              (mode === "Spiral" || mode === "Tide" || mode === "Braid")) ||
              (mode === "Rings" &&
                Math.floor(6 * u) !== Math.floor(6 * (u + 0.003))))
          )
            break;
          switch (mode) {
            case "Heart":
              g.lineTo(
                235 * y ** 3,
                14 * (-13 * x + 5 * cos(2 * r) + 2 * cos(3 * r) + cos(4 * r)),
              );
              break;
            case "Braid":
              g.lineTo(510 * (u - 0.5), 125 * sin(3 * r + sidePhase(i, phase)));
              break;
            case "Star": {
              const v = 10 * u,
                h = Math.floor(v);
              const a = (T * h) / 10,
                d = h % 2 ? 111 : 260,
                b = a + T / 10,
                e = h % 2 ? 260 : 111;
              g.lineTo(
                d * sin(a) * (1 - v + h) + e * sin(b) * (v - h),
                -d * cos(a) * (1 - v + h) - e * cos(b) * (v - h),
              );
              break;
            }
            case "Spiral":
              g.lineTo(258 * u * cos(4 * r), 258 * u * sin(4 * r));
              break;
            case "Square": {
              const d =
                215 /
                (Math.abs(x) ** (3 + 2 * sin(phase)) +
                  Math.abs(y) ** (3 + 2 * sin(phase))) **
                  (1 / (3 + 2 * sin(phase)));
              g.lineTo(d * x, d * y);
              break;
            }
            case "Waves":
              g.lineTo(253 * x, 145 * sin(7 * r + phase + (i % 5)));
              break;
            case "Rose":
              g.lineTo(255 * x * cos(2 * r), 255 * y * cos(2 * r));
              break;
            case "Tide":
              g.lineTo(510 * (u - 0.5), 134 * cos(2 * r) * cos(phase));
              break;
            case "Rings": {
              const d = 34 + 40 * Math.floor(6 * u);
              g.lineTo(d * cos(6 * r), d * sin(6 * r));
              break;
            }
            case "Knot":
              g.lineTo(232 * sin(3 * r + phase), 224 * sin(4 * r));
          }
        }
        g.strokeStyle = hue(offset + (360 * i) / n);
        g.lineWidth = n < 30 ? 8 : 4;
        g.stroke();
      }
    }
    g.restore();
    if (this.q === 1 && !optics.includes(mode)) disk(g, 0, 0, 12, "white");
    text(g, 0, 346, String(this.population), "white", 40);
  }
}
function sidePhase(i: number, t: number) {
  return i % 2 ? t : Math.PI + t;
}
