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
    const sides = max(3, arms);
    const polygon =
      contour_shape === "Polygon" || contour_shape === "Crystal pair";
    const samples = polygon
      ? sides * Math.ceil(max(96, count * 3) / sides)
      : max(96, count * 3);
    for (let i = 0; i < samples; i++) {
      const a = (i * T) / samples;
      let x = sin(a),
        y = -cos(a);
      if (polygon) {
        // Sample each edge separately so every vertex survives resolution changes.
        const edge = (i * sides) / samples;
        const q = (floor(edge) * T) / sides,
          next = q + T / sides,
          f = edge - floor(edge);
        x = cos(q) * (1 - f) + cos(next) * f;
        y = sin(q) * (1 - f) + sin(next) * f;
      } else if (contour_shape === "Infinity") {
        // Right Bernoulli-like lobe centered around its own aperture.
        x = 2 * sin(a / 2) - 1;
        y = sin(a);
      } else if (contour_shape === "Sunburst" || contour_shape === "Pinwheel") {
        const r =
          contour_shape === "Sunburst"
            ? 0.84 + 0.16 * cos(2 * arms * a)
            : 0.8 + 0.2 * cos(arms * a);
        x *= r;
        y *= r;
      } else if (contour_shape === "Petals" || contour_shape === "Ripple") {
        const r =
          contour_shape === "Ripple"
            ? 0.84 + 0.09 * cos(3 * a) + 0.07 * sin(arms * a)
            : 1 - (0.13 + 0.14 * min(1, 4 / arms)) * (1 - cos(arms * a));
        x *= r;
        y *= r;
      } else if (contour_shape === "Heart") {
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
    // Turn the boundary, aperture and its clipped traveler together at each lock.
    const turn = (j: number) =>
      this.c.contour_shape === "Pinwheel" ? (j * T) / (n * this.c.arms) : 0;
    const color = (j: number) => hue((phase * 360) / T + (420 * j) / n, 61);
    for (let j = 0; j < this.locked; j++) {
      const r = radius * (1 - j / n);
      g.save();
      g.rotate(turn(j));
      this.trace(g, r);
      g.fillStyle = color(j);
      g.fill();
      g.strokeStyle = "#ffffff42";
      g.lineWidth = (radius / n) * 0.24;
      g.stroke();
      g.restore();
    }
    if (this.locked === n) return;
    const aperture = radius * (1 - this.locked / n);
    g.rotate(turn(this.locked));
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
      [
        "Circle",
        "Solar system",
        "Twins",
        "Triangle pack",
        "Stack",
        "Butterfly",
        "Ellipse",
      ].includes(this.c.contour_shape)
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
    const shape = this.c.contour_shape;
    const place = (
      x: number,
      y: number,
      size: number,
      side: number,
      sx = 1,
      sy = 1,
    ) => {
      g.save();
      g.translate(x, y);
      g.scale(sx, sy);
      this.well(g, size, side);
      g.restore();
    };
    g.save();
    if (
      [
        "Polygon",
        "Petals",
        "Ripple",
        "Ellipse",
        "Solar system",
        "Sunburst",
        "Pinwheel",
        "Crystal pair",
      ].includes(shape)
    )
      g.rotate((this.c.arena_turn * T) / 360);
    if (shape === "Solar system") {
      const planets = this.c.arms;
      // Keep both the central well and every adjacent pair separated.
      const r = min(
        78,
        (284 * sin(T / (2 * planets))) / (1 + sin(T / (2 * planets))) - 2,
      );
      const orbit = 284 - r;
      place(0, 0, orbit - r - 5, 0);
      for (let j = 0; j < planets; j++) {
        const a = (j * T) / planets;
        place(orbit * cos(a), orbit * sin(a), r, j + 1);
      }
    } else if (shape === "Crystal pair") {
      for (const side of [-1, 1]) place(0, 143 * side, 226, side, 1, 0.6);
    } else if (shape === "Infinity") {
      for (const side of [-1, 1]) place(144 * side, 0, 144, side, side, 1);
    } else if (shape === "Stack") {
      place(0, -202, 82, -1);
      place(0, 0, 116, 0);
      place(0, 202, 82, 1);
    } else if (shape === "Butterfly") {
      for (const side of [-1, 1]) {
        place(132 * side, -121, 134, side, 0.78);
        place(104 * side, 137, 103, side * 2, 0.78);
      }
    } else if (shape === "Triangle pack") {
      place(0, -151, 139, 0);
      for (const side of [-1, 1]) place(144 * side, 99, 139, side);
    } else if (shape === "Ellipse") place(0, 0, 286, 0, 0.6);
    else if (shape === "Twins") {
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 144, side * 113);
        this.well(g, 150, side);
        g.restore();
      }
    } else this.well(g, 278, 0);
    g.restore();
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
