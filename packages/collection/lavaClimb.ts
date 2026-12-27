import type { World } from "../core";
import { System, type Pen, cos, sin, disk, line } from "./system";

const half = 30,
  base = 106,
  rise = 143,
  ledge = 67;

export class LavaClimb extends System {
  hideBodies = true;
  landed = 1;
  camera = 0;
  lava = 245;
  reachedAt = -1;
  pads = this.balls.map((b, i) => ({
    x:
      i === 0
        ? 0
        : (i % 2 ? 1 : -1) *
          (this.c.seed % 2 ? -1 : 1) *
          (92 + this.w.rng() * 120),
    y: base - i * rise,
  }));
  climbTime = this.c.duration * (0.865 - 0.064 * Math.tanh(this.c.speed - 1));
  interval = this.climbTime / Math.max(1, this.c.count - 1);
  // Solve a ballistic hop between ledges separated by a fixed rise.
  // Reserve enough vertical speed for a descending contact at low gravity.
  gravity = Math.max(1, this.c.gravity);
  flightTime = Math.sqrt((rise * 3.2 + this.gravity * 1.1) / this.gravity);
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.vx = b.vy = b.x = b.y = 0;
    }
    this.step();
  }
  get player() {
    return this.balls[0];
  }
  surface(x: number) {
    return this.lava + 18 * sin(x * 0.032 - 3 * this.a);
  }
  step() {
    if (this.reachedAt >= 0) return;
    const b = this.player;
    const p = Math.min(1, this.t / this.climbTime);
    const step = Math.min(this.t / this.interval, this.pads.length - 1);
    const index = Math.min(this.pads.length - 1, Math.floor(step));
    const start = this.pads[index],
      end = this.pads[Math.min(this.pads.length - 1, index + 1)];
    // Reserve at least one simulation tick on each platform.
    const airborne = Math.min(0.91, 1 - 1 / (240 * this.interval));
    const f = Math.min(1, (step - index) / Math.max(0.01, airborne));
    const h = f * this.flightTime;
    const launch =
      (end.y - start.y) / this.flightTime -
      (this.gravity * this.flightTime) / 2;
    this.camera = step * rise;
    this.lava = 245 - 85 * p;
    b.vx = (end.x - start.x) / this.flightTime;
    b.x = start.x + b.vx * h;
    b.y =
      start.y - half + launch * h + (this.gravity * h * h) / 2 + this.camera;
    b.vy = launch + this.gravity * h;
    if (b.y + half >= this.surface(b.x)) {
      this.reachedAt = this.t;
      this.w.finish("LAVA REACHED", false);
      return;
    }
    const onDeck = f === 1 || index === this.pads.length - 1;
    if (onDeck) b.vx = b.vy = 0;
    const target = this.pads[this.landed];
    if (
      onDeck &&
      target &&
      Math.abs(b.x - target.x) + half <= ledge &&
      Math.abs(b.y + half - this.camera - target.y) < 0.001
    ) {
      this.landed++;
      this.cue(b, this.landed, true);
    }
    this.label = this.landed + " / " + this.pads.length;
    if (this.landed === this.pads.length) {
      this.reachedAt = this.t;
      this.w.finish(this.label + " SAFE");
    }
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -560, 0, 330);
    sky.addColorStop(0, "#10112c");
    sky.addColorStop(0.76, "#202e52");
    sky.addColorStop(1, "#702c50");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const [i, pad] of this.pads.entries()) {
      const y = pad.y + this.camera;
      if (y < -360 || y > 300) continue;
      const last = i === this.pads.length - 1;
      g.fillStyle = last ? "#33dbab" : "#33658c";
      g.beginPath();
      g.roundRect(pad.x - ledge, y, ledge * 2, 35, 7);
      g.fill();
      line(
        g,
        pad.x - ledge + 4,
        y + 3,
        pad.x + ledge - 4,
        y + 3,
        last ? "#a4ffcc" : "#caf4ff",
        7,
      );
    }
    const b = this.player;
    g.save();
    g.translate(b.x, b.y);
    g.fillStyle = "#ffc441";
    g.beginPath();
    g.roundRect(-half, -half, half * 2, half * 2, 10);
    g.fill();
    line(g, -17, -22, 17, -22, "#ffeb91", 4);
    for (const x of [-12, 12]) disk(g, x, -4, 5, "#181936");
    g.beginPath();
    g.arc(0, 5, 9, 0.45, Math.PI - 0.45);
    g.lineWidth = 3;
    g.strokeStyle = "#181936";
    g.stroke();
    g.restore();
    for (let j = 0; j < 2; j++) {
      g.beginPath();
      g.moveTo(-2000, 2000);
      for (let x = -2000; x <= 2000; x += 6)
        g.lineTo(x, this.surface(x + j * 65) + j * 40);
      g.lineTo(2000, 2000);
      g.closePath();
      g.fillStyle = j ? "#fa445a" : "#ff9139";
      g.fill();
    }
    for (let i = 0; i < 22; i++) {
      const x = 365 * sin(i * 2.4),
        age = (this.t * 0.72 + i * 0.47) % 1;
      disk(g, x, this.surface(x) - age * 100, 4 * (1 - age), "#ffbc5d");
    }
    if (this.reachedAt >= 0 && this.landed === this.c.count) {
      const age = Math.min(
        1,
        (this.t - this.reachedAt) / (0.11 * this.c.duration),
      );
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        disk(
          g,
          b.x + 112 * age * cos(a),
          b.y + 112 * age * sin(a) - 80 * age,
          5 * (1 - age),
          "#fff7ba",
        );
      }
    }
  }
}
