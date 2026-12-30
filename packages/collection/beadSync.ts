import {
  System,
  T,
  PI,
  abs,
  sin,
  cos,
  max,
  min,
  floor,
  hue,
  text,
  type Pen,
} from "./system";

type Sample = { x: number; y: number; depth: number; angle: number };
export class BeadSync extends System {
  hideBodies = true;
  readonly phase = this.w.rng() * T;
  readonly base =
    max(1, Math.round(2 * this.c.speed)) + floor(this.w.rng() * 3);
  readonly spacing = 0.84 + this.w.rng() * 0.32;
  readonly curves = Array.from({ length: this.c.rings }, (_, j) =>
    this.path(j),
  );
  readonly arrivals = this.curves.map(() => 0);

  private path(j: number) {
    const { bead_layout: shape, count, arms, rings } = this.c;
    const size = ((j + 1) / rings) ** this.spacing;
    const dots = max(16, Math.round(count * 1.7 * size));
    const points: Sample[] = [];
    for (let i = 0; i < dots; i++) {
      const angle = (T * i) / dots;
      let x = sin(angle),
        depth = -cos(angle),
        y = 0.32 * depth;
      if (shape === "Heart") {
        x = x ** 3;
        y =
          -(
            13 * cos(angle) -
            5 * cos(2 * angle) -
            2 * cos(3 * angle) -
            cos(4 * angle) +
            2.5
          ) / 24;
      } else if (shape === "Petals") {
        const r = 1 - 0.19 * (1 - cos(arms * angle));
        x *= r;
        y = 0.72 * depth * r;
      } else if (shape === "Infinity") {
        y = 0.55 * sin(2 * angle);
      } else if (shape === "Crown") {
        const r = 0.86 + 0.14 * cos(arms * angle);
        x *= r;
        y *= r;
      } else if (shape === "Polygon") {
        const edges = max(3, arms);
        const q = (angle * edges) / T;
        const a = (T * floor(q)) / edges;
        const b = a + T / edges;
        const f = q - floor(q);
        x = (1 - f) * cos(a) + f * cos(b);
        y = 0.72 * ((1 - f) * sin(a) + f * sin(b));
      } else if (shape === "Square") {
        const norm = max(abs(x), abs(depth));
        depth /= norm;
        x = (x / norm) * (0.9 + 0.07 * depth);
        y = 0.6 * depth;
      }
      points.push({ x: x * size, y: y * size, depth, angle });
    }
    return points;
  }

  get q() {
    const hold = max(0.4, this.c.duration * 0.045);
    return min(1, this.t / (this.c.duration - hold));
  }
  // Consecutive whole cycles meet only at the start and final lock.
  cycles(j: number) {
    return (this.base + j) * this.q;
  }
  height(j: number) {
    return 0.5 - 0.5 * cos(T * this.cycles(j));
  }
  step() {
    if (this.w.result) return;
    for (let j = 0; j < this.c.rings; j++) {
      const cycle = floor(this.cycles(j) + 0.5);
      if (cycle > this.arrivals[j]) {
        this.cue(this.balls[j % this.balls.length], j);
        this.arrivals[j] = cycle;
      }
    }
    this.label = "WHEN WILL THEY SYNC?";
    if (this.q === 1 && this.arrivals.every((n, j) => n === this.base + j)) {
      this.label = "IN SYNC";
      this.w.finish(this.label);
    }
  }

  paint(g: Pen) {
    const { rings, radius, bead_layout: shape, arms, spread } = this.c;
    const twin = shape === "Twin helix" || shape === "Fountains";
    const flat =
      shape === "Disk" ||
      shape === "Lantern" ||
      shape === "Saturn" ||
      shape === "Silk" ||
      shape === "Crown" ||
      twin;
    const lift = flat ? 185 : 106;
    const wave = sin(PI * this.q) ** 2;
    // Keep the traveling waves legible on either side of the central shower.
    const scatter = wave ** 9;
    const tilt = shape === "Saturn" ? 0.35 : 0;
    g.beginPath();
    g.ellipse(0, lift, 284, flat ? 97 : 166, 0, 0, T);
    g.fillStyle = "#ffffff12";
    g.fill();
    g.strokeStyle = hue((this.phase * 360) / T, 35);
    g.lineWidth = 1.5;
    g.stroke();
    for (let j = 0; j < rings; j++) {
      const cycles = this.cycles(j);
      const height = this.height(j);
      const silk = shape === "Silk";
      const heading = (j * T) / rings + this.q * T;

      const col = hue((this.phase * 360) / T + (285 * j) / rings, 68);
      g.fillStyle = col;
      g.beginPath();
      for (const p of this.curves[j]) {
        // Perturb the phase of each bead, then restore it at the common lock.
        const delta =
          wave *
          (spread - 0.2) *
          (0.32 * sin(this.phase + arms * p.angle) +
            scatter * sin(p.angle * 43 + 5 * j));
        const localHeight = 0.5 - 0.5 * cos(T * (cycles + delta));
        const diameter = shape === "Lantern" ? 0.65 + 0.35 * localHeight : 1;
        const y =
          lift * (2 * localHeight - 1) +
          255 *
            diameter *
            (silk
              ? p.y * cos(heading) + p.x * sin(heading) * 0.32
              : p.y + p.x * tilt * sin(T * cycles));
        const X = silk ? p.x * cos(heading) * 0.68 - p.y * sin(heading) : p.x;
        const r = min(radius * 0.92, 6) * (1 + 0.24 * p.depth);
        for (let k = 0; k < (twin ? 2 : 1); k++) {
          const fountain = shape === "Fountains";
          const x = twin
            ? (2 * k - 1) * (144 * (fountain ? 1 : 1 - height) + 132 * X)
            : 269 * diameter * X;
          const Y = twin
            ? y - 124 * p.y + (fountain ? (2 * k - 1) * 52 * (1 - height) : 0)
            : y;
          g.moveTo(x + r, Y);
          g.arc(x, Y, r, 0, T);
        }
      }
      g.fill();
    }
    text(
      g,
      0,
      g.canvas.height / g.canvas.width > 1.4 ? 370 : 305,
      this.label,
      "white",
      20,
    );
  }
}
