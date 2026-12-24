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
  pitch = 210;
  lanes: {
    phase: number[];
    camera: number;
    depth: number;
    passed: number;
    center: number;
  }[];
  get dual() {
    return this.c.count === 2;
  }
  get width() {
    return this.dual ? 139 : 300;
  }
  constructor(w: World) {
    super(w);
    this.lanes = this.balls.map((b) => {
      const center = this.dual ? (b.id ? 162 : -162) : 0;
      Object.assign(b, {
        x: center + this.variant * (this.dual ? 67 : 105),
        y: 0,
        vx: 0,
        vy: 0,
      });
      return {
        phase: Array.from({ length: this.c.rows }, () => w.rng() * Math.PI * 2),
        camera: 0,
        depth: 0,
        passed: 0,
        center,
      };
    });
    this.updateLabel();
  }
  updateLabel() {
    this.label = this.dual
      ? this.lanes
          .map((l, i) => (i ? "RED " : "BLUE ") + l.passed + "/" + this.c.rows)
          .join("  •  ")
      : this.c.rows - this.lanes[0].passed + " GATES LEFT";
  }
  gate(i: number, side = 0) {
    const lane = this.lanes[side];
    const gap = this.c.gap * 0.5 + 13,
      amplitude = this.width - 10 - gap;
    const q = lane.phase[i] + this.a * (i % 2 ? 1 : -1);
    return {
      x: lane.center + amplitude * sin(q),
      y: (i + 1) * this.pitch,
      gap,
      v: amplitude * cos(q) * this.c.speed * (i % 2 ? 1 : -1),
    };
  }
  step() {
    const crossed: number[] = [];
    for (const b of this.balls) {
      const lane = this.lanes[b.id],
        before = lane.passed;
      this.descend(b.id);
      if (before < this.c.rows && lane.passed === this.c.rows)
        crossed.push(b.id);
    }
    this.updateLabel();
    if (!crossed.length || !this.finite) return;
    if (this.dual && crossed.length === 1) this.w.winner = crossed[0];
    this.w.finish(
      !this.dual
        ? "ALL " + this.c.rows + " GATES CLEARED"
        : crossed.length === 2
          ? "PHOTO TIE"
          : crossed[0]
            ? "RED WINS"
            : "BLUE WINS",
    );
  }
  descend(side: number) {
    const lane = this.lanes[side];

    const { c, w } = this,
      b = this.balls[side];
    if (w.result && lane.passed !== c.rows) return;
    if (w.result) {
      // Carry the marble past the checks while the result is visible.
      lane.depth = min(
        lane.depth + dt * max(260, b.vy),
        c.rows * this.pitch + 114,
      );
      lane.camera += (c.rows * this.pitch - 146 - lane.camera) * dt * 8;
      b.y = lane.depth - lane.camera;
      return;
    }
    const gate = this.gate(lane.passed, side),
      clearance = c.radius + 5;
    // The assist follows the moving opening more closely after a missed pass.
    const late = (this.progress * c.rows) / 0.81 - lane.passed;
    const gain = late < 0.63 ? 1.5 : 13;
    const target = (gate.x - b.x) * gain + gate.v;
    b.vx += (target - b.vx) * min(1, dt * gain * 2);
    b.x += b.vx * dt;
    if (abs(b.x - lane.center) > this.width - c.radius) {
      b.x =
        lane.center + Math.sign(b.x - lane.center) * (this.width - c.radius);
      b.vx *= -0.42;
    }
    const pace = (dt * c.rows * 1.15) / c.duration;
    b.vy += c.gravity * pace;
    lane.depth += b.vy * pace;
    if (lane.depth >= gate.y - clearance) {
      if (abs(b.x - gate.x) > gate.gap - clearance) {
        lane.depth = gate.y - clearance;
        if (b.vy > 80) this.cue(b);
        b.vy = -abs(b.vy) * 0.33;
      } else if (lane.depth >= gate.y) {
        lane.passed++;
        this.cue(b, undefined, true);
        if (lane.passed === c.rows && !this.finite) {
          lane.depth = lane.passed = lane.camera = b.vy = 0;
          b.trail = [];
        }
      }
    }
    lane.camera +=
      (min(lane.depth, c.rows * this.pitch - 175) - lane.camera) *
      min(1, dt * 14);
    b.y = lane.depth - lane.camera;
  }
  paint(g: Pen) {
    for (const [index, lane] of this.lanes.entries()) {
      const x0 = lane.center;
      for (const side of [x0 - this.width, x0 + this.width])
        line(g, side, -342, side, 342, "#91acd680", 3);
      for (let i = 0; i < this.c.rows; i++) {
        const gate = this.gate(i, index),
          y = gate.y - lane.camera;
        if (abs(y) > 340) continue;
        const col = this.dual
          ? index
            ? "#ff355f"
            : "#31dfff"
          : hue(220 + (300 * i) / this.c.rows);
        for (const sign of [-1, 1]) {
          const x = gate.x + sign * gate.gap;
          line(g, x0 + this.width * sign, y, x, y, col, 10);
          disk(g, x, y, 6, "#fffbee");
        }
        if (i === this.c.rows - 1 && y < 277)
          for (let j = 0; j < 30; j++)
            line(
              g,
              x0 + this.width * (j / 15 - 1),
              y + 60,
              x0 + this.width * ((j + 1) / 15 - 1),
              y + 60,
              j % 2 ? "#edf5ff" : "#26334d",
              8,
            );
      }
    }
  }
}
