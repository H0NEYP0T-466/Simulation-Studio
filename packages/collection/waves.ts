import type { World } from "../core";
import {
  System,
  type Pen,
  disk,
  ring,
  line,
  hue,
  min,
  sqrt,
  floor,
} from "./system";

const height = 284;

// Both parabolas have their vertices at ±height and meet at y=0.
// At a distance x from the axis the arc is x²/(4f) above its vertex.
// A ray from the focus travels f+x²/(4f) to that point. Reflection
// makes it parallel to the axis. Each full path has length 2(height+f).
export function wavePoint(f: number, x: number, d: number) {
  const rise = (x * x) / (4 * f),
    wall = height - rise;
  const first = f + rise,
    last = first + 2 * wall;
  const u = min(1, d / first, (2 * (height + f) - d) / first);
  if (d <= first) return { x: x * u, y: f - height + u * (rise - f) };
  if (d >= last) return { x: x * u, y: height - f + u * (f - rise) };
  return { x, y: d - height - f };
}

export class MeetingWaves extends System {
  hideBodies = true;
  stage = -1;
  f = this.c.focal_length;
  half = height + this.f;
  rim = sqrt(4 * height * this.f);
  tilt = this.variant * 0.39;
  sizes = [1, 6, 24, 72, this.c.count];
  rays: { x: number; wall: number; first: number; joined: boolean }[] = [];
  distance = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const q = min(5, this.progress * 5),
      stage = min(4, floor(q));
    if (stage !== this.stage) {
      this.stage = stage;
      const n = this.sizes[stage];
      this.rays = Array.from({ length: n }, (_, i) => {
        const x =
          this.rim *
          (n === 1
            ? this.variant * 0.7
            : (((i + 0.5) * 2) / n - 1) * this.c.spread);
        const rise = (x * x) / (4 * this.f);
        return { x, wall: height - rise, first: this.f + rise, joined: false };
      });
    }
    this.distance =
      2 * this.half * min(1, (q - stage) / (stage === 4 ? 0.66 : 0.93));
    for (const [i, r] of this.rays.entries()) {
      const b = this.balls[i % this.balls.length];
      const p = wavePoint(this.f, r.x, this.distance);
      b.x = p.x;
      b.y = p.y;
      // Both pulses are mirror images. Their separation changes sign
      // at contact even when a fixed step straddles the crossing.
      if (!r.joined && p.y >= 0) {
        r.joined = true;
        this.cue(b, undefined, true);
      }
    }
    this.label = "MEETINGS  " + this.w.score;
    if (
      stage === 4 &&
      this.distance >= 2 * this.half &&
      this.w.score === this.sizes.reduce((a, b) => a + b)
    )
      this.w.finish(this.w.score + " MEETINGS");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    const n = this.rays.length;
    for (const sign of [1, -1]) {
      g.beginPath();
      g.moveTo(-this.rim, 0);
      g.quadraticCurveTo(0, -2 * sign * height, this.rim, 0);
      g.strokeStyle = "#64edff";
      g.lineWidth = 3;
      g.stroke();
      const source = sign * (this.f - height);
      for (const [i, r] of this.rays.entries()) {
        const c = hue((sign > 0 ? 352 : 191) + (70 * i) / n);
        const p = wavePoint(this.f, r.x, this.distance);
        const width = n > 50 ? 1.4 : 2.2;
        g.globalAlpha = n > 50 ? 0.27 : 0.72;
        if (this.distance < r.first)
          line(g, 0, source, p.x, p.y * sign, c, width);
        else {
          line(g, 0, source, r.x, -sign * r.wall, c, width);
          const after = this.distance >= r.first + 2 * r.wall;
          line(
            g,
            r.x,
            -sign * r.wall,
            r.x,
            sign * (after ? r.wall : p.y),
            c,
            width,
          );
          if (after) line(g, r.x, sign * r.wall, p.x, p.y * sign, c, width);
        }
        g.globalAlpha = 1;
        disk(g, p.x, p.y * sign, n > 50 ? 2.4 : 4.5, c);
        if (r.joined && sign === 1)
          disk(g, r.x, 0, n > 50 ? 1.7 : 3.5, "white");
      }
      ring(g, 0, source, 10, "#ffc458", 3);
      if (this.distance >= 2 * this.half)
        ring(g, 0, source, 19, "#ffc45888", 3);
    }
    g.restore();
  }
}
