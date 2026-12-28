import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  T,
  sin,
  min,
  max,
  line,
  text,
  dt,
} from "./system";

const smooth = (v: number) => {
  const x = min(1, max(0, v));
  return x * x * (3 - 2 * x);
};

export class BakeLoaf extends System {
  hideBodies = true;
  readonly pulse = this.w.rng() * T;
  readonly angle = 0.38 + 0.28 * this.w.rng();
  readonly bakeTime = 0.79 - 0.113 * Math.tanh(this.c.speed - 1);
  heat = 0;
  doneAt: number | null = null;
  private stage = 0;
  get coil() {
    return 0.5 + 0.5 * sin(this.pulse + T * this.a * 1.21);
  }
  get rise() {
    return smooth(this.heat / 0.92);
  }
  get crust() {
    return smooth((this.heat - 0.08) / 0.91);
  }
  get width() {
    return 132 + 4 * this.c.radius + 56 * this.rise;
  }
  get height() {
    return 27 + 1.3 * this.c.radius + (60 + 3 * this.c.radius) * this.rise;
  }
  get cuts() {
    return min(this.balls.length, 12);
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    if (this.w.tick > 0 && this.doneAt === null) {
      // The pulse changes browning rate without tying the bake to frame rate.
      this.heat = min(
        1,
        this.heat +
          (dt * (0.95 + 0.1 * this.coil)) / (this.bakeTime * this.c.duration),
      );
      if (this.heat === 1) {
        this.doneAt = this.t;
        this.cue(this.balls[0], 13, true);
        this.w.finish("DONE");
      } else if (this.heat >= (this.stage + 1) / 4) {
        this.cue(this.balls[0], this.stage * 2);
        this.stage++;
      }
    }
    this.label = this.doneAt === null ? "BAKING" : "DONE";
    for (const b of this.balls) {
      b.hidden = b.id >= this.cuts;
      b.x = (((b.id % this.cuts) + 0.5) / this.cuts - 0.5) * this.width * 1.32;
      b.y = 165 - this.height * 1.12;
      b.vx = b.vy = 0;
    }
  }
  paint(g: Pen) {
    const bg = g.createLinearGradient(0, -620, 0, 620);
    bg.addColorStop(0, "#652935");
    bg.addColorStop(1, "#10132a");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.save();
    g.scale(1, min(1, (g.canvas.height / g.canvas.width) * 0.78));
    const box = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      col: string,
    ) => {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = col;
      g.fill();
    };
    box(-320, -316, 640, 632, 48, "#2b3b5f");
    box(-290, -235, 580, 512, 32, "#542621");
    const coil = "hsl(" + (3 + 35 * this.coil) + " 98% 65%)";
    for (let i = -1; i <= 1; i++)
      line(g, 163 * i - 58, -184, 163 * i + 58, -184, coil, 18);
    for (let i = 0; i < 5; i++)
      line(g, -275, 175 + i * 17, 275, 175 + i * 17, "#466180", 7);
    g.fillStyle =
      "rgb(255 " +
      (240 - 107 * this.crust) +
      " " +
      (214 - 149 * this.crust) +
      ")";
    g.beginPath();
    g.ellipse(0, 165 - this.height, this.width, this.height, 0, 0, T);
    g.fill();
    g.fillStyle = "#ffcb47";
    const cut = min(18, (this.width * 0.45) / this.cuts);
    for (const b of this.balls) {
      if (b.hidden) continue;
      g.beginPath();
      g.ellipse(
        b.x,
        b.y,
        cut * (0.36 + 0.64 * this.rise),
        cut * (0.76 + 1.18 * this.rise),
        this.angle * (2 - 1.8 * this.rise),
        0,
        T,
      );
      g.fill();
    }
    if (this.doneAt !== null) {
      const q = smooth((this.t - this.doneAt) / (0.09 * this.c.duration));
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        for (let j = 0; j <= 18; j++) {
          const f = (q * j) / 18;
          const x =
            i * 80 +
            11 * sin(f * PI * 1.52 + this.a * 5 + this.pulse + i * 0.26);
          const y = 198 - 2 * this.height - 86 * f;
          if (!j) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokeStyle = "#fff8df";
        g.lineWidth = 5;
        g.stroke();
      }
    }
    text(g, 0, 378, this.label, "#ffcd55", 36);
    g.restore();
  }
}
