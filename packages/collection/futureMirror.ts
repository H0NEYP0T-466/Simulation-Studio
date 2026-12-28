import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  sin,
  min,
  max,
  line,
  disk,
  text,
} from "./system";

export class FutureMirror extends System {
  hideBodies = true;
  readonly phase = this.w.rng() * 0.45;
  readonly direction = this.w.rng() < 0.5 ? -1 : 1;
  readonly r = this.c.radius * 3.4;
  readonly switchAt = 0.36 + 0.04 * this.w.rng();
  private beat = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  get lead() {
    const p = min(1, max(0, (this.progress - this.switchAt) / 0.085));
    return this.c.spread * p * p * (3 - 2 * p);
  }
  pose(beat: number) {
    const f = beat - Math.floor(beat);
    return {
      x:
        this.direction *
        (231 - this.r) *
        sin(this.phase + beat * 2.35 * this.c.speed),
      y: 313 - this.r - 4 * f * (1 - f) * 72,
    };
  }
  get now() {
    return this.pose(this.progress * this.c.rounds);
  }
  get reflection() {
    const p = this.pose(this.progress * this.c.rounds + this.lead);
    return { x: p.x, y: p.y - 254 };
  }
  step() {
    const q = this.progress * this.c.rounds;
    const current = this.now,
      mirror = this.reflection;
    for (const b of this.balls) {
      const p = b.id === 0 ? current : mirror;
      b.x = p.x;
      b.y = p.y;
      b.vx = b.vy = 0;
    }
    if (Math.floor(q) > this.beat) {
      this.beat = Math.floor(q);
      this.cue(this.balls[0], 5);
    }
    this.label = this.lead === 0 ? "NOW" : "ONE BEAT AHEAD";
    if (this.progress >= 0.88 && this.lead === this.c.spread)
      this.w.finish("ONE BEAT AHEAD");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -640, 0, 640);
    sky.addColorStop(0, "#13142b");
    sky.addColorStop(1, "#1d3252");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.beginPath();
    g.roundRect(-247, -355, 494, 510, 31);
    g.fillStyle = "#2b405e";
    g.fill();
    g.strokeStyle = "#a273f9";
    g.lineWidth = 13;
    g.stroke();
    for (let i = 0; i < 3; i++)
      line(g, -122 + 23 * i, -302, -235 + 23 * i, -87, "#63daf345", 8);
    text(g, 0, -270, this.label, "#fffcf4", 25);
    const real = this.now;
    g.fillStyle = "#0f172e";
    g.beginPath();
    g.ellipse(
      real.x,
      321,
      this.r * (0.9 + 0.003 * (real.y - 190)),
      10,
      0,
      0,
      T,
    );
    g.fill();
    const draw = (x: number, y: number, cyan: boolean) => {
      const r = this.r;
      const glass = g.createRadialGradient(
        x - 0.42 * r,
        y - 0.42 * r,
        0,
        x,
        y,
        r,
      );
      glass.addColorStop(0, "#ffffff");
      glass.addColorStop(0.22, cyan ? "#47ffff" : "#ff547a");
      glass.addColorStop(0.8, cyan ? "#0b5375" : "#8a183a");
      glass.addColorStop(1, cyan ? "#32cee9" : "#fa3649");
      g.fillStyle = glass;
      g.beginPath();
      g.arc(x, y, r, 0, T);
      g.fill();
      disk(g, x - 0.42 * r, y - 0.42 * r, 0.11 * r, "#ffffff");
      g.beginPath();
      g.arc(x, y, 0.8 * r, 0.11 * PI, 0.41 * PI);
      g.lineWidth = 3;
      g.strokeStyle = "#ffffff5e";
      g.stroke();
    };
    draw(real.x, real.y, false);
    draw(this.reflection.x, this.reflection.y, true);
  }
}
