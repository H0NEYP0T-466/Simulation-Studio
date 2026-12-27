import type { World } from "../core";
import { System, type Pen, T, sin, cos, disk, ring } from "./system";

export class Penguins extends System {
  hideBodies = true;
  columns = this.c.rows + 2;
  total = this.c.rows * this.columns;
  marked = (17 * this.c.seed + 4) % this.total;
  spacing = 680 / this.columns;
  constructor(w: World) {
    super(w);
    this.step();
  }
  get revealed() {
    return this.progress >= 0.8;
  }
  position(i: number) {
    const col = i % this.columns,
      row = Math.floor(i / this.columns);
    return {
      x:
        this.spacing *
        (col - (this.columns - 1) / 2 + 0.075 * sin(this.a * 3.1 + row * 1.7)),
      y:
        this.spacing *
        (1.26 * (row - (this.c.rows - 1) / 2) +
          0.064 * cos(col + 0.3 * row + this.a * 2.35)),
    };
  }
  step() {
    const b = this.balls[0];
    Object.assign(b, this.position(this.marked), { vx: 0, vy: 0 });
    this.label = "SPOT THE IMPOSTER";
    if (this.revealed && !b.level) {
      b.level = 1;
      const row = Math.floor(this.marked / this.columns) + 1,
        col = (this.marked % this.columns) + 1;
      this.cue(b, 8, true);
      this.w.finish("ROW " + row + "  COLUMN " + col);
    }
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -550, 0, 550);
    sky.addColorStop(0, "#70b7e9");
    sky.addColorStop(1, "#fff3d5");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    function oval(x: number, y: number, w: number, h: number, color: string) {
      g.beginPath();
      g.ellipse(x, y, w, h, 0, 0, T);
      g.fillStyle = color;
      g.fill();
    }
    for (let i = 0; i < this.total; i++) {
      const p = this.position(i),
        size = this.spacing / 100;
      g.save();
      g.translate(p.x, p.y);
      g.scale(i === this.marked ? -size : size, size);
      oval(0, 46, 36, 7, "#24517726");
      for (const side of [-1, 1]) oval(17 * side, 43, 15, 7, "#ff873b");
      oval(0, 0, 34, 50, "#10152d");
      oval(6, 11, 26, 30, "#fff7df");
      disk(g, 14, -20, 9, "#fff7df");
      disk(g, 17, -21, 4, "#161c38");
      g.fillStyle = "#ffbd32";
      g.beginPath();
      g.moveTo(28, -20);
      g.lineTo(47, -14);
      g.lineTo(28, -7);
      g.closePath();
      g.fill();
      g.restore();
    }
    if (this.revealed) {
      const p = this.position(this.marked);
      ring(g, p.x, p.y, this.spacing * 0.565, "#fc455e", this.spacing * 0.06);
    }
  }
}
