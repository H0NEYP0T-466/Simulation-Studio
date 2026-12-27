import type { World } from "../core";
import { System, type Pen, PI, T, sin, cos, disk, ring } from "./system";
export class CometMatch extends System {
  hideBodies = true;
  private readonly phase = this.w.rng() * 0.32 + 0.22;
  readonly path = 246;
  readonly lockTime = this.c.duration * 0.9;
  private last = -1;
  private turns = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  angle(i: number, t = this.t) {
    const q = Math.min(1, t / this.lockTime);
    const cycle = this.phase + (this.c.rounds - this.phase) * q;
    return -0.75 + T * (cycle * (i === 0 ? 2 : 3));
  }
  step() {
    const q = Math.min(1, this.t / this.lockTime);
    const cycle = this.phase + (this.c.rounds - this.phase) * q;
    const turn = Math.round(cycle),
      aligned = Math.abs(cycle - turn) < 0.045;
    for (let i = 0; i < Math.min(2, this.balls.length); i++) {
      const a = this.angle(i),
        b = this.balls[i];
      b.x = this.path * cos(a);
      b.y = this.path * sin(a);
      b.vx = b.vy = 0;
    }
    if (aligned && this.last !== turn) {
      this.last = turn;
      this.turns++;
      if (this.w.tick) this.cue(this.balls[0], 14);
    }
    this.label = aligned ? "PERFECT" : "PAUSE";
    if (q >= 1) this.w.finish("PERFECT");
  }
  paint(g: Pen) {
    ring(g, 0, 0, this.path, "#444261", 4);
    for (let i = 0; i < 2; i++) {
      const a = this.angle(i),
        col = i === 0 ? "#37d8f5" : "#ff5470",
        r = this.c.radius * 1.45;
      if (this.c.trails)
        for (let j = 17; j >= 0; j--) {
          const p = a - j * 0.028 * (i + 1);
          g.globalAlpha = 0.05 + 0.7 * (1 - j / 18);
          disk(
            g,
            this.path * cos(p),
            this.path * sin(p),
            r * (1 - j / 22),
            col,
          );
        }
      g.globalAlpha = 1;
      disk(
        g,
        this.path * cos(a),
        this.path * sin(a),
        r,
        this.label === "PERFECT" ? "#5ce1ad" : col,
      );
      disk(
        g,
        this.path * cos(a) - r * 0.24,
        this.path * sin(a) - r * 0.34,
        r * 0.28,
        "#e9ffff",
      );
    }
  }
}
