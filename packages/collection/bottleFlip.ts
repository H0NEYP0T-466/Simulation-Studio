import type { World } from "../core";
import { System, type Pen, T, dt, sin, cos, disk, line } from "./system";

const deck = 258,
  half = 51,
  foot = 114;
function support(angle: number) {
  return foot * cos(angle) + half * Math.abs(sin(angle));
}

export class BottleFlip extends System {
  hideBodies = true;
  angle = 0;
  omega = 0;
  impacts = 0;
  landedAt = -1;
  settled = false;
  private apexCue = false;
  // Gravity and launch energy set the arc. Playback is in slow motion.
  rise = 276 + this.variant * 21 - 48 * Math.tanh((this.c.gravity - 540) / 410);
  flight =
    Math.round(
      (this.c.duration * (0.665 - 0.075 * Math.tanh(this.c.speed - 1))) /
        (2 * dt),
    ) *
    2 *
    dt;
  target = 161 + this.variant * 30;
  tilt = -0.17 + 0.06 * this.variant;
  centerX(angle: number) {
    return (
      this.target +
      foot * sin(angle) +
      Math.sign(angle) * half * (1 - cos(angle))
    );
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  butterAt = -1;
  toss() {
    const b = this.balls[0],
      u = Math.min(1, this.t / this.flight);
    this.angle = T * this.c.rounds * u;
    b.x = 12 * sin(T * u);
    b.y = 175 - 4 * (this.rise + 55) * u * (1 - u);
    b.vx = (12 * T * cos(T * u)) / this.flight;
    b.vy = (-4 * (this.rise + 55) * (1 - 2 * u)) / this.flight;
    this.label = "THE PERFECT PANCAKE";
    if (u < 1) return;
    b.vx = b.vy = 0;
    if (this.landedAt < 0) {
      this.landedAt = this.t;
      this.cue(b, 4);
    }
    if (this.progress >= 0.89 && this.butterAt < 0) {
      this.butterAt = this.t;
      this.cue(b, 10, true);
      this.w.finish("BUTTER ON TOP");
    }
  }
  skillet(g: Pen) {
    const b = this.balls[0];
    const oval = (y: number, w: number, h: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(0, y, w, h, 0, 0, T);
      g.fill();
    };
    line(g, 106, 195, 285, 138, "#487ca4", 30);
    oval(210, 175, 62, "#101526");
    oval(192, 175, 62, "#334368");
    oval(192, 160, 50, "#131930");
    const h = 6 + 36 * Math.abs(cos(this.angle));
    oval(b.y + 7, 131, h, "#bd5925");
    oval(b.y, 131, h, cos(this.angle) > 0 ? "#ffbf48" : "#e99733");
    if (this.landedAt < 0) return;
    const u = Math.min(
      1,
      (this.t - this.landedAt) / (this.c.duration * 0.89 - this.flight),
    );
    const y = -245 + 399 * u * u;
    g.fillStyle = "#fff3ad";
    g.fillRect(-28, y - 24, 56, 28);
    g.fillStyle = "#ffffe6";
    g.fillRect(-28, y - 24, 56, 10);
    if (this.butterAt >= 0) {
      const q = Math.min(1, (this.t - this.butterAt) / 0.6);
      for (let i = 0; i < 14; i++)
        disk(
          g,
          155 * q * cos(i * 2.4),
          150 - 340 * q * (1 - q) * Math.abs(sin(i * 2.4)),
          5 * (1 - q),
          "#fff6c5",
        );
    }
  }
  step() {
    if (this.c.pancake) return this.toss();
    if (this.settled) return;
    const b = this.balls[0],
      u = Math.min(1, this.t / this.flight);
    if (this.landedAt < 0) {
      if (!this.apexCue && u >= 0.5) {
        this.apexCue = true;
        this.cue(b, 3);
      }
      const extra = Math.max(0, Math.min(1, (u - 0.12) / 0.76));
      this.angle =
        (T + this.tilt) * u +
        (this.c.rounds - 1) * T * (extra - sin(T * extra) / T);
      b.vx = (this.centerX(this.tilt) + 173) / this.flight;
      b.x = -173 + b.vx * this.t;
      const offset = foot - support(this.tilt);
      b.y = deck - foot + offset * u - 4 * this.rise * u * (1 - u);
      b.vy = (offset - 4 * this.rise * (1 - 2 * u)) / this.flight;
      this.label = "IN FLIGHT";
      if (u < 1) return;
      b.x = this.centerX(this.tilt);
      this.angle = this.tilt;
      this.landedAt = this.t;
      this.omega =
        (0.37 + 0.1 * this.variant) *
        Math.sqrt(Math.max(120, this.c.gravity) / 540);
      this.label = "BALANCING";
      this.cue(b, -6);
    } else {
      // Rock about the lowest corner. At each pivot exchange the new
      // contact absorbs angular energy. Stop below the visible threshold.
      const side = Math.sign(this.angle);
      const lever = side * half * cos(this.angle) - foot * sin(this.angle);
      const gravity = Math.max(120, this.c.gravity);
      const step = ((9 * dt) / this.c.duration) * Math.sqrt(540 / gravity);
      this.omega -= (gravity * lever * step) / (half ** 2 + foot ** 2 + 6000);
      this.angle += this.omega * step;
      if (side * this.angle <= 0) {
        this.impacts++;
        this.omega *= 0.51;
        this.cue(b, this.impacts * 2);
        if (Math.abs(this.omega) < 0.07 * Math.sqrt(gravity / 540)) {
          this.angle = this.omega = 0;
          this.settled = true;
        } else this.angle = Math.sign(this.omega) * 0.00001;
      }
    }
    b.x = this.centerX(this.angle);
    b.y = deck - support(this.angle);
    b.vx = b.vy = 0;
    if (this.settled) {
      this.label = "UPRIGHT";
      this.cue(b, 12, true);
      this.w.finish(this.label);
    }
  }
  paint(g: Pen) {
    if (this.c.pancake) return this.skillet(g);
    const b = this.balls[0];
    const sky = g.createLinearGradient(0, -540, 0, 470);
    sky.addColorStop(0, "#334a76");
    sky.addColorStop(1, "#10142a");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    const box = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      color: string,
    ) => {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = color;
      g.fill();
    };
    box(-317, deck, 634, 48, 14, "#de5425");
    box(-317, deck, 634, 39, 14, "#ff8438");
    line(g, -295, deck + 5, 295, deck + 5, "#ffb259", 4);
    g.beginPath();
    g.ellipse(b.x, deck + 3, 68 + (144 - b.y) * 0.1, 9, 0, 0, T);
    g.fillStyle = "#42162d54";
    g.fill();
    g.save();
    g.translate(b.x, b.y);
    g.rotate(this.angle);
    g.beginPath();
    g.moveTo(-half, foot);
    g.lineTo(-half, -35);
    g.bezierCurveTo(-half, -70, -25, -74, -25, -105);
    g.lineTo(-25, -121);
    g.lineTo(25, -121);
    g.lineTo(25, -105);
    g.bezierCurveTo(25, -74, half, -70, half, -35);
    g.lineTo(half, foot);
    g.closePath();
    g.fillStyle = "#fff4e1";
    g.fill();
    const slosh = this.landedAt < 0 ? 6 * sin(this.angle * 2) : this.angle * 36;
    g.beginPath();
    g.moveTo(-44, 106);
    g.lineTo(-44, 16 + slosh);
    g.bezierCurveTo(-15, 9, 18, 25, 44, 16 - slosh);
    g.lineTo(44, 106);
    g.fillStyle = "#32baed";
    g.fill();
    box(-44, 91, 88, 15, 4, "#129bd7");
    line(g, -34, 39, -34, 80, "#aaf2ff", 5);
    box(-31, -140, 62, 28, 5, "#ff465e");
    for (let x = -22; x <= 22; x += 11) line(g, x, -135, x, -120, "#cb2443", 3);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 10 : 29;
      g.lineTo(r * cos((i * T) / 8), -18 + r * sin((i * T) / 8));
    }
    g.fillStyle = "#ff8039";
    g.fill();
    g.restore();
    if (this.landedAt >= 0) {
      const q = ((this.t - this.landedAt) / this.c.duration) * 4;
      if (q < 1)
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4 + this.variant;
          disk(
            g,
            this.target + sin(a) * (56 + q * 98),
            deck - q * (220 + 95 * cos(a)) + 310 * q * q,
            4 * (1 - q),
            i % 2 ? "#fffdd3" : "#ffbf33",
          );
        }
    }
  }
}
