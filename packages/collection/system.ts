import type { World, Body, Scene } from "../core";
import { questions } from "../variation";

export type Pen = CanvasRenderingContext2D;
export type Marble = Body & {
  hidden?: boolean;
  size?: number;
  tint?: number;
  mark?: string;
  ready?: number;
  level?: number;
};
export const PI = Math.PI,
  T = PI * 2,
  dt = 1 / 240;
export const { sin, cos, hypot, abs, max, min, sqrt, floor, atan2 } = Math;
export function line(
  g: Pen,
  x: number,
  y: number,
  u: number,
  v: number,
  color: string,
  width = 3,
) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
export function disk(g: Pen, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, T);
  g.fill();
}
export function ring(
  g: Pen,
  x: number,
  y: number,
  r: number,
  color: string,
  width = 2,
  a = 0,
  end = T,
) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.arc(x, y, r, a, end);
  g.stroke();
}
export function text(
  g: Pen,
  x: number,
  y: number,
  value: string,
  color = "white",
  size = 21,
) {
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold " + size + "px monospace";
  g.fillText(value, x, y, 600);
}
export function hue(h: number, l = 65) {
  return "hsl(" + h + " 94% " + l + "%)";
}
export class System {
  w: World;
  c: Scene;
  kind: string;
  balls: Marble[];
  label = "";
  hideBodies = false;
  cards: string[];
  // Independent of pool size and simulation event order. Zero preserves classic motion.
  variant: number;
  constructor(w: World) {
    this.w = w;
    this.c = w.c;
    this.cards = questions(w.c);
    this.variant =
      w.c.variation === "Dynamic"
        ? ((Math.imul(w.c.seed, 2654435761) >>> 0) / 4294967296) * 2 - 1
        : 0;
    this.kind = w.c.template;
    this.balls = w.bodies;
  }
  get finite() {
    return this.w.finite;
  }
  get t() {
    return this.w.time;
  }
  get a() {
    return this.t * this.c.speed;
  }
  // Keep round boundaries stable and reserve a readable final reveal.
  get cycle() {
    const q = min(0.999999, this.progress) * this.c.rounds;
    if (!this.finite || q < this.c.rounds - 0.55) return q;
    return this.c.rounds - 1 + min(0.999999, 0.45 + ((q % 1) - 0.45) * 1.4);
  }
  get progress() {
    return this.t / this.c.duration;
  }
  cue(b: Marble, note?: number, point = false) {
    const count = this.w.events.length;
    this.w.emit(point ? "escape" : "impact", b);
    if (note !== undefined && count < this.w.events.length)
      this.w.events[count].hz = 220 * 2 ** ((note + this.c.pitch) / 12);
  }
  move(b: Marble, gravity = 0) {
    b.vy += dt * gravity;
    const s = max(1, hypot(b.vx, b.vy) / 980);
    b.vx /= s;
    b.vy /= s;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  bounce(
    b: Marble,
    nx: number,
    ny: number,
    speed = 0,
    restitution = this.c.bounce,
  ) {
    const dot = b.vx * nx + b.vy * ny - speed;
    if (dot < 0) {
      b.vx -= (1 + restitution) * dot * nx;
      b.vy -= (1 + restitution) * dot * ny;
    }
    return dot < -18;
  }
  contain(b: Marble, r = 305, speed = 0) {
    const d = hypot(b.x, b.y),
      limit = r - (b.size ?? this.c.radius);
    if (d <= limit) return false;
    const x = b.x / d,
      y = b.y / d;
    b.x = x * limit;
    b.y = y * limit;
    return this.bounce(b, -x, -y, -speed);
  }
  box(b: Marble, width = 300, height = 300) {
    const r = b.size ?? this.c.radius;
    let hit = false;
    if (abs(b.x) > width - r) {
      const dir = Math.sign(b.x);
      b.x = dir * (width - r);
      hit = this.bounce(b, -dir, 0);
    }
    if (abs(b.y) > height - r) {
      const dir = Math.sign(b.y);
      b.y = dir * (height - r);
      hit = this.bounce(b, 0, -dir) || hit;
    }
    return hit;
  }
  launch(b: Marble, v = 350) {
    const a = T * this.w.rng();
    b.vx = cos(a) * v;
    b.vy = sin(a) * v;
    b.trail = [];
  }
}
export interface Simulation extends System {
  outcome?():
    | {
        active: number;
        splits: number;
        coverage: number;
        burstAt: number | null;
      }
    | undefined;
  step(): void;
  paint(g: Pen, p: string[]): void;
}
