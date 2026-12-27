import type { World } from "../core";
import { System, type Pen, sin, cos, T, line } from "./system";

export class Racers extends System {
  hideBodies = true;
  private offset = 0.63 + 0.03 * this.w.rng();
  constructor(w: World) {
    super(w);
    this.step();
  }

  step() {
    const cycles = this.offset + (this.c.rounds + 0.25) * this.progress;
    const angle = T * cycles;
    const rate = (T * (this.c.rounds + 0.25)) / this.c.duration;
    // The faster lane crosses alone between each pair of joint crossings.
    const wave = sin(angle);
    const together = Math.abs(wave) <= 0.092;
    const position = together
      ? 0
      : (Math.sign(wave) * (Math.abs(wave) - 0.092)) / 0.908;
    const velocity = together ? 0 : (rate * cos(angle)) / 0.908;
    for (const b of this.balls) {
      const fast = b.id % 2;
      b.x = fast ? -330 * position * cos(angle) : 240 * position;
      b.y = fast ? 90 : -90;
      b.vx = fast
        ? -330 * (velocity * cos(angle) - position * rate * wave)
        : 240 * velocity;
      b.vy = 0;
    }
    if (together && this.label !== "PERFECT") {
      if (this.finite && cycles > this.c.rounds + 0.25)
        this.w.finish("PERFECT");
      else this.cue(this.balls[0], 14);
    }
    this.label = together ? "PERFECT" : "PAUSE";
  }

  paint(g: Pen) {
    for (const y of [-181, 181]) line(g, -300, y, 300, y, "#314466", 5);
    g.fillStyle = "#fff6df";
    for (let i = 0; i < 15; i++)
      g.fillRect(i % 2 ? 0 : -22, 22 * i - 165, 22, 22);
    for (const b of this.balls) {
      g.fillStyle = b.id % 2 ? "#ff375b" : "#38dfff";
      g.beginPath();
      g.roundRect(b.x - 52, b.y - 28, 104, 56, 18);
      g.fill();
      g.fillStyle = "#172038";
      g.beginPath();
      g.roundRect(b.x - 9, b.y - 25, 26, 50, 9);
      g.fill();
    }
  }
}
