import type { World } from "../core";
import { System, type Pen, T, cos, sin, disk, line } from "./system";

function ease(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}
const mouthY = 169;
export class FrogCatch extends System {
  hideBodies = true;
  round = -1;
  phase = 0;
  tongue = 0;
  caught = false;
  swallowed = false;
  private tracked = false;
  constructor(w: World) {
    super(w);
    this.step();
  }
  flight(p: number) {
    const a =
      p * (1.8 + 0.17 * Math.tanh(this.c.speed - 1)) * T +
      this.variant * 0.5 +
      this.round * 2;
    return {
      x: 258 * this.c.spread * sin(a),
      y: -211 + 84 * cos(a * 1.05) + 20 * this.variant,
    };
  }
  step() {
    const q = Math.min(0.999999, this.progress) * this.c.rounds;
    const b = this.balls[0];
    if (this.round !== Math.floor(q)) {
      this.round = Math.floor(q);
      this.tracked = this.caught = this.swallowed = b.hidden = false;
    }
    this.phase = q - this.round;
    const f = this.phase;
    if (!this.tracked && f >= 0.32) {
      this.tracked = true;
      this.cue(b, 2);
    }
    const target = this.flight(Math.min(f, 0.7));
    this.tongue = ease((f - 0.63) / 0.07) * (1 - ease((f - 0.7) / 0.115));
    if (f >= 0.7 && !this.caught) {
      this.caught = true;
      this.cue(b, 4);
    }
    const extension = this.caught ? this.tongue : 1;
    b.x = target.x * extension;
    b.y = mouthY + (target.y - mouthY) * extension;
    b.vx = b.vy = 0;
    if (f >= 0.815 && !this.swallowed) {
      this.swallowed = b.hidden = true;
      this.cue(b, 10, true);
      if (this.round === this.c.rounds - 1) this.w.finish("FLY CAUGHT");
    }
    this.label = this.swallowed ? "GULP" : this.caught ? "CAUGHT" : "TRACKING";
  }
  paint(g: Pen) {
    const b = this.balls[0],
      sky = g.createLinearGradient(0, -550, 0, 540);
    sky.addColorStop(0, "#134756");
    sky.addColorStop(1, "#47ac93");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    const oval = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
      a = 0,
    ) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, y, w, h, a, 0, T);
      g.fill();
    };
    for (let i = -6; i <= 6; i++) {
      const x = i * 134 + 7 * sin(this.a + i),
        y = 273 + 61 * cos(i * 2.7);
      oval(x, y, 100, 39, "#176356");
      oval(x, y - 8, 99, 37, "#247b65");
    }
    oval(0, 257, 239, 77, "#135e59");
    oval(0, 248, 239, 77, "#3dd8a4");
    for (const side of [-1, 1]) {
      oval(side * 124, 202, 53, 38, "#66b635");
      for (let i = 0; i < 3; i++)
        oval(side * (97 + 23 * i), 229 - 4 * i, 12, 19, "#91db46", side * 0.35);
    }
    oval(0, 149, 154, 101, "#93df48");
    oval(0, 199, 90, 44 + 9 * sin(this.a * 2), "#d6ee83");
    for (const side of [-1, 1]) {
      const x = side * 86,
        y = 61;
      disk(g, x, y, 55, "#5ccc73");
      disk(g, x, y, 44, "#fff9d9");
      const a = Math.atan2(b.y - y, b.x - x);
      const gaze = this.swallowed ? -Math.PI / 2 : a;
      disk(g, x + 16 * cos(gaze), y + 16 * sin(gaze), 23, "#141834");
      disk(g, x + 16 * cos(gaze) - 7, y + 16 * sin(gaze) - 7, 6, "white");
      oval(x + side * 16, 153, 21, 10, "#ffa271");
      disk(g, side * 17, 132, 4, "#438d44");
    }
    g.beginPath();
    g.moveTo(-73, 159);
    g.quadraticCurveTo(0, 217, 73, 159);
    g.closePath();
    g.fillStyle = "#17152c";
    g.fill();
    if (this.tongue > 0) {
      const target = this.flight(0.7);
      const x = target.x * this.tongue,
        y = mouthY + (target.y - mouthY) * this.tongue;
      line(g, 0, mouthY, x, y, "#ff80a8", 15);
      disk(g, x, y, 12, "#ff9cbc");
    }
    if (!b.hidden) {
      const flap = sin(this.t * 43);
      for (const side of [-1, 1])
        oval(
          b.x + side * 18,
          b.y - 14,
          11,
          22,
          "#fff9da",
          side * (0.85 + 0.54 * flap),
        );
      disk(g, b.x, b.y, 15, "#13152d");
      disk(g, b.x - 5, b.y - 6, 4, "#9391b8");
    } else {
      const p = Math.min(1, (this.phase - 0.815) / 0.17);
      for (let i = 0; i < 21; i++) {
        const a = i * 2.4;
        disk(
          g,
          p * 107 * cos(a),
          mouthY + p * 103 * sin(a) + 25 * p * p,
          5 * (1 - p),
          "#fff4ad",
        );
      }
    }
  }
}
