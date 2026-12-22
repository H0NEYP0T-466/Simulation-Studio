import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  cos,
  sin,
  dt,
  min,
  max,
  floor,
  disk,
  ring,
} from "./system";

type Orbit = { angle: number; phase: number; rate: number; distance: number };

export class Resonator extends System {
  binary = this.kind === "binary_resonator";
  orbits: Orbit[] = [];
  initial = min(this.c.count, this.binary ? 12 : 8);
  active = this.initial;
  collapse?: number;
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      const o = {
        angle: T * w.rng(),
        phase: T * w.rng(),
        rate: 1.55 + w.rng(),
        distance: 0,
      };
      this.orbits.push(o);
      this.position(b.id);
      b.ready = w.rng() * this.c.duration * 0.11;
    }
  }
  get ringRadius() {
    return 88 + this.c.stroke * 0.49;
  }
  position(i: number) {
    const b = this.balls[i],
      o = this.orbits[i];
    o.distance = this.binary
      ? this.ringRadius + min(94, this.ringRadius - 38) * sin(o.phase)
      : 167 + 119 * sin(o.phase);
    b.x = o.distance * cos(o.angle);
    b.y = o.distance * sin(o.angle);
  }
  arm(r: number, t: number) {
    return t * this.c.speed + (this.c.bend * T * r) / 300;
  }
  sector(o: Orbit, t: number) {
    return this.binary
      ? floor((o.phase * 2) / T)
      : floor(((o.angle - this.arm(o.distance, t)) * this.c.arms) / T);
  }
  step() {
    if (this.collapse !== undefined) {
      this.drain();
      return;
    }
    const { w, c } = this;
    const total = this.active;
    for (let i = 0; i < total; i++) {
      const o = this.orbits[i],
        b = this.balls[i],
        sector = this.sector(o, this.t - dt);
      o.phase += dt * o.rate * (this.binary ? 1.7 : 0.75);
      o.angle -= (dt * c.speed * o.rate * 130) / max(72, o.distance);
      this.position(i);
      if (
        this.sector(o, this.t) === sector ||
        this.active >= c.count ||
        this.t < (b.ready ?? 0)
      )
        continue;
      const child = this.balls[this.active++];
      child.hidden = false;
      child.trail = [];
      // Birth at the crossing, with a different angular speed and radial direction.
      const clone = this.orbits[child.id];
      clone.angle = o.angle;
      clone.phase = Math.PI - o.phase;
      this.position(child.id);
      const wait =
        (c.duration * 0.49) / max(1, Math.log2(c.count / this.initial));
      child.ready = b.ready = this.t + wait * (0.62 + 0.5 * w.rng());
      w.emit("split", b);
    }
    this.label =
      this.active +
      " STARS  •  " +
      w.score +
      (this.binary ? " RING" : " ARM") +
      " SPLITS";
    if (this.active === c.count) {
      this.collapse = this.t;
      w.emit("burst", this.balls[0]);
    }
  }
  get decay() {
    return this.collapse === undefined
      ? 0
      : min(
          1,
          (this.t - this.collapse) /
            max(dt, (this.c.duration - this.collapse) * 0.74),
        );
  }
  drain() {
    const q = this.decay;
    this.label = this.binary ? "BINARY COLLISION" : "COLLAPSE";
    for (const b of this.balls) {
      const o = this.orbits[b.id];
      const f = min(1, q / (0.66 + (0.34 * o.distance) / 286));
      const r = o.distance * (1 - f * f);
      const a = o.angle - 11 * f * f;
      b.x = r * cos(a);
      b.y = r * sin(a);
      b.size = this.c.radius * (1 - f ** 4);
      b.hidden = r < 10;
    }
    if (this.balls.every((b) => b.hidden) && q >= 0.99)
      this.w.finish(this.binary ? "BINARY COLLISION" : "SINGULARITY");
  }
  paint(g: Pen, p: string[]) {
    const q = this.decay;
    ring(g, 0, 0, 302, "#7288c655");
    for (let i = 0; i < 88; i++)
      disk(
        g,
        320 * sin(34 * i),
        390 * cos(17 * i),
        0.8 + sin(i) ** 2,
        "#ffffff66",
      );
    if (this.binary) {
      ring(g, 0, 0, this.ringRadius, "#ffe8ab", 3);
      for (const side of [-1, 1]) {
        const r = side * this.ringRadius * 0.74 * (1 - q ** 3);
        this.sun(
          g,
          r * cos(this.a),
          r * sin(this.a),
          side === 1 ? p[0] : "#ffc458",
        );
      }
    } else {
      for (let i = 0; i < this.c.arms; i++) {
        g.beginPath();
        for (let r = 20; r <= 295; r += 3) {
          const a = this.arm(r, this.t) + (T * i) / this.c.arms;
          g.lineTo(r * cos(a), r * sin(a));
        }
        g.strokeStyle = p[i % p.length];
        g.lineWidth = 4;
        g.stroke();
      }
      if (!q) this.sun(g, 0, 0, "#ffb652");
    }
    if (q) {
      disk(g, 0, 0, 22, "#000");
      ring(g, 0, 0, 24, "white", 3);
      const pulse = max(0, 1 - 20 * Math.abs(q - 0.94));
      if (pulse > 0) disk(g, 0, 0, 260 * pulse, "#ffffffb0");
    }
  }
  sun(g: Pen, x: number, y: number, color: string) {
    g.save();
    g.shadowBlur = this.c.glow ? 30 : 0;
    g.shadowColor = color;
    disk(g, x, y, 35, color);
    disk(g, x, y, 28, "white");
    g.restore();
  }
}
