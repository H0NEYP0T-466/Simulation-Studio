import type { World } from "../core";
import { System, type Pen, sin, T } from "./system";

export class Corner extends System {
  hideBodies = true;
  private offset = 0.62 + this.w.rng() * 0.04;
  rotation = 0;

  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const cycles = this.offset + this.progress * (this.c.rounds + 0.15);
    const swing = sin(cycles * T);
    // Briefly seat the square on both passes through the opening.
    const displacement =
      (Math.sign(swing) * Math.max(0, Math.abs(swing) - 0.14)) / 0.86;
    const square = this.balls[0];
    square.x = 105 + 115 * displacement;
    square.y = 105 - 146 * displacement;
    this.rotation = 0.68 * displacement;
    if (!displacement && this.label !== "PERFECT") {
      if (this.finite && cycles > this.c.rounds + 0.25)
        this.w.finish("PERFECT");
      else this.cue(square, 14);
    }
    this.label = displacement ? "PAUSE" : "PERFECT";
  }

  paint(g: Pen) {
    const tile = (x: number, y: number, color: string) => {
      g.fillStyle = color;
      g.fillRect(x - 97, y - 97, 194, 194);
    };
    tile(-105, -105, "#a472ff");
    tile(105, -105, "#42bffe");
    tile(-105, 105, "#ff85bd");
    g.save();
    const square = this.balls[0];
    g.translate(square.x, square.y);
    g.rotate(this.rotation);
    tile(0, 0, this.rotation ? "#ffbf39" : "#43dfaf");
    g.restore();
  }
}
