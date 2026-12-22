import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  dt,
  cos,
  sin,
  min,
  abs,
  floor,
  ring,
  disk,
  line,
} from "./system";

export class DrainDrum extends System {
  phase: number[] = [];
  rates: number[] = [];
  active = min(this.c.count, 16);
  opened?: number;
  discharged = 0;
  get center() {
    return -70;
  }
  get rotor() {
    return this.a * 1.1;
  }
  get halfGap() {
    return (this.c.gap * T) / 720;
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      this.phase.push(w.rng() * T);
      this.rates.push(0.48 + 0.55 * w.rng());
      b.hidden = b.id >= this.active;
      b.ready = this.c.duration * 0.08 * w.rng();
      b.size = this.c.radius;
    }
    this.step();
  }
  step() {
    const { w, c } = this;
    const total = this.active;
    for (let i = 0; i < total; i++) {
      const b = this.balls[i];
      if (b.lane) {
        if (b.lane === 2) continue;
        this.move(b, 1200);
        if (abs(b.x) > 141) {
          b.x = 141 * Math.sign(b.x);
          b.vx *= -0.4;
        }
        const y = 370 - 15 * floor(this.discharged / 18);
        if (b.y >= y) {
          b.x = ((this.discharged % 18) - 8.5) * 15;
          b.y = y;
          b.lane = 2;
          b.size = 7;
          this.discharged++;
        }
        continue;
      }
      const r = 232 - 25 * (b.id % 3);
      const before = this.phase[i];
      const angle = (this.phase[i] =
        before -
        this.rates[i] * c.speed * dt * (this.opened === undefined ? 1 : 3.9));
      b.x = r * cos(angle);
      b.y = this.center + r * sin(angle);
      if (this.opened !== undefined) {
        if (sin(angle) > cos(this.halfGap)) {
          b.lane = 1;
          b.vx = -210 + w.rng() * 170;
          b.vy = 450;
          this.cue(b, i % 9, true);
        }
        continue;
      }
      // The two opposed mouths cross a given bead once per half revolution.
      if (this.active === c.count || this.t < b.ready!) continue;
      if (
        floor((before - this.rotor + c.speed * dt * 1.1) / PI) ===
        floor((angle - this.rotor) / PI)
      )
        continue;
      const child = this.balls[this.active++];
      child.hidden = false;
      child.trail = [];
      child.x = b.x;
      child.y = b.y;
      this.phase[child.id] = angle;
      b.ready = child.ready =
        this.t + c.duration * 0.235 * (0.8 + 0.4 * w.rng());
      w.emit("split", b);
    }
    if (this.active === c.count && this.opened === undefined) {
      this.opened = this.t;
      w.emit("burst", this.balls[0]);
    }
    this.label =
      this.opened === undefined
        ? this.active + " / " + c.count + " MARBLES"
        : this.discharged + " DISCHARGED";
    if (this.discharged === c.count) w.finish(c.count + " DRAINED");
  }
  paint(g: Pen, p: string[]) {
    const y = this.center;
    const h = this.opened === undefined ? 0 : this.halfGap;
    g.save();
    g.translate(0, y);
    ring(g, 0, 0, 256, "#42586d", 21, PI / 2 + h, T + PI / 2 - h);
    ring(g, 0, 0, 245, "#ced4db", 3, PI / 2 + h, T + PI / 2 - h);
    if (this.opened !== undefined) g.globalAlpha = 0.22;
    ring(g, 0, 0, 125, "#8194ab", 13);
    for (let j = 0; j < 3; j++) {
      const a = this.rotor + (T * j) / 3;
      line(g, 0, 0, 125 * cos(a), 125 * sin(a), "#aab5ca", 12);
    }
    disk(g, 0, 0, 48, "#303a4c");
    ring(g, 0, 0, 48, p[0], 4);
    for (const a of [this.rotor, this.rotor + PI]) {
      for (const sign of [-1, 1])
        line(
          g,
          125 * cos(a + sign * 0.17),
          125 * sin(a + sign * 0.17),
          208 * cos(a + sign * 0.29),
          208 * sin(a + sign * 0.29),
          p[1],
          6,
        );
    }
    g.restore();
    if (!h) line(g, -147, 143, 147, 143, "#e4ae52", 13);
    for (const s of [-1, 1]) line(g, s * 158, 157, s * 158, 386, "#adbada", 6);
    line(g, -158, 386, 158, 386, p[0], 7);
  }
}
