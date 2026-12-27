import type { World } from "../core";
import { System, type Pen, PI, sin, cos, line } from "./system";

const clamp = (q: number) => Math.min(1, Math.max(0, q));
const ease = (q: number) => {
  const x = clamp(q);
  return x * x * (3 - 2 * x);
};

// A construction visualization, not a structural-load solver. The
// temporary form moves only after the last numbered wedge is seated.
export class ArchBuilder extends System {
  hideBodies = true;
  readonly pieces = Math.max(3, Math.min(15, this.c.count | 1));
  readonly half = (this.pieces - 1) / 2;
  readonly order = Array.from({ length: this.pieces }, (_, i) =>
    i === this.pieces - 1
      ? this.half
      : i % 2
        ? this.pieces - 1 - Math.floor(i / 2)
        : Math.floor(i / 2),
  );
  readonly landingEnd = 0.74 - 0.1 * Math.tanh(this.c.speed - 1);
  readonly firstSide = this.w.rng() < 0.5 ? 1 : -1;
  seated = 0;
  get supportDrop() {
    return ease((this.progress - this.landingEnd - 0.035) / 0.17) * 278;
  }
  step() {
    const seated = Math.min(
      this.pieces,
      Math.floor((this.progress / this.landingEnd) * this.pieces),
    );
    while (this.seated < seated) {
      this.cue(
        this.balls[this.seated % this.balls.length],
        3 + (this.seated % 9),
        true,
      );
      this.seated++;
    }
    if (this.progress >= 0.95) this.w.finish("ARCH COMPLETE");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -550, 0, 550);
    sky.addColorStop(0, "#11152c");
    sky.addColorStop(1, "#203953");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    const base = 15,
      inner = 184,
      outer = 275,
      pier = 89,
      height = 305 / this.c.rows;
    for (const side of [-1, 1])
      for (let i = 0; i < this.c.rows; i++) {
        g.fillStyle = i % 2 ? "#3b7794" : "#39708b";
        g.fillRect(
          side > 0 ? inner : -outer,
          base + i * height,
          pier,
          height - 2,
        );
      }
    g.fillStyle = "#a85f39";
    g.beginPath();
    g.arc(0, base + this.supportDrop, inner, PI, 2 * PI);
    g.closePath();
    g.fill();
    const step = PI / this.pieces;
    const q = Math.min(
      this.pieces,
      (this.progress / this.landingEnd) * this.pieces,
    );
    for (let i = 0; i < this.pieces; i++) {
      const f = clamp(q - i);
      if (f <= 0) continue;
      const j =
          this.firstSide === 1
            ? this.order[i]
            : this.pieces - 1 - this.order[i],
        angle = PI + j * step;
      g.save();
      // Falling stone descends toward the wooden form and rotates into place.
      g.translate(0, -(220 + this.c.arms * 10) * (1 - ease(f)));
      const pad = Math.min(0.04, (this.c.radius * 0.011) / 12);
      g.beginPath();
      g.arc(0, base, outer, angle + pad, angle + step - pad);
      g.arc(0, base, inner, angle + step - pad, angle + pad, true);
      g.closePath();
      g.fillStyle = j === this.half ? "#ffcb48" : j % 2 ? "#e6e2c7" : "#d3e2d8";
      g.fill();
      g.restore();
    }
    line(g, -outer, base + 305, outer, base + 305, "#17324b", 2);
  }
}
