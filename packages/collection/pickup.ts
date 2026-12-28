import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  min,
  max,
  sin,
  cos,
  disk,
  line,
  hue,
} from "./system";

function smooth(x: number) {
  const t = min(1, max(0, x));
  return t * t * (3 - 2 * t);
}
export class ConveyorPick extends System {
  hideBodies = true;
  readonly target = Math.floor(this.w.rng() * this.c.count);
  readonly side = this.w.rng() < 0.5 ? -1 : 1;
  readonly size = this.c.radius * 3;
  readonly pitch = 2 * this.size + 36 * this.c.spread;
  readonly travel = this.pitch * (3 + this.c.speed);
  readonly stop = 0.52 + 0.04 * this.variant;
  depth = 0;
  grip = 0;
  held = false;
  shift = 0;
  private lastRoller = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const t = this.progress - this.stop;
    this.shift = (this.side * this.travel * min(0, t)) / this.stop;
    const roller = Math.floor(this.shift / 44);
    if (this.t > 0 && roller !== this.lastRoller)
      this.cue(this.balls[this.target], -9);
    this.lastRoller = roller;
    this.depth = smooth((t + 0.15) / 0.15) - smooth((t - 0.08) / 0.23);
    this.grip = smooth(t / 0.08);
    const b = this.balls[this.target];
    // Position on a cyclic belt until both jaws close around the centered item.
    const width = this.pitch * this.c.count;
    for (const item of this.balls) {
      const x = this.shift + (item.id - this.target) * this.pitch;
      item.x = min(470, max(-470, x - width * Math.round(x / width)));
      item.y = 116 - this.size;
      item.vx = item.vy = 0;
    }
    if (!this.held && this.grip === 1 && Math.abs(b.x) < 1) {
      this.held = true;
      this.cue(b, 6, true);
    }
    if (this.held) b.y -= 270 * (1 - this.depth);
    this.label = this.held ? "FOUND IT" : "WATCH THE BELT";
    if (this.held && this.depth === 0 && !this.w.result)
      this.w.finish("FOUND IT", true, b);
  }
  paint(g: Pen) {
    const r = this.size,
      y = 116 - r - 270 * (1 - this.depth),
      gap = r + 24 * (1 - this.grip);
    g.fillStyle = "#155d95";
    g.fillRect(-370, 120, 740, 60);
    for (let i = -9; i <= 9; i++) {
      const x = 44 * i + (this.shift % 44);
      disk(g, x, 150, 19, "#58b8ee");
      disk(g, x, 150, 6, "#ecffff");
    }
    for (const b of this.balls) {
      if (Math.abs(b.x) > 410) continue;
      if (b.id !== this.target) {
        g.fillStyle = "#fd9445";
        g.fillRect(b.x - r, b.y - r, 2 * r, 2 * r);
        g.fillStyle = "#ffcc7c";
        g.fillRect(b.x - r * 0.24, b.y - r, 0.48 * r, 2 * r);
      } else {
        g.fillStyle = hue(145 + this.variant * 44);
        g.beginPath();
        for (let i = 0; i < 6; i++)
          g.lineTo(b.x + r * cos((T * i) / 6), b.y + r * sin((T * i) / 6));
        g.closePath();
        g.fill();
        for (const s of [-1, 1])
          disk(g, b.x + s * r * 0.36, b.y - r * 0.12, r * 0.12, "#112739");
      }
    }
    line(g, 0, -420, 0, y - r - 24, "#2d4262", 28);
    for (const s of [-1, 1])
      line(g, s * r * 0.9, y - r - 24, s * gap, y + 5, "#fff7dc", 9);
    line(g, -r, y - r - 26, r, y - r - 26, "#51caff", 26);
  }
}

export class LevelBars extends System {
  hideBodies = true;
  readonly offset = 0.21 + this.w.rng() * 0.12;
  perfect = false;
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const phase =
      PI *
      (this.offset +
        (this.c.rounds - this.offset) * min(1, this.progress / 0.94));
    const wave = sin(phase),
      lock = Math.abs(wave) < 0.085;
    if (lock && !this.perfect) this.cue(this.balls[0], 8, true);
    this.perfect = lock;
    for (const b of this.balls) {
      b.x = 570 * ((b.id + 0.5) / this.c.count - 0.5);
      b.y = lock ? 0 : wave * 202 * cos(phase + (T * b.id) / this.c.count);
      b.vx = b.vy = 0;
    }
    if (this.c.alignment_mode === "Marble rails") {
      for (const b of this.balls) [b.x, b.y] = [b.y, b.x];
    }
    this.label = lock ? "PERFECT" : "PAUSE";
    if (this.progress >= 0.94 && !this.w.result) this.w.finish("PERFECT");
  }
  paint(g: Pen) {
    if (this.c.alignment_mode === "Marble rails") {
      line(g, 0, -309, 0, 309, "#fffcee", 3);
      const r = min(this.c.radius, 248 / this.c.count);
      for (const b of this.balls) {
        line(g, -265, b.y, 265, b.y, "#899bc855", 2);
        disk(
          g,
          b.x,
          b.y,
          r,
          this.perfect ? "#47ffbb" : hue(165 + (255 * b.id) / this.c.count),
        );
        disk(g, b.x - r * 0.27, b.y - r * 0.36, r * 0.28, "#ffffffa0");
      }
      return;
    }
    const width = 470 / this.c.count;
    for (const b of this.balls) {
      g.fillStyle = this.perfect
        ? "#45e2ac"
        : hue(174 + (152 * b.id) / this.c.count);
      g.beginPath();
      g.roundRect(
        b.x - width / 2,
        b.y,
        width,
        256 - b.y,
        min(width / 4, this.c.radius),
      );
      g.fill();
    }
    line(g, -316, 0, 316, 0, "#ffffef", 4);
  }
}
