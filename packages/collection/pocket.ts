import type { World } from "../core";
import { System, type Pen, PI, cos, sin, min, disk, ring } from "./system";

export class Pocket extends System {
  hideBodies = true;
  private offset = 0.33 + this.w.rng() * 0.02;
  private radius = min(54, this.c.radius * 2.65);

  constructor(w: World) {
    super(w);
    this.step();
  }

  step() {
    // Each half-trip starts with a short hold, then swings out and back to center.
    const passes = 2 * this.c.rounds;
    const elapsed = this.offset + this.progress * passes;
    const pass = Math.floor(elapsed);
    const local = elapsed - pass;
    const hold = 0.1;
    const aligned = local < hold;
    const phase = (PI * (local - hold)) / (1 - hold);
    const sign = pass % 2 ? 1 : -1;
    const d = aligned ? 0 : sign * sin(phase);
    const speed = aligned
      ? 0
      : (sign * cos(phase) * PI * passes) / ((1 - hold) * this.c.duration);
    const b = this.balls[0];
    b.x = 198 * d;
    b.y = 218 * d;
    b.vx = 198 * speed;
    b.vy = 218 * speed;
    if (aligned && this.label !== "PERFECT") {
      if (this.finite && pass === passes) this.w.finish("PERFECT");
      else this.cue(b, 14);
    }
    this.label = aligned ? "PERFECT" : "PAUSE";
  }

  paint(g: Pen) {
    g.beginPath();
    g.roundRect(-275, -316, 550, 632, 55);
    g.fillStyle = "#155c4e";
    g.fill();
    g.strokeStyle = "#416984";
    g.lineWidth = 12;
    g.stroke();
    disk(g, 0, 0, 70, "#0d1428");
    ring(g, 0, 0, 70, "#51c4ac", 4);
    const { x, y } = this.balls[0];
    const mint = this.label === "PERFECT";
    const r = this.radius;
    const shine = g.createRadialGradient(
      x - r * 0.38,
      y - r * 0.48,
      0,
      x,
      y,
      r,
    );
    shine.addColorStop(0, "white");
    shine.addColorStop(0.34, mint ? "#43dfaf" : "#ffbf39");
    shine.addColorStop(1, mint ? "#095645" : "#874410");
    g.fillStyle = shine;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * PI);
    g.fill();
  }
}
