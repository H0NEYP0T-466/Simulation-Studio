import {
  System,
  type Pen,
  dt,
  min,
  max,
  sin,
  cos,
  T,
  line,
  disk,
  hue,
} from "./system";
import type { World } from "../core";

// Fixed-step paddle pursues the first star due at the catch line. Planned
// spacing bounds the required speed, but contact still decides the score.
export class Collector extends System {
  paddle = 0;
  elapsed = 0;
  arrivals: number[] = [];
  override hideBodies = true;
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    this.elapsed = 0;
    this.paddle = 0;
    const { duration, count } = this.c;
    const period = (duration * 0.69) / count;
    let x = 0;
    for (const b of this.balls) {
      const at = duration * 0.13 + period * (b.id + 1);
      this.arrivals[b.id] = at;
      const step = (this.w.rng() - 0.5) * 2 * min(420, period * 950);
      x = max(-259, min(259, x + step));
      b.x = x;
      b.y = -340;
      b.vy = 0;
      b.hidden = false;
    }
  }
  step() {
    if (this.w.result) return;
    this.elapsed += dt;
    const { speed, stroke, gravity, count } = this.c;
    const target = this.balls.find((b) => !b.hidden);
    if (!target) {
      if (!this.finite) {
        this.reset();
        return;
      }
      this.w.finish(
        this.w.score + " / " + count + " STARS",
        this.w.score === count,
      );
      return;
    }
    const limit = dt * speed * 990;
    this.paddle += max(-limit, min(limit, target.x - this.paddle));
    for (const b of this.balls) {
      if (b.hidden) continue;
      const remaining = this.arrivals[b.id] - this.elapsed;
      // Select launch velocity to match the arrival under the scene gravity.
      const travel = min(
        this.c.duration * 0.13,
        Math.sqrt(1240 / max(1, gravity)),
      );
      const flight = max(0, min(travel, travel - remaining));
      const initial = 620 / travel - 0.5 * gravity * travel;
      b.vy = initial + gravity * flight;
      b.y = -340 + initial * flight + 0.5 * gravity * flight * flight;
      if (remaining > 0) continue;
      b.hidden = true;
      if (Math.abs(b.x - this.paddle) <= stroke / 2 + this.c.radius) {
        this.cue(b, (b.id * 5) % 19, true);
      } else this.cue(b, 0);
    }
    this.label = this.w.score + " / " + count + " CAUGHT";
  }
  paint(g: Pen, p: string[]) {
    const { count, stroke, radius } = this.c;
    const spacing = min(34, 554 / count);
    for (let i = 0; i < count; i++)
      disk(
        g,
        (i - (count - 1) / 2) * spacing,
        -374,
        min(10, spacing * 0.4),
        i < this.w.score ? hue((i * 270) / count) : "#344055",
      );
    for (const b of this.balls) {
      if (b.hidden || b.y <= -340) continue;
      g.beginPath();
      for (let j = 0; j < 10; j++) {
        const a = (j * T) / 10 + this.a + b.id,
          r = radius * (j % 2 ? 1 : 2.25);
        g.lineTo(b.x + r * cos(a), b.y + r * sin(a));
      }
      g.closePath();
      g.fillStyle = hue((b.id * 270) / count);
      g.fill();
      disk(g, b.x, b.y, radius * 0.52, "white");
    }
    line(
      g,
      this.paddle - stroke / 2,
      300,
      this.paddle + stroke / 2,
      300,
      p[0],
      20,
    );
    line(
      g,
      this.paddle - stroke / 2,
      296,
      this.paddle + stroke / 2,
      296,
      "white",
      5,
    );
  }
}
