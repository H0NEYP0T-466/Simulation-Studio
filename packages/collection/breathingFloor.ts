import type { World } from "../core";
import { System, type Pen, PI, T, cos, sin } from "./system";

export class BreathingFloor extends System {
  hideBodies = true;
  columns = Math.round(this.c.rows * 1.6);
  playTime =
    this.c.duration - (this.finite ? Math.min(0.45, this.c.duration * 0.1) : 0);
  completed = 0;
  phase = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  // A traveling displacement crosses the fabric perpendicular to the
  // viewer. Project it onto the vertical axis, then rock the entire sheet.
  point(u: number, v: number) {
    const wave = PI * (1.28 + 0.12 * this.variant) * v - this.phase;
    const height = (108 + 12 * this.variant) * cos(PI * u) * cos(wave);
    const x = 360 * u + 21 * sin(this.phase) * sin(PI * v);
    const y = 303 * v - height;
    const tilt = 0.13 * sin(this.phase + 0.18 * this.variant);
    return {
      x: x * cos(tilt) - y * sin(tilt),
      y: x * sin(tilt) + y * cos(tilt),
    };
  }
  step() {
    const cycles = Math.min(1, this.t / this.playTime) * this.c.rounds;
    this.phase = T * cycles;
    const b = this.balls[0];
    Object.assign(b, this.point(0, 0), { vx: 0, vy: 0 });
    if (Math.floor(cycles) > this.completed) {
      this.completed++;
      this.cue(b, 6, true);
    }
    this.label = this.completed + " / " + this.c.rounds + " WAVES";
    if (this.completed === this.c.rounds) this.w.finish("FULL CYCLE");
  }
  paint(g: Pen) {
    const rows = this.c.rows,
      cols = this.columns;
    // Share vertices across adjacent checks. Small strips let the near
    // side of each fold cover the far side without gaps or self-crossing quads.
    const divisions = 5;
    const row = (j: number) =>
      Array.from({ length: cols + 1 }, (_, i) =>
        this.point((2 * i) / cols - 1, (2 * j) / (rows * divisions) - 1),
      );
    let back = row(0);
    g.save();
    g.lineJoin = "round";
    g.lineWidth = 1.25;
    for (let j = 0; j < rows * divisions; j++) {
      const front = row(j + 1);
      const r = Math.floor(j / divisions);
      const color =
        "hsl(" +
        (199 + (63 * r) / (rows - 1)) +
        " 93% " +
        (62 + (9 * r) / (rows - 1)) +
        "%)";
      for (let i = 0; i < cols; i++) {
        g.beginPath();
        g.moveTo(back[i].x, back[i].y);
        g.lineTo(back[i + 1].x, back[i + 1].y);
        g.lineTo(front[i + 1].x, front[i + 1].y);
        g.lineTo(front[i].x, front[i].y);
        g.closePath();
        g.strokeStyle = g.fillStyle = (i + r) % 2 ? color : "#fff5d9";
        g.fill();
        g.stroke();
      }
      back = front;
    }
    g.restore();
  }
}
