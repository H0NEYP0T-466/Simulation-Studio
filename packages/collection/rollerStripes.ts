import type { World } from "../core";
import { System, type Pen, min, max, line } from "./system";

const colors = [
  "#ff4862",
  "#ff8431",
  "#ffc136",
  "#32dba1",
  "#39bbfa",
  "#a767fa",
];
export class RollerStripes extends System {
  hideBodies = true;
  completed = 0;
  readonly shift = this.w.rng() * 12 - 6;
  readonly lead = this.w.rng() < 0.5 ? -1 : 1;
  readonly half = 300 + this.c.tiles * 5;
  readonly finishAt = min(0.94, 0.91 - 0.12 * Math.tanh(this.c.speed - 1));
  get strokes() {
    return this.balls.length * min(1, this.progress / this.finishAt);
  }
  get width() {
    return 720 / this.balls.length;
  }
  color(i: number) {
    if (this.balls.length === 6) return colors[i];
    return (
      "hsl(" +
      ((350 + (i * 280) / max(1, this.balls.length - 1) + this.shift) % 360) +
      " 90% 61%)"
    );
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const q = this.strokes;
    for (const b of this.balls) {
      const direction = this.lead * (b.id % 2 ? -1 : 1);
      const fraction = min(1, max(0, q - b.id));
      b.x = (b.id + 0.5) * this.width - 360;
      b.y = direction * this.half * (2 * fraction - 1);
      b.vx = b.vy = 0;
    }
    while (this.completed < Math.floor(q)) {
      const i = this.completed++;
      this.cue(this.balls[i], 4 + (i % 9), true);
    }
    this.label = this.completed + " / " + this.balls.length + " STRIPES";
    if (this.completed === this.balls.length) this.w.finish("CANVAS COVERED");
  }
  paint(g: Pen) {
    const bg = g.createLinearGradient(0, -620, 0, 610);
    bg.addColorStop(0, "#67477f");
    bg.addColorStop(1, "#243957");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.save();
    g.scale(1, min(1, (g.canvas.height / g.canvas.width) * 0.67));
    const card = 171 + this.c.tiles * 6;
    g.fillStyle = "#18172d";
    g.fillRect(-card - 6, -card - 6, card * 2 + 12, card * 2 + 12);
    g.fillStyle = "#fff4d8";
    g.fillRect(-card, -card, card * 2, card * 2);
    const width = this.width;
    for (const b of this.balls) {
      if (b.id > this.completed) break;
      const dir = this.lead * (b.id % 2 ? -1 : 1);
      g.fillStyle = this.color(b.id);
      g.fillRect(
        b.x - width / 2 - 0.5,
        -dir * this.half,
        width + 1,
        b.y + dir * this.half,
      );
    }
    if (this.completed < this.balls.length) {
      const b = this.balls[this.completed],
        r = this.c.radius * 2;
      g.translate(b.x, b.y);
      g.scale(1, this.lead * (b.id % 2 ? -1 : 1));
      line(g, 0, -r, 0, -3 * r, "#12162b", 10);
      line(g, 0, -2 * r, 0, -4 * r, "#ffd240", 20);
      g.fillStyle = this.color(b.id);
      g.strokeStyle = "#17162d";
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(-width * 0.56, -r, width * 1.12, r * 2, 9);
      g.fill();
      g.stroke();
      g.fillStyle = "#ffffff55";
      g.fill();
    }
    g.restore();
  }
}
