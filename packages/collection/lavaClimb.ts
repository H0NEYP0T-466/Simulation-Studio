import type { World } from "../core";
import { System, type Pen, cos, sin, disk, line, ring } from "./system";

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

export class InkRace extends System {
  hideBodies = true;
  ink = 360;
  readonly bubbles = Array.from({ length: this.c.count * 5 }, () => ({
    x: 720 * this.w.rng() - 360,
    y: 940 * this.w.rng(),
    r: 2 + this.w.rng() * 6,
  }));
  step() {
    const b = this.balls[0],
      q = this.progress;
    b.x = 112 * sin(5 * q + this.variant * 6);
    b.y = 260 - 570 * q * (1 + 0.44 * Math.tanh(this.c.speed - 1));
    this.ink = 365 - q * (310 + 0.38 * this.c.gravity);
    this.label = "BEAT THE INK";
    if (!this.w.result) {
      if (b.y + 38 >= this.ink) this.w.finish("CAUGHT BY INK", true, b);
      else if (b.y - 38 <= -265) this.w.finish("SURFACED", true, b);
    }
  }
  paint(g: Pen) {
    const b = this.balls[0];
    for (const v of this.bubbles)
      ring(
        g,
        v.x,
        470 - ((v.y + this.t * (30 + v.r * 8)) % 940),
        v.r,
        "#cbfaff88",
        1.6,
      );
    line(g, -360, -265, 360, -265, "#ffffff", 4);
    for (let i = -10; i <= 10; i++)
      disk(g, i * 38, this.ink + 66 + 6 * sin(this.t * 4 + i), 68, "#0e1126");
    g.fillStyle = "#0e1126";
    g.fillRect(-365, this.ink + 60, 730, 780);
    const { x, y } = b;
    line(g, x + 20, y, x + 20, y - 62, "#ffca41", 10);
    line(g, x + 20, y - 62, x + 42, y - 62, "#ffca41", 10);
    line(g, x - 99, y - 20, x - 70, y, "#ff9934", 18);
    line(g, x - 99, y + 20, x - 70, y, "#ff9934", 18);
    g.fillStyle = "#ffca41";
    g.beginPath();
    g.ellipse(x, y, 80, 38, 0, 0, Math.PI * 2);
    g.fill();
    for (const dx of [-36, 0, 36]) {
      disk(g, x + dx, y, 14, "#184163");
      disk(g, x + dx - 4, y - 4, 4, "#8bdafa");
    }
  }
}
