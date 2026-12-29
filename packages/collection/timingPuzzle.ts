import { System, type Pen, min, max, T, cos, sin, line } from "./system";
export class TimingPuzzle extends System {
  hideBodies = true;
  get chain() {
    return this.c.alignment_mode === "Chain links";
  }
  get lanes() {
    return this.chain
      ? min(13, max(6, this.c.count))
      : min(6, max(3, this.c.count));
  }
  get spacing() {
    return 550 / this.lanes;
  }
  get phase() {
    return (
      T *
      (min(1, this.progress / 0.9) - 1) *
      (this.c.rounds + 0.12 * this.variant)
    );
  }
  matched = false;
  offset(i: number) {
    const middle = Math.floor(this.lanes / 2);
    return this.chain
      ? i === middle
        ? 210 * sin(this.phase)
        : i === middle + 1
          ? 210 * sin(this.phase * 1.5)
          : 0
      : 155 * sin(this.phase * (1 + 0.5 * i));
  }
  step() {
    const aligned = Array.from({ length: this.lanes }, (_, i) =>
      this.offset(i),
    ).every((y) => Math.abs(y) < 14);
    if (aligned && !this.matched) this.cue(this.balls[0], 10, true);
    this.matched = aligned;
    this.label = aligned ? "PERFECT" : "PAUSE";
    if (this.progress >= 0.9 && !this.w.result) this.w.finish("PERFECT");
  }
  paint(g: Pen) {
    const s = this.spacing;
    if (!this.chain) line(g, -290, 0, 290, 0, "#579aba", 4);
    for (let i = 0; i < this.lanes; i++) {
      const x = (i - (this.lanes - 1) / 2) * s,
        y = this.matched ? 0 : this.offset(i);
      if (this.chain) {
        const moving =
          i === Math.floor(this.lanes / 2) ||
          i === Math.floor(this.lanes / 2) + 1;
        g.beginPath();
        g.ellipse(
          x,
          y,
          0.73 * s,
          0.49 * s,
          (i % 2 ? 0.44 : 0) + y * 0.002,
          0,
          T,
        );
        g.lineWidth = min(this.c.radius, 0.21 * s);
        g.strokeStyle = this.matched
          ? "#4dfac3"
          : moving
            ? "#ffbd32"
            : "#56bcff";
        g.stroke();
      } else {
        for (let j = -1; j <= 1; j++) {
          g.fillStyle = "#2a4267";
          g.beginPath();
          g.roundRect(x - 0.48 * s, j * 155 - 74, 0.96 * s, 148, 14);
          g.fill();
        }
        g.fillStyle = this.matched ? "#4dfac3" : "#ffbd32";
        g.beginPath();
        for (let j = 0; j < 10; j++) {
          const a = (T * j) / 10 + this.phase * 0.16,
            r = (j % 2 ? 0.17 : 0.39) * s;
          g.lineTo(x + r * sin(a), y - r * cos(a));
        }
        g.closePath();
        g.fill();
      }
    }
  }
}
