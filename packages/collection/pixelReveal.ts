import type { World } from "../core";
import { System, type Pen, PI, T, cos, sin, min, max, text } from "./system";

// Five columns per glyph, top row in the least significant bit. Geometry is
// available in headless preflight without rasterizing or loading a font.
const letters: Record<string, number[]> = {
  A: [126, 9, 9, 9, 126],
  B: [127, 73, 73, 73, 54],
  C: [62, 65, 65, 65, 34],
  D: [127, 65, 65, 34, 28],
  E: [127, 73, 73, 73, 65],
  F: [127, 9, 9, 9, 1],
  G: [62, 65, 73, 73, 122],
  H: [127, 8, 8, 8, 127],
  I: [65, 65, 127, 65, 65],
  J: [32, 64, 65, 63, 1],
  K: [127, 8, 20, 34, 65],
  L: [127, 64, 64, 64, 64],
  M: [127, 2, 4, 2, 127],
  N: [127, 2, 12, 16, 127],
  O: [62, 65, 65, 65, 62],
  P: [127, 9, 9, 9, 6],
  Q: [62, 65, 81, 33, 94],
  R: [127, 9, 25, 41, 70],
  S: [38, 73, 73, 73, 50],
  T: [1, 1, 127, 1, 1],
  U: [63, 64, 64, 64, 63],
  V: [31, 32, 64, 32, 31],
  W: [63, 64, 48, 64, 63],
  X: [99, 20, 8, 20, 99],
  Y: [3, 4, 120, 4, 3],
  Z: [97, 81, 73, 69, 67],
  0: [62, 81, 73, 69, 62],
  1: [0, 66, 127, 64, 0],
  2: [98, 81, 73, 73, 70],
  3: [34, 65, 73, 73, 54],
  4: [24, 20, 18, 127, 16],
  5: [39, 69, 69, 69, 57],
  6: [62, 73, 73, 73, 48],
  7: [1, 113, 9, 5, 3],
  8: [54, 73, 73, 73, 54],
  9: [6, 73, 73, 73, 62],
  " ": [0, 0, 0, 0, 0],
  "?": [2, 1, 89, 9, 6],
  "!": [0, 0, 95, 0, 0],
};
const words = [
  "HELLO",
  "DREAM",
  "WAVE",
  "LIGHT",
  "SPACE",
  "MAGIC",
  "HAPPY",
  "FOCUS",
  "PIXEL",
  "SMILE",
  "SHINE",
  "WORLD",
];
const colors = ["#31dafa", "#7569fa", "#f339da", "#fe4154", "#ffda32"];
export class PixelReveal extends System {
  hideBodies = true;
  readonly word =
    this.c.inscription
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9 !?]/gu, "?") || words[this.c.seed % words.length];
  readonly cell = min(38, 582 / (this.word.length * 6 - 1));
  readonly lockTime = 0.84 - 0.06 * Math.tanh(this.c.speed - 1);
  readonly points: { x: number; y: number; z: number; color: string }[] = [];
  private ticks = 0;
  constructor(w: World) {
    super(w);
    Array.from(this.word).forEach((ch, i) => {
      const glyph = letters[ch] ?? letters["?"];
      const color = colors[Math.round((i * 4) / max(1, this.word.length - 1))];
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 7; k++)
          if (glyph[j] & (1 << k)) {
            for (const dx of [-0.25, 0.25])
              for (const dy of [-0.25, 0.25]) {
                this.points.push({
                  x:
                    (6 * i + j + dx - (this.word.length * 6 - 2) / 2) *
                    this.cell,
                  y: (k + dy - 3) * this.cell * 1.23,
                  z: 320 * (this.w.rng() - 0.5),
                  color,
                });
              }
          }
    });
    this.step();
  }
  get focus() {
    return min(1, this.progress / this.lockTime);
  }
  step() {
    const tick = Math.floor(this.focus * this.c.rounds * 2);
    if (tick > this.ticks) {
      this.ticks = tick;
      this.cue(this.balls[0], 4 + (tick % 10), this.focus === 1);
    }
    this.label = this.focus === 1 ? "IN FOCUS" : "ROTATING";
    if (this.focus === 1) this.w.finish(this.word);
  }
  get rotation() {
    const p = 1 - this.focus;
    return {
      yaw: p * (PI + (this.c.rounds - 1) * T),
      pitch: p * PI * 0.86,
      roll: 0.52 * sin(p * PI * 1.35),
      depth: min(1, p * 4),
    };
  }
  paint(g: Pen) {
    const bg = g.createLinearGradient(0, -620, 0, 620);
    bg.addColorStop(0, "#111127");
    bg.addColorStop(1, "#1a304e");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    const { yaw, pitch, roll, depth } = this.rotation,
      cy = cos(yaw),
      sy = sin(yaw),
      cp = cos(pitch),
      sp = sin(pitch);
    g.save();
    g.scale(1 - depth * 0.14, 1 - depth * 0.14);
    g.rotate(roll);
    for (const point of this.points) {
      const z = point.z * depth;
      const x = cy * point.x + sy * z,
        v = cy * z - sy * point.x;
      const y = cp * point.y - sp * v,
        d = cp * v + sp * point.y;
      const scale = 1000 / (1000 - d);
      const size = this.cell * scale * (0.53 - 0.13 * depth);
      g.fillStyle = point.color;
      g.fillRect(
        x * scale - size / 2,
        y * scale - size * 0.615,
        size,
        size * 1.23,
      );
    }
    g.restore();
    text(g, 0, 310, this.label, "#42cfff", 25);
  }
}
