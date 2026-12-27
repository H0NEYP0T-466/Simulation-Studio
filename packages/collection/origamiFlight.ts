import type { World } from "../core";
import { System, type Pen, PI, sin, cos, disk } from "./system";
const ease = (q: number) => {
  const x = Math.max(0, Math.min(1, q));
  return x * x * (3 - 2 * x);
};
const shapes = [
  [
    [-205, -220],
    [205, -220],
    [205, 200],
    [-205, 200],
  ],
  [
    [-5, -220],
    [205, -220],
    [205, 200],
    [-205, 200],
  ],
  [
    [-5, -220],
    [205, -75],
    [205, 200],
    [-205, 200],
  ],
  [
    [-65, -220],
    [205, -70],
    [-205, 200],
    [-205, 200],
  ],
  [
    [210, 0],
    [-165, -112],
    [-65, 0],
    [-165, 112],
  ],
];
export class OrigamiFlight extends System {
  hideBodies = true;
  private last = 0;
  readonly foldEnd = 0.62 - 0.045 * (this.c.speed - 1);
  get folds() {
    return Math.min(4, (4 * this.progress) / this.foldEnd);
  }
  step() {
    const f = Math.floor(this.folds);
    if (f > this.last) {
      this.last = f;
      this.cue(this.balls[0], f + 3, true);
    }
    this.label = f < 4 ? "FOLD " + (f + 1) : "FLIGHT";
    if (this.progress >= 0.88) this.w.finish("IN FLIGHT");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -640, 0, 640);
    sky.addColorStop(0, "#3186a5");
    sky.addColorStop(1, "#e9bea2");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const [x, y] of [
      [-230, 217],
      [205, -235],
    ]) {
      disk(g, x, y, 46, "#fff6e2");
      disk(g, x + 36, y + 10, 34, "#fff6e2");
      disk(g, x - 27, y + 15, 29, "#fff6e2");
    }
    const f = this.folds,
      stage = Math.min(3, Math.floor(f)),
      mix = ease(f - stage),
      z = ease((this.progress - this.foldEnd) / 0.34);
    g.save();
    g.translate(510 * z, -220 * z);
    g.rotate((z * (0.5 + 0.5 * this.c.spread) * PI) / 2);
    const poly = (points: number[][], color: string) => {
      g.beginPath();
      for (let i = 0; i < points.length; i++) {
        const [x, y] = points[i];
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    const shape = shapes[stage].map(([x, y], i) => [
      x + (shapes[stage + 1][i][0] - x) * mix,
      y + (shapes[stage + 1][i][1] - y) * mix,
    ]);
    if (f < 4) {
      poly(shape, "#fff3d9");
      poly(
        [shape[0], shape[3], [-205 * (1 - mix), -220 * (1 - mix)]],
        "#bde8f2",
      );
    } else {
      poly(
        [
          [210, 0],
          [-165, -112],
          [-65, 0],
        ],
        "#fff3d9",
      );
      poly(
        [
          [210, 0],
          [-65, 0],
          [-165, 112],
        ],
        "#c6e2f2",
      );
    }
    g.restore();
  }
}
