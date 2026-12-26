import {
  System,
  type Pen,
  T,
  disk,
  hue,
  min,
  max,
  cos,
  sin,
  floor,
} from "./system";

export class EyePairs extends System {
  hideBodies = true;
  shown = 0;
  readonly pairs = Array.from({ length: this.c.tiles }, (_, i) => {
    const cols = Math.ceil(Math.sqrt(this.c.tiles * 0.8)),
      rows = Math.ceil(this.c.tiles / cols);
    return {
      x: (((i % cols) - (cols - 1) / 2) * 566) / cols,
      y: ((floor(i / cols) - (rows - 1) / 2) * 536) / rows,
      r: min((55 / cols) * 2, 140 / rows) * (0.65 + 0.3 * this.w.rng()),
      phase: this.w.rng() * T,
      color: hue(i * 47 + this.variant * 160),
    };
  });
  step() {
    const phase = this.finite ? min(1, this.progress) : this.progress % 1;
    const n = min(
      this.pairs.length,
      1 + floor((phase * this.pairs.length) / 0.76),
    );
    if (n > this.shown) this.cue(this.balls[0], n % 12);
    this.shown = n;
    this.label = "HOW MANY PAIRS?";
    if (this.finite && phase >= 0.82) this.w.finish(n + " PAIRS");
  }
  paint(g: Pen) {
    for (const [i, p] of this.pairs.entries()) {
      if (i >= this.shown) break;
      const t = this.t * this.c.rounds + p.phase;
      const blink = max(0.08, min(1, 8 * (1 - cos(t * 1.8))));
      g.save();
      g.translate(p.x, p.y);
      g.scale(1, blink);
      for (const side of [-1, 1]) {
        const x = side * p.r * 1.18;
        disk(g, x, 0, p.r, p.color);
        disk(
          g,
          x + p.r * 0.27 * cos(t),
          p.r * 0.24 * sin(t),
          p.r * 0.53,
          "#13182c",
        );
        disk(
          g,
          x + p.r * (0.27 * cos(t) - 0.16),
          p.r * (0.24 * sin(t) - 0.17),
          p.r * 0.12,
          "white",
        );
      }
      g.restore();
    }
  }
}
