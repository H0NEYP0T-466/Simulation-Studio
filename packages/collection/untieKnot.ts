import type { World } from "../core";
import { System, type Pen, T, cos, sin, disk, line } from "./system";

export class UntieKnot extends System {
  hideBodies = true;
  pull = 0;
  milestone = 0;
  depth = this.balls.map(() => 0);
  // Project a trefoil cut at the upper lobe. A third coordinate determines
  // which strand crosses in front as the two ends are drawn apart.
  curve = this.balls.map((b) => {
    const u = b.id / Math.max(1, this.c.count - 1);
    const t = T * (0.5 + u);
    return {
      u,
      x: 90 * (sin(t) + 2 * sin(2 * t)),
      y: 96 * (cos(t) - 2 * cos(2 * t)),
      z: sin(3 * t),
    };
  });
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const end = 0.885 - 0.075 * Math.tanh(this.c.speed - 1);
    const p = Math.max(0, Math.min(1, (this.progress - 0.05) / (end - 0.05)));
    this.pull = p * p * (3 - 2 * p);
    const remain = 1 - this.pull;
    const tilt = 0.16 * this.variant * remain;
    for (const b of this.balls) {
      const { u, x, y, z } = this.curve[b.id];
      b.x =
        remain * (x * cos(tilt) - y * sin(tilt)) + this.pull * (650 * u - 325);
      b.y = remain * (x * sin(tilt) + y * cos(tilt));
      this.depth[b.id] = z * remain;
      b.vx = b.vy = 0;
    }
    const stage = Math.floor(6 * this.pull);
    if (stage > this.milestone) {
      this.milestone = stage;
      this.cue(this.balls.at(-1)!, stage * 2, stage === 6);
    }
    this.label = Math.round(this.pull * 100) + "% STRAIGHT";
    if (this.pull === 1) this.w.finish("KNOT UNDONE");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -560, 0, 540);
    sky.addColorStop(0, "#1c4c50");
    sky.addColorStop(1, "#10142a");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    const radius =
      this.c.radius * (1 - this.pull) +
      Math.min(
        this.c.radius,
        Math.max(5, 320 / Math.max(1, this.c.count - 1)),
      ) *
        this.pull;
    for (let i = 1; i < this.balls.length; i++) {
      const a = this.balls[i - 1],
        b = this.balls[i];
      line(g, a.x, a.y, b.x, b.y, "#172134", Math.max(2, radius * 0.92));
    }
    for (const b of [...this.balls].sort(
      (a, b) => this.depth[a.id] - this.depth[b.id],
    )) {
      if (!b.id || b.id === this.balls.length - 1) continue;
      const z = this.depth[b.id],
        h = 343 + 220 * this.curve[b.id].u;
      const r = radius * (1 + 0.1 * z);
      if (this.pull < 0.8) disk(g, b.x, b.y, r * 1.08, "#11142b");
      disk(g, b.x, b.y, r * 0.91, "hsl(" + h + " 94% " + (59 + z * 8) + "%)");
      disk(g, b.x - 0.24 * r, b.y - 0.32 * r, 0.26 * r, "#ffffff9c");
    }
    for (const b of [this.balls[0], this.balls.at(-1)!]) {
      disk(g, b.x, b.y, 19, "#f8a32c");
      disk(g, b.x, b.y - 2, 17, "#ffc448");
      disk(g, b.x - 5, b.y - 7, 4, "#fff1b4");
    }
  }
}
