import type { World } from "../core";
import {
  System,
  dt,
  sin,
  cos,
  min,
  max,
  abs,
  line,
  disk,
  hue,
  type Pen,
} from "./system";

// Work in course coordinates. Only the projected ball and nearby gates enter the view.
export class GateDrop extends System {
  depth = 0;
  camera = 0;
  pitch = 210;
  passed = 0;
  phase: number[];
  constructor(w: World) {
    super(w);
    this.phase = Array.from(
      { length: this.c.rows },
      () => w.rng() * Math.PI * 2,
    );
    Object.assign(this.balls[0], { x: this.variant * 105, y: 0, vx: 0, vy: 0 });
    this.label = this.c.rows + " GATES LEFT";
  }
  gate(i: number) {
    const gap = this.c.gap * 0.5 + 13,
      amplitude = 290 - gap;
    const q = this.phase[i] + this.a * (i % 2 ? 1 : -1);
    return {
      x: amplitude * sin(q),
      y: (i + 1) * this.pitch,
      gap,
      v: amplitude * cos(q) * this.c.speed * (i % 2 ? 1 : -1),
    };
  }
  step() {
    const { c, w } = this,
      b = this.balls[0];
    if (w.result) {
      // Carry the marble past the checks while the result is visible.
      this.depth = min(
        this.depth + dt * max(260, b.vy),
        c.rows * this.pitch + 114,
      );
      this.camera += (c.rows * this.pitch - 146 - this.camera) * dt * 8;
      b.y = this.depth - this.camera;
      return;
    }
    const gate = this.gate(this.passed),
      clearance = c.radius + 5;
    // The assist follows the moving opening more closely after a missed pass.
    const late = (this.progress * c.rows) / 0.81 - this.passed;
    const gain = late < 0.63 ? 1.5 : 13;
    const target = (gate.x - b.x) * gain + gate.v;
    b.vx += (target - b.vx) * min(1, dt * gain * 2);
    b.x += b.vx * dt;
    if (abs(b.x) > 300 - c.radius) {
      b.x = Math.sign(b.x) * (300 - c.radius);
      b.vx *= -0.42;
    }
    const pace = (dt * c.rows * 1.15) / c.duration;
    b.vy += c.gravity * pace;
    this.depth += b.vy * pace;
    if (this.depth >= gate.y - clearance) {
      if (abs(b.x - gate.x) > gate.gap - clearance) {
        this.depth = gate.y - clearance;
        if (b.vy > 80) this.cue(b);
        b.vy = -abs(b.vy) * 0.33;
      } else if (this.depth >= gate.y) {
        this.passed++;
        this.cue(b, undefined, true);
        this.label = c.rows - this.passed + " GATES LEFT";
        if (this.passed === c.rows) {
          if (this.finite) w.finish("ALL " + c.rows + " GATES CLEARED");
          else {
            this.depth = this.passed = this.camera = b.vy = 0;
            b.trail = [];
          }
        }
      }
    }
    this.camera +=
      (min(this.depth, c.rows * this.pitch - 175) - this.camera) *
      min(1, dt * 14);
    b.y = this.depth - this.camera;
  }
  paint(g: Pen) {
    for (const side of [-300, 300])
      line(g, side, -342, side, 342, "#91acd680", 3);
    for (let i = 0; i < this.c.rows; i++) {
      const gate = this.gate(i),
        y = gate.y - this.camera;
      if (abs(y) > 340) continue;
      const col = hue(220 + (300 * i) / this.c.rows);
      for (const sign of [-1, 1]) {
        const x = gate.x + sign * gate.gap;
        line(g, 300 * sign, y, x, y, col, 10);
        disk(g, x, y, 6, "#fffbee");
      }
      if (i === this.c.rows - 1 && y < 277)
        for (let j = 0; j < 30; j++)
          line(
            g,
            j * 20 - 300,
            y + 60,
            j * 20 - 280,
            y + 60,
            j % 2 ? "#edf5ff" : "#26334d",
            8,
          );
    }
  }
}
