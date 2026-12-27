import type { World } from "../core";
import { System, type Pen, T, sin, cos, hypot, disk } from "./system";

export class FigureEight extends System {
  hideBodies = true;
  offset = 0.65 + this.w.rng() * 0.04;
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const cycles = this.offset + this.progress * this.c.rounds;
    // Slow at the crossing so even a 24 fps preview captures the cue.
    const phase = cycles * T;
    const angle = phase - 0.27 * sin(2 * phase);
    const rate =
      ((1 - 0.54 * cos(2 * phase)) * T * this.c.rounds) / this.c.duration;
    const b = this.balls[0];
    b.x = 247 * sin(angle);
    b.y = 187 * sin(2 * angle);
    b.vx = 247 * rate * cos(angle);
    b.vy = 374 * rate * cos(2 * angle);
    const inside = hypot(b.x, b.y) + 2 * this.c.radius <= 42;
    if (inside && this.label !== "PERFECT") {
      if (this.finite && cycles > this.c.rounds + 0.25)
        this.w.finish("PERFECT");
      else this.cue(b, 14);
    }
    this.label = inside ? "PERFECT" : "PAUSE";
  }
  paint(g: Pen) {
    for (let i = 5; i > 0; i--)
      disk(g, 0, 0, 42 + 50 * i, i % 2 ? "#1c203c" : "#28385b");
    disk(g, 0, 0, 42, "#43dfaf");
    g.beginPath();
    for (let i = 0; i <= 240; i++) {
      const angle = (T * i) / 240;
      g.lineTo(247 * sin(angle), 187 * sin(2 * angle));
    }
    g.strokeStyle = "#417594";
    g.lineWidth = 3;
    g.stroke();
    const { x, y } = this.balls[0];
    const r = this.c.radius * 2;
    const green = this.label === "PERFECT";
    const shine = g.createRadialGradient(
      x - r * 0.38,
      y - r * 0.43,
      0,
      x,
      y,
      r,
    );
    shine.addColorStop(0, "white");
    shine.addColorStop(0.3, green ? "#8cffe7" : "#ffe267");
    shine.addColorStop(0.85, green ? "#079e7e" : "#b87708");
    shine.addColorStop(1, green ? "#43dfaf" : "#ffc94b");
    g.fillStyle = shine;
    g.beginPath();
    g.arc(x, y, r, 0, T);
    g.fill();
  }
}
