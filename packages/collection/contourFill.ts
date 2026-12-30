import type { World } from "../core";
import {
  System,
  T,
  abs,
  cos,
  floor,
  hue,
  max,
  min,
  sin,
  text,
  type Pen,
} from "./system";

// The same closed curve supplies the mask, the traveling outline and every
// settled band. Sampling it once keeps the inner rendering loop inexpensive.
export class ContourFill extends System {
  hideBodies = true;
  readonly curve: [number, number][] = [];
  readonly phase: number;
  locked = 0;
  flight = 0;

  constructor(w: World) {
    super(w);
    const { count, contour_shape, arms } = this.c;
    this.phase = T * w.rng();
    const samples = max(96, count * 3);
    for (let i = 0; i < samples; i++) {
      const a = (i * T) / samples;
      let x = sin(a),
        y = -cos(a);
      if (contour_shape === "Heart") {
        x = x ** 3;
        y =
          -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2.5) /
          16;
      } else if (contour_shape === "Soft square") {
        const norm = (abs(x) ** 6 + abs(y) ** 6) ** (1 / 6);
        x /= norm;
        y /= norm;
      } else if (contour_shape === "Bloom") {
        const r = 1 - 0.405 * (1 - abs(cos((a * arms) / 2)));
        x *= r;
        y *= r;
      }
      this.curve.push([x, y]);
    }
    for (const b of this.balls) b.x = b.y = b.vx = b.vy = 0;
    this.label = this.c.layer_count + " LAYERS LEFT";
  }

  step() {
    if (this.w.result) return;
    const n = this.c.layer_count;
    // Shorter paths as the opening contracts accelerate the final locks.
    const lap = min(1, this.progress / 0.91);
    const stage = n * lap ** 1.43;

    while (this.locked < floor(stage)) {
      this.locked++;
      this.cue(this.balls[0], (this.locked * 2) % 19, true);
    }
    this.flight = stage - this.locked;
    this.label = n - this.locked + " LAYERS LEFT";
    if (this.locked === n) {
      this.label = "EVERY GAP FILLED";
      this.w.finish(this.label);
    }
  }

  private trace(g: Pen, size: number, warp = 0) {
    g.beginPath();
    let i = 0;
    for (const [x, y] of this.curve) {
      const r =
        size * (1 + warp * sin((3 * T * i++) / this.curve.length + this.t * 7));
      g.lineTo(x * r, y * r);
    }
    g.closePath();
  }

  private well(g: Pen, radius: number, side: number) {
    const n = this.c.layer_count;
    const phase = this.phase + side * 2.4;
    const color = (j: number) => hue((phase * 360) / T + (420 * j) / n, 61);
    for (let j = 0; j < this.locked; j++) {
      const r = radius * (1 - j / n);
      this.trace(g, r);
      g.fillStyle = color(j);
      g.fill();
      g.strokeStyle = "#ffffff42";
      g.lineWidth = (radius / n) * 0.24;
      g.stroke();
    }
    if (this.locked === n) return;
    const aperture = radius * (1 - this.locked / n);
    this.trace(g, aperture);
    g.fillStyle = this.c.background;
    g.fill();
    g.strokeStyle = "#ffffff60";
    g.lineWidth = 1.2;
    g.stroke();
    g.save();
    g.clip();
    const u = this.flight;
    const spread = u * u * (3 - 2 * u);
    const heading = phase + this.t * this.c.speed * 1.8;
    const scale = 0.045 + 0.955 * spread;
    const travel = aperture * (1 - scale) * 0.85;
    g.translate(travel * cos(heading), travel * sin(heading * 1.45 + side));
    g.rotate((1 - spread) * 0.44 * sin(heading * 1.7));
    this.trace(
      g,
      aperture * scale,
      ["Circle", "Twins"].includes(this.c.contour_shape)
        ? 0
        : 0.12 * sin((u * T) / 2),
    );
    g.lineWidth = min(radius * 0.09, (this.c.radius * 2 * radius) / 280 + 1);
    g.strokeStyle = color(this.locked);
    g.lineJoin = "round";
    g.stroke();
    g.restore();
  }

  paint(g: Pen) {
    if (this.c.contour_shape === "Twins") {
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 144, side * 113);
        this.well(g, 150, side);
        g.restore();
      }
    } else this.well(g, 278, 0);
    const tall = g.canvas.height / g.canvas.width > 1.4;
    text(
      g,
      0,
      tall ? -350 : -310,
      this.label,
      hue((360 * this.phase) / T + (420 * this.locked) / this.c.layer_count),
      tall ? 26 : 19,
    );
    if (tall && !this.w.result)
      text(g, 0, 372, "WILL IT FILL EVERY GAP?", "white", 23);
  }
}
