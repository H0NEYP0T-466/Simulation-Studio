import type { World } from "../core";
import { System, type Pen, PI, T, sin, cos } from "./system";

// Rotation and scale share a periodic phase. At every integer cycle the
// moving outline has exactly the same size and orientation as its frame.
export class SquareFrame extends System {
  hideBodies = true;
  rotation = 0;
  scale = 1;
  readonly offset = 0.34 + this.w.rng() * 0.11;
  readonly direction = this.c.seed % 2 ? 1 : -1;
  readonly frame = 144;
  readonly lockTime = this.c.duration * 0.88;
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const cycles =
      this.offset +
      (this.c.rounds + 1 - this.offset) * Math.min(1, this.t / this.lockTime);
    const phase = cycles * T;
    const swing = sin(phase);
    const dis = (Math.sign(swing) * Math.max(0, Math.abs(swing) - 0.16)) / 0.84;
    this.rotation = ((this.direction * PI) / 4) * dis;
    this.scale = 1 + 0.43 * dis;
    const center = this.balls[0];
    center.x = center.y = center.vx = center.vy = 0;
    const perfect = dis === 0;
    if (perfect && this.label !== "PERFECT" && this.w.tick)
      this.cue(center, 14);
    this.label = perfect ? "PERFECT" : "PAUSE";
    if (this.t >= this.lockTime) this.w.finish("PERFECT");
  }
  paint(g: Pen) {
    g.strokeStyle = "#48dfb6";
    g.lineWidth = 7;
    g.strokeRect(-this.frame, -this.frame, 2 * this.frame, 2 * this.frame);
    g.save();
    g.rotate(this.rotation);
    const s = this.frame * this.scale;
    g.strokeStyle = this.label === "PERFECT" ? "#48dfb6" : "#ffc34d";
    g.lineWidth = 9;
    g.strokeRect(-s, -s, 2 * s, 2 * s);
    g.rotate(PI / 4 + 0.18 * cos(this.t * 4));
    const r = this.c.radius * 2;
    g.fillStyle = g.strokeStyle;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  }
}
