import type { World } from "../core";
import { System, type Pen, T, cos, sin, line, disk, text } from "./system";

const mint = "#43dfaf";
const sweep = T / 3;

export class Counter extends System {
  hideBodies = true;
  value = 0;
  phase = 0.59 + this.w.rng() * 0.06;

  constructor(w: World) {
    super(w);
    this.step();
  }

  step() {
    const cycles = this.progress * this.c.rounds + this.phase;
    const wave = sin(T * cycles);
    // Keep noon visible for a few frames even at lower export frame rates.
    const hold = Math.min(0.16, (0.045 * T * this.c.rounds) / this.c.duration);
    const travel = Math.max(0, Math.abs(wave) - hold) / (1 - hold);
    this.value = 100 + Math.sign(wave) * Math.round(96 * travel);
    const hit = this.value === 100;
    const angle = (sweep * (this.value - 100)) / 100;
    const needle = this.balls[0];
    needle.x = 272 * sin(angle);
    needle.y = -272 * cos(angle);
    if (hit && this.label !== "PERFECT") {
      if (this.finite && cycles > this.c.rounds + 0.25)
        this.w.finish("PERFECT");
      else this.cue(needle, 14);
    }
    this.label = hit ? "PERFECT" : "PAUSE";
  }

  paint(g: Pen) {
    for (let i = -13; i <= 13; i++) {
      const angle = (sweep * i) / 13;
      const x = sin(angle),
        y = -cos(angle);
      line(
        g,
        228 * x,
        228 * y,
        262 * x,
        262 * y,
        i === 0 ? mint : "#406689",
        10,
      );
    }
    const color = this.value === 100 ? mint : "#ffbf39";
    const needle = this.balls[0];
    line(g, 0, 0, needle.x, needle.y, color, 13);
    disk(g, 0, 0, 30, "#fff6df");
    text(g, 0, 215, String(this.value), color, 96);
  }
}
