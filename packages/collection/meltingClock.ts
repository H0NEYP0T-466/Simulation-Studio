import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  sin,
  cos,
  min,
  max,
  disk,
  line,
  text,
} from "./system";

const ink = "#19142b";
export class MeltingClock extends System {
  hideBodies = true;
  readonly startHour = Math.floor(this.w.rng() * 12);
  readonly delay = 0.17 + 0.06 * this.w.rng();
  readonly tilt = 0.53 + this.w.rng() * 0.17;
  private lastTick = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  get melt() {
    const u = max(
      0,
      min(1, (this.progress - this.delay) / (0.93 - this.delay)),
    );
    return u * u * (3 - 2 * u);
  }
  // The shelf supports the left side. Stretch the exposed sector of the
  // dial most strongly near four o'clock, including the numerals and hands.
  point(angle: number, length = 1) {
    const x = sin(angle) * length,
      y = -cos(angle) * length;
    const lobe = max(0, x * cos(this.tilt) + y * sin(this.tilt));
    const drag = this.melt * lobe ** 3;
    return {
      x: -32 + 94 * this.c.spread * this.melt + 192 * x + 34 * drag,
      y: -65 + 192 * y + drag * (168 + this.c.pull * 2),
    };
  }
  step() {
    for (const b of this.balls) {
      const p = this.point(((b.id + 1) * T) / this.balls.length, 0.876);
      b.x = p.x;
      b.y = p.y;
      b.vx = b.vy = 0;
    }
    const beat = Math.floor(this.a * 2);
    if (beat !== this.lastTick) {
      this.lastTick = beat;
      this.cue(this.balls[beat % this.balls.length], beat % 2 ? 3 : 7);
    }
    if (this.melt >= 1 && !this.w.result) {
      this.cue(this.balls[0], 10, true);
      this.w.finish("MELTED");
    }
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -640, 0, 640);
    sky.addColorStop(0, "#ebb073");
    sky.addColorStop(1, "#8b4d80");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.save();
    g.scale(1, min(1, (g.canvas.height / g.canvas.width) * 0.64));
    g.fillStyle = "#653041";
    g.fillRect(-1500, 128, 1572, 45);
    line(g, -1500, 128, 70, 128, "#814254", 6);
    g.beginPath();
    for (let i = 0; i <= 180; i++) {
      const { x, y } = this.point((i * T) / 180);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fillStyle = "#fff4d6";
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 12;
    g.stroke();
    for (const b of this.balls) {
      if (this.balls.length > 24) disk(g, b.x, b.y, 3, ink);
      else
        text(
          g,
          b.x,
          b.y,
          String(b.id + 1),
          ink,
          min(32, 360 / this.balls.length),
        );
    }
    const hub = this.point(0, 0);
    for (const [length, angle] of [
      [0.78, (this.a * T) / 2.8],
      [0.53, ((this.startHour + this.a / 16) * T) / 12],
    ]) {
      g.beginPath();
      g.moveTo(hub.x, hub.y);
      for (let i = 1; i <= 18; i++) {
        const p = this.point(angle, (length * i) / 18);
        g.lineTo(p.x, p.y);
      }
      g.strokeStyle = "#ef4b60";
      g.lineWidth = 9;
      g.stroke();
    }
    disk(g, hub.x, hub.y, 15, ink);
    g.restore();
  }
}
