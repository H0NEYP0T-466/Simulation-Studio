import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  sin,
  cos,
  min,
  max,
  floor,
  hypot,
  disk,
  line,
  ring,
} from "./system";

const steel = "#44c8ff";
const gold = "#ffbf38";
const seat = 210;
function smooth(t: number) {
  const u = min(1, max(0, t));
  return u * u * (3 - 2 * u);
}

const masks = {
  Cat: [
    "00100000100",
    "01110001110",
    "01111111110",
    "01111111110",
    "11001110011",
    "11001110011",
    "11111111111",
    "01111111110",
    "00111111100",
    "00011111000",
  ],
  Heart: [
    "00110001100",
    "01111011110",
    "11111111111",
    "11111111111",
    "11111111111",
    "01111111110",
    "00111111100",
    "00011111000",
    "00001110000",
    "00000100000",
  ],
};
export class Repair extends System {
  hideBodies = true;
  readonly missing: number;
  readonly spin: number;
  readonly sweep: number;
  readonly approach: number;
  seatedAt: number | null = null;
  angle = 0;
  toothAngle = 0;
  private approachCue = false;
  constructor(w: World) {
    super(w);
    this.missing = floor(w.rng() * this.c.tiles);
    this.spin = 0.54 + w.rng() * 0.12;
    this.sweep = 0.05 + w.rng() * 0.45;
    this.approach = 0.76 + w.rng() * 0.06;
    this.step();
  }

  get pixel() {
    return {
      x: ((this.c.seed % 3) - 1) * 48,
      y: ((this.c.seed % 2) + 0.5) * 48,
    };
  }
  chase() {
    const b = this.balls[0],
      u = min(1, this.progress / (0.86 - 0.055 * Math.tanh(this.c.speed - 1)));
    const a = -T * 0.37 + u * T * 0.83;
    const r = 351 * (1 - smooth((u - 0.63) / 0.37));
    b.x = r * cos(a) + this.pixel.x * (1 - r / 351);
    b.y = r * sin(a) + this.pixel.y * (1 - r / 351);
    b.vx = b.vy = 0;
    this.label = "ONE MISSING PIXEL";
    if (u === 1 && this.seatedAt === null) {
      this.seatedAt = this.t;
      this.cue(b, 12, true);
      this.w.finish("COMPLETE", true, b);
    }
  }
  step() {
    if (this.c.repair_shape !== "Gear") return this.chase();
    const { c } = this;
    const tooth = this.balls[0];
    this.angle = this.a * this.spin;
    const gap = this.angle + (T * this.missing) / c.tiles;
    const q = min(1, this.progress / this.approach);
    // Approach from outside the rim, then slide radially into the moving
    // socket. Stop the relative rotation before entering the tooth band.
    const offset = this.sweep * (1 - smooth(q / 0.79));
    if (!this.approachCue && q >= 0.48) {
      this.approachCue = true;
      this.cue(tooth, 5);
    }
    this.toothAngle = gap + offset;
    const radius =
      seat + 92 * (1 - smooth((q - 0.8) / 0.2)) + 74 * (1 - smooth(q / 0.58));
    tooth.x = radius * cos(this.toothAngle);
    tooth.y = radius * sin(this.toothAngle);
    tooth.vx = tooth.vy = 0;
    if (
      this.seatedAt === null &&
      hypot(tooth.x - seat * cos(gap), tooth.y - seat * sin(gap)) < 0.001
    ) {
      this.seatedAt = this.t;
      this.cue(tooth, 12, true);
      this.w.finish(c.tiles + " / " + c.tiles + " TEETH", true, tooth);
    }
    this.label = c.tiles - Number(this.seatedAt === null) + " / " + c.tiles;
  }

  paint(g: Pen) {
    const shape = this.c.repair_shape;
    if (shape === "Cat" || shape === "Heart") {
      masks[shape].forEach((row, j) => {
        g.fillStyle =
          shape === "Cat"
            ? "hsl(" + (20 + 2.6 * j) + " 96% 60%)"
            : "hsl(" + (331 + j * 3) + " 90% 64%)";
        for (let i = 0; i < row.length; i++) {
          const x = (i - 5) * 48,
            y = (j - 4.5) * 48;
          if (row[i] === "1" && (x !== this.pixel.x || y !== this.pixel.y))
            g.fillRect(x - 22, y - 22, 44, 44);
        }
      });
      const b = this.balls[0];
      g.fillStyle = shape === "Cat" ? "#ff4279" : "#fff1a9";
      g.fillRect(b.x - 22, b.y - 22, 44, 44);
      return;
    }
    const n = this.c.tiles,
      half = min(35, (seat * PI * 0.63) / n);
    const tooth = (a: number, x: number, y: number, color: string) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(-27, -half);
      g.lineTo(25, -half * 0.77);
      g.lineTo(25, half * 0.77);
      g.lineTo(-27, half);
      g.closePath();
      g.fillStyle = color;
      g.fill();
      g.restore();
    };
    for (let i = 0; i < n; i++) {
      if (i === this.missing) continue;
      const a = this.angle + (T * i) / n;
      tooth(a, seat * cos(a), seat * sin(a), steel);
    }
    for (let i = 0; i < 8; i++) {
      const a = this.angle + (T * i) / 8;
      line(g, 0, 0, 133 * cos(a), 133 * sin(a), "#286593", 5);
    }
    ring(g, 0, 0, 130, "#286593", 7);
    ring(g, 0, 0, 163, steel, 46);
    disk(g, 0, 0, 61, steel);
    disk(g, 0, 0, 31, "#101a33");
    const b = this.balls[0];
    tooth(this.toothAngle, b.x, b.y, gold);
    if (this.seatedAt !== null) {
      const u = (this.t - this.seatedAt) / 0.55;
      if (u < 1) {
        const origin =
          this.seatedAt * this.c.speed * this.spin + (T * this.missing) / n;
        for (let i = 0; i < 18; i++) {
          const a = (T * i) / 18 + origin;
          const d = 26 + u * (58 + 29 * sin(i * 5));
          const x = seat * cos(origin) + d * cos(a),
            y = seat * sin(origin) + d * sin(a) + u * u * 43;
          line(
            g,
            x,
            y,
            x + 10 * cos(a),
            y + 10 * sin(a),
            i % 2 ? gold : "#fff7be",
            4 * (1 - u),
          );
        }
      }
    }
  }
}
