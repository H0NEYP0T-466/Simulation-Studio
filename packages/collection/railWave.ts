import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  sin,
  cos,
  disk,
  ring,
  hue,
  line,
  min,
  max,
} from "./system";

export class RailWave extends System {
  hideBodies = true;
  label = "WAIT FOR THE ALIGNMENT";
  circle = this.c.alignment_mode === "Circle wave";
  hourglass = this.c.alignment_mode === "Hourglass wave";
  tornado = this.c.alignment_mode === "Tornado wave";
  cascade = this.c.alignment_mode === "Cascade wave";
  tilt = this.c.alignment_mode === "Tilt wave";
  twice = this.c.alignment_mode === "Two cycles";
  diamond =
    this.tilt ||
    this.twice ||
    this.hourglass ||
    this.tornado ||
    this.cascade ||
    this.c.alignment_mode === "Diamond wave";
  currents = this.c.alignment_mode === "Two currents";
  gold = this.c.alignment_mode === "Follow gold";
  half = Math.ceil(this.balls.length / 2);
  lastCue = -1;
  hits = this.balls.map(() => -1);
  spacing = (this.circle ? 590 : 600) / max(1, this.balls.length - 1);
  radius = min(this.c.radius, 0.42 * this.spacing, this.circle ? 15 : Infinity);
  rowY(i: number) {
    return (i - (this.balls.length - 1) / 2) * this.spacing;
  }
  chord(i: number, r: number) {
    return Math.sqrt(max(0, r * r - this.rowY(i) ** 2));
  }
  extents = this.balls.map((b) => {
    if (this.circle) return this.chord(b.id, 310);
    if (!this.diamond) return this.currents ? 264 : 228;
    const u = b.id / max(1, this.balls.length - 1);
    if (this.hourglass) return 54 + 236 * Math.abs(2 * u - 1);
    if (this.tornado) return 290 - 212 * u;
    if (this.tilt) return 232;
    if (this.twice || this.cascade) return 280;
    return 290 - 224 * Math.abs(2 * u - 1);
  });

  lockTime = this.c.duration * (this.finite ? 0.88 : 1);
  // Consecutive integer half-period counts first coincide at the end.
  rates = this.balls.map(
    (b) =>
      (PI *
        (this.c.rounds +
          (this.currents ? b.id % this.half : b.id) +
          (this.currents || this.diamond
            ? 0
            : Math.round(Math.abs(this.variant) * 3)))) /
      this.lockTime,
  );
  amplitudes = this.balls.map((b) =>
    this.circle
      ? this.chord(b.id, 310 - this.radius)
      : this.diamond
        ? this.extents[b.id] - 20 + 2 * sin(this.c.seed)
        : this.currents
          ? (b.id < this.half ? 1 : -1) * (241 + 6 * sin(this.c.seed))
          : this.c.seed % 2
            ? 205
            : -205,
  );

  timeOnRail(i: number, time: number) {
    if (this.twice) return time * 2;
    if (!this.cascade) return time;
    const delay = (this.lockTime * 0.46 * i) / max(1, this.balls.length - 1);
    return (max(0, time - delay) * this.lockTime) / (this.lockTime - delay);
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.y = this.rowY(b.id);
      b.vy = 0;
      const u = b.id / max(1, this.balls.length - 1);
      b.tint = this.circle
        ? 106 + 243 * u
        : this.diamond
          ? 348 + 240 * u
          : this.currents
            ? 305 + 240 * u
            : 260 + (235 * b.id) / max(1, this.balls.length - 1);
    }
    this.step();
  }

  step() {
    const locked = this.t >= this.lockTime;
    for (const b of this.balls) {
      const rate = this.rates[b.id];
      const x = locked
        ? 0
        : this.amplitudes[b.id] *
          (this.gold
            ? cos(rate * this.timeOnRail(b.id, this.t))
            : sin(rate * this.timeOnRail(b.id, this.t)));
      const crossed = b.x * x <= 0 && b.x !== 0;
      b.x = x;
      b.vx = locked
        ? 0
        : this.amplitudes[b.id] *
          rate *
          (this.gold
            ? -sin(rate * this.timeOnRail(b.id, this.t))
            : cos(rate * this.timeOnRail(b.id, this.t)));
      if (!this.w.tick || !crossed) continue;
      this.hits[b.id] = this.t;
      if (
        !locked &&
        this.t - this.lastCue >= 0.075 &&
        this.lockTime - this.t > 0.075
      ) {
        this.lastCue = this.t;
        this.cue(b, 5 + (b.id % 19));
      }
    }
    if (locked) this.w.finish(this.balls.length + " ALIGNED");
  }

  paint(g: Pen) {
    g.save();
    if (this.tilt)
      g.rotate(0.23 * sin(PI * 2 * min(1, this.t / this.lockTime)));
    if (this.circle) ring(g, 0, 0, 310, "#416987", 4);
    const h = min(37, this.spacing * 0.9);
    const r = this.radius;
    for (const b of this.balls) {
      const highlight =
        this.gold &&
        Math.abs(b.id - (this.t / this.lockTime) * (this.balls.length - 1)) <
          1.9;
      const color = this.gold
        ? highlight
          ? "#ffcc44"
          : "#3ad6ee"
        : hue(b.tint!, 55);
      const extent = this.extents[b.id];
      line(g, -extent, b.y, extent, b.y, "#333858", 3);
      for (const side of [-extent, extent]) disk(g, side, b.y, 3.5, color);
      if (this.gold && highlight) disk(g, 0, b.y, 3.5, "#ffcc44");
      if (!this.circle && !this.currents && !this.diamond && !this.gold) {
        g.fillStyle = this.t - this.hits[b.id] < 0.1 ? color : "#2b405e";
        g.beginPath();
        g.roundRect(-15, b.y - h / 2, 30, h, min(4, h / 3));
        g.fill();
      }
      if (this.c.trails && this.t < this.lockTime) {
        const tail =
          this.amplitudes[b.id] *
          (this.gold
            ? cos(
                this.rates[b.id] *
                  this.timeOnRail(b.id, max(0, this.t - 0.055)),
              )
            : sin(
                this.rates[b.id] *
                  this.timeOnRail(b.id, max(0, this.t - 0.055)),
              ));
        g.globalAlpha = 0.35;
        line(g, tail, b.y, b.x, b.y, color, r);
        g.globalAlpha = 1;
      }
      const shine = g.createRadialGradient(
        b.x - r * 0.4,
        b.y - r * 0.54,
        0,
        b.x,
        b.y,
        r,
      );
      shine.addColorStop(0, "white");
      shine.addColorStop(0.25, color);
      shine.addColorStop(
        0.85,
        this.gold ? (highlight ? "#976315" : "#165985") : hue(b.tint!, 30),
      );
      shine.addColorStop(1, color);
      g.fillStyle = shine;
      g.beginPath();
      g.arc(b.x, b.y, r, 0, PI * 2);
      g.fill();
    }
    g.restore();
  }
}
