import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  sin,
  cos,
  min,
  max,
  dt,
  disk,
  ring,
  line,
  hue,
} from "./system";

export class PlusArena extends System {
  hideBodies = true;
  active: number;
  readonly radius: number;
  readonly targets: { x: number; y: number; ready: number }[];
  private get waves() {
    return (
      !this.c.nested_targets &&
      !this.c.line_targets &&
      this.c.wave_targets &&
      !this.c.center_target &&
      !this.c.twin_orbits
    );
  }
  private waveSpeeds: number[] = [];
  private pairSpeeds: { x: number; y: number }[] = [];
  private angularSpeed = this.c.speed;
  private heads = new Int32Array(32 * 32);
  private next: Int32Array;

  constructor(w: World) {
    super(w);
    this.active = min(this.c.starters, this.balls.length);
    this.radius = min(this.c.radius, 14.5, 218 / Math.sqrt(this.c.count));
    this.targets = Array.from(
      {
        length:
          this.c.arms +
          (this.c.paired_targets ||
          this.c.pulse_targets ||
          this.c.nested_targets ||
          this.c.line_targets
            ? 0
            : this.c.twin_orbits
              ? 2
              : this.c.center_target
                ? 1
                : 0),
      },
      () => ({
        x: 0,
        y: 0,
        ready: 0,
      }),
    );
    this.next = new Int32Array(this.balls.length);
    this.orbit();
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      const t = (T * b.id) / this.active - 0.75;
      const radius = this.c.twin_orbits
        ? 151 + 16 * sin(b.id + this.c.seed)
        : 89;
      b.x = radius * cos(t);
      b.y = radius * sin(t);
      b.vx = 238 * cos(t) - 175 * sin(t);
      b.vy = 238 * sin(t) + 175 * cos(t);
    }
    this.label = String(this.active);
  }

  private get mirrored() {
    return (
      !this.c.nested_targets &&
      !this.c.line_targets &&
      !this.waves &&
      !this.c.center_target &&
      this.c.mirror_targets &&
      this.targets.length === 2
    );
  }
  private turnRate(i: number) {
    if (this.c.nested_targets) return this.c.speed * (i % 2 ? -3.8 : 2.86);
    return !this.c.line_targets && this.c.twin_orbits && i >= this.c.arms
      ? -1.2 * this.angularSpeed
      : this.angularSpeed;
  }
  get grouped() {
    return this.c.cluster_targets || this.c.shuttle_targets;
  }
  private orbit() {
    if (this.c.shuttle_targets) {
      const phase = this.a * 1.6 + this.variant;
      for (const [i, p] of this.targets.entries()) {
        const scale = i === 0 ? -154 : 140;
        p.x =
          i === 0
            ? 0
            : 260 * ((i - 1) / Math.max(1, this.targets.length - 2) - 0.5);
        p.y = scale * sin(phase);
        const v = (this.pairSpeeds[i] ??= { x: 0, y: 0 });
        v.x = 0;
        v.y = scale * 1.6 * this.c.speed * cos(phase);
      }
      return;
    }
    if (this.grouped) {
      const theta = this.a * 1.31 + this.variant,
        rate = this.c.speed * 1.31;
      for (const [i, p] of this.targets.entries()) {
        const a = theta * 1.57 + (T * i) / this.targets.length,
          reach = Math.min(112, 80 + this.targets.length * 4);
        p.x = 92 * cos(theta) + reach * cos(a);
        p.y = 92 * sin(theta) + reach * sin(a);
        const v = (this.pairSpeeds[i] ??= { x: 0, y: 0 });
        v.x = -rate * (92 * sin(theta) + 1.57 * reach * sin(a));
        v.y = rate * (92 * cos(theta) + 1.57 * reach * cos(a));
      }
      return;
    }
    if (this.c.pulse_targets) {
      const phase = this.a * 2.15 + this.variant * 0.25,
        distance = 136 + 72 * cos(phase),
        rate = -72 * 2.15 * this.c.speed * sin(phase);
      for (const [i, p] of this.targets.entries()) {
        const spin = this.c.pulse_spin ? this.c.speed * 0.82 : 0,
          theta = (T * (i + 0.5)) / this.targets.length + spin * this.t;
        p.x = distance * cos(theta);
        p.y = distance * sin(theta);
        const v = (this.pairSpeeds[i] ??= { x: 0, y: 0 });
        v.x = rate * cos(theta) - spin * p.y;
        v.y = rate * sin(theta) + spin * p.x;
      }
      return;
    }
    if (this.grouped || this.c.paired_targets || this.c.pulse_targets) {
      // Opposite targets translate together while their common axis rocks slightly.
      const pairs = Math.ceil(this.targets.length / 2);
      for (let k = 0; k < pairs; k++) {
        const a = (Math.PI * k) / pairs,
          u = this.a * 2.9 + a + 0.12 * this.variant;
        const slide = 85 * sin(u),
          drift = 39 * sin(this.a * 1.7 + 2 * a);
        const slideRate = 85 * 2.9 * cos(u) * this.c.speed;
        const driftRate = 39 * 1.7 * cos(this.a * 1.7 + 2 * a) * this.c.speed;
        const tilt = a + 0.14 * sin(this.a * 1.2);
        const rate = 0.14 * 1.2 * this.c.speed * cos(this.a * 1.2);
        for (let i = k * 2; i < Math.min(this.targets.length, k * 2 + 2); i++) {
          const d = i % 2 ? 149 : -149,
            p = this.targets[i];
          p.x = slide * cos(a) - drift * sin(a) + d * cos(tilt);
          p.y = slide * sin(a) + drift * cos(a) + d * sin(tilt);
          const v = (this.pairSpeeds[i] ??= { x: 0, y: 0 });
          v.x = slideRate * cos(a) - driftRate * sin(a) - d * rate * sin(tilt);
          v.y = slideRate * sin(a) + driftRate * cos(a) + d * rate * cos(tilt);
        }
      }
      return;
    }
    if (this.c.nested_targets) {
      // Alternate between two concentric tracks. Each track keeps its own speed.
      for (let i = 0; i < this.targets.length; i++) {
        const inner = i % 2 === 1;
        const n = inner
          ? Math.floor(this.targets.length / 2)
          : Math.ceil(this.targets.length / 2);
        const radius = inner ? 79 : 188;
        const a =
          (inner ? 2.1 : -1.05) +
          this.variant * 0.35 +
          this.t * this.turnRate(i) +
          (T * Math.floor(i / 2)) / n;
        this.targets[i].x = radius * cos(a);
        this.targets[i].y = radius * sin(a);
      }
      return;
    }
    if (this.c.line_targets) {
      const phase = this.a * 0.94,
        angle = -0.32 + 1.8 * sin(phase);
      this.angularSpeed = 1.8 * 0.94 * this.c.speed * cos(phase);
      for (let i = 0; i < this.targets.length; i++) {
        const d = -204 + (408 * i) / max(1, this.targets.length - 1);
        this.targets[i].x = d * cos(angle);
        this.targets[i].y = d * sin(angle);
      }
      return;
    }
    if (this.c.twin_orbits) {
      // Both orbits rock together. The inner pair counter-rotates 20% faster.
      const phase =
        0.73 * this.a + (0.25 * (1 - cos(Math.min(Math.PI, 1.7 * this.a)))) / 2;
      const swing = 2 * sin(phase);
      this.angularSpeed =
        2 *
        cos(phase) *
        this.c.speed *
        (0.73 + 0.2125 * sin(Math.min(Math.PI, 1.7 * this.a)));
      for (let i = 0; i < this.targets.length; i++) {
        const inner = i >= this.c.arms;
        const angle = inner
          ? 0.85 - 1.2 * swing + (i - this.c.arms) * Math.PI
          : -0.72 + swing + (i * T) / this.c.arms;
        const radius = inner ? 85 : 212;
        this.targets[i].x = radius * cos(angle);
        this.targets[i].y = radius * sin(angle);
      }
      return;
    }
    let angle = this.a - 0.75;
    if (this.c.center_target) {
      // The extra target stays at the origin. The others reverse together.
      const phase = this.a + 0.82 * sin(this.a / 2);
      angle = 0.71 + 2.4 * sin(phase);
      this.angularSpeed =
        2.4 * cos(phase) * this.c.speed * (1 + 0.41 * cos(this.a / 2));
    }
    const radius = this.c.center_target ? 158 : 146;
    for (let i = 0; i < this.c.arms; i++) {
      if (this.waves) {
        const column = i - (this.c.arms - 1) / 2;
        const phase = 2.7 * this.a + 1.9 * column;
        this.targets[i].x = (column * 298) / max(1, this.c.arms - 1);
        this.targets[i].y = 156 * sin(phase);
        this.waveSpeeds[i] = 156 * 2.7 * this.c.speed * cos(phase);
        continue;
      }
      if (this.mirrored) {
        this.targets[i].x = (i ? 1 : -1) * (145 + 64 * cos(this.a));
        this.targets[i].y = 78 * sin(this.a);
        continue;
      }
      const t = this.c.center_target
        ? angle + (i * T) / this.c.arms
        : this.a + (i * T) / this.c.arms - 0.75;
      this.targets[i].x = radius * cos(t);
      this.targets[i].y = radius * sin(t);
    }
  }

  private hit(i: number, j: number) {
    const b = this.balls[i],
      p = this.targets[j];
    const x = b.x - p.x,
      y = b.y - p.y,
      reach = 28 + this.radius;
    if (x * x + y * y >= reach * reach) return;
    const d = Math.sqrt(x * x + y * y) || 1,
      nx = x / d,
      ny = y / d;
    b.x = p.x + reach * nx;
    b.y = p.y + reach * ny;
    const speed =
      this.grouped || this.c.paired_targets || this.c.pulse_targets
        ? nx * this.pairSpeeds[j].x + ny * this.pairSpeeds[j].y
        : this.waves
          ? ny * this.waveSpeeds[j]
          : this.turnRate(j) *
            (this.mirrored
              ? nx * (j ? -64 : 64) * sin(this.a) + ny * 78 * cos(this.a)
              : ny * p.x - nx * p.y);
    if (
      !this.bounce(b, nx, ny, speed, 0.91) ||
      this.t < p.ready ||
      this.active >= this.balls.length
    )
      return;
    const child = this.balls[this.active++];
    p.ready =
      this.t +
      (this.c.duration / 10) *
        max(
          this.grouped || this.c.paired_targets || this.c.pulse_targets
            ? 0.016 * this.targets.length
            : this.c.nested_targets
              ? (0.03 * this.targets.length) / 2
              : this.c.twin_orbits
                ? 0.105
                : this.c.center_target
                  ? 0.102
                  : this.mirrored || this.waves
                    ? 0.043
                    : 0.07,
          (this.c.nested_targets ? 0.14 : 0.2) / Math.sqrt(this.active),
        );
    const angle = Math.atan2(y, x) + (this.w.rng() < 0.5 ? -1 : 1) * 0.93;
    child.x = p.x + (reach + 1) * cos(angle);
    child.y = p.y + (reach + 1) * sin(angle);
    child.vx = 320 * cos(angle);
    child.vy = 320 * sin(angle);
    child.hidden = false;
    child.ready = this.t + 0.14;
    this.w.emit("split", child);
  }

  private separate() {
    // A 32-unit cell is wider than the largest allowed marble.
    this.heads.fill(-1);
    const width = 2 * this.radius;
    for (let i = 0; i < this.active; i++) {
      const b = this.balls[i];
      const cell = 16 + Math.floor(b.x / 32) + 32 * (16 + Math.floor(b.y / 32));
      for (let row = cell - 32; row <= cell + 32; row += 32)
        for (let k = row - 1; k <= row + 1; k++)
          for (let j = this.heads[k]; j >= 0; j = this.next[j]) {
            const q = this.balls[j],
              x = b.x - q.x,
              y = b.y - q.y,
              d2 = x * x + y * y;
            if (d2 >= width * width || !d2) continue;
            const d = Math.sqrt(d2),
              nx = x / d,
              ny = y / d,
              shift = (width - d) * 0.5;
            b.x += shift * nx;
            b.y += shift * ny;
            q.x -= shift * nx;
            q.y -= shift * ny;
            const impulse =
              min(0, (b.vx - q.vx) * nx + (b.vy - q.vy) * ny) *
              (this.w.result?.success ? 0.55 : 0.93);
            b.vx -= nx * impulse;
            b.vy -= ny * impulse;
            q.vx += nx * impulse;
            q.vy += ny * impulse;
          }
      this.next[i] = this.heads[cell];
      this.heads[cell] = i;
    }
  }

  step() {
    this.orbit();
    const n = this.active;
    for (let i = 0; i < n; i++) {
      const b = this.balls[i];
      if (this.w.result) {
        this.move(b, 1500);
        continue;
      }
      // The orbiting bumpers pull in stragglers as the deadline approaches.
      const pull =
        20 + 160 * max(0, this.progress - this.active / this.balls.length);
      const j = i % this.targets.length;
      const target = this.targets[j];
      if (this.grouped || this.c.paired_targets || this.c.pulse_targets) {
        const v = this.pairSpeeds[j];
        b.vx += dt * pull * (target.x - b.x + 0.06 * v.x);
        b.vy += dt * pull * (target.y - b.y + 0.06 * v.y);
      } else if (this.waves) {
        b.vx += dt * pull * (target.x - b.x);
        b.vy += dt * pull * (target.y - b.y + 0.06 * this.waveSpeeds[j]);
      } else {
        b.vx +=
          dt * pull * (target.x - b.x - 0.06 * this.turnRate(j) * target.y);
        b.vy +=
          dt * pull * (target.y - b.y + 0.06 * this.turnRate(j) * target.x);
      }
      this.move(b, 235);
      this.contain(b, 305);
      for (let j = 0; j < this.targets.length; j++) this.hit(i, j);
    }
    this.separate();
    // Resolving overlaps can push the bottom layer back through the floor.
    if (this.w.result) {
      for (const b of this.balls) {
        if (Math.abs(b.x) > 340 - this.radius) {
          b.x = Math.sign(b.x) * (340 - this.radius);
          if (b.x * b.vx > 0) b.vx *= -0.66;
        }
        if (b.y > 409 - this.radius) {
          b.y = 409 - this.radius;
          if (b.vy > 0) b.vy *= -0.33;
          b.vx *= 0.91;
        }
      }
    }
    this.label = String(this.active);
    if (this.finite && !this.w.result && this.active === this.balls.length) {
      this.w.finish("NO ROOM LEFT");
      for (const b of this.balls) {
        const scale = 610 / (Math.hypot(b.x, b.y) || 1);
        b.vx = scale * b.x;
        b.vy = scale * b.y - 120;
      }
    }
  }

  paint(g: Pen) {
    if (!this.w.result) {
      ring(g, 0, 0, 305, "#fff6de", 4);
      for (const { x, y, ready } of this.targets) {
        disk(g, x, y, 28, ready > this.t ? "#158471" : "#111426");
        ring(g, x, y, 28, "#fff6de", 4);
        line(g, x - 13, y, x + 13, y, "#42f1c3", 8);
        line(g, x, y - 13, x, y + 13, "#42f1c3", 8);
      }
    }
    for (let i = 0; i < this.active; i++) {
      const b = this.balls[i],
        r = this.radius;
      disk(
        g,
        b.x,
        b.y,
        r,
        hue(
          (this.grouped || this.c.paired_targets || this.c.pulse_targets
            ? 108
            : this.c.nested_targets
              ? 68
              : this.c.twin_orbits
                ? 338
                : this.waves
                  ? 305
                  : this.c.center_target
                    ? 265
                    : this.mirrored
                      ? 218
                      : 170) +
            (360 * i) / this.c.count,
          54,
        ),
      );
      disk(g, b.x - r * 0.31, b.y - r * 0.35, r * 0.29, "#ffffffa6");
      if ((b.ready ?? 0) > this.t) ring(g, b.x, b.y, r + 3, "#fff6dc", 2);
    }
  }
}
