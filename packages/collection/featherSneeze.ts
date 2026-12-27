import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  cos,
  sin,
  min,
  max,
  line,
  disk,
} from "./system";

export class FeatherSneeze extends System {
  hideBodies = true;
  contacts = 0;
  sneezedAt: number | null = null;
  private touching = false;
  readonly lean = this.w.rng() * 0.12 - 0.3;
  readonly toss = 0.5 + this.w.rng() * 0.45;
  readonly phase = this.w.rng() * T;
  readonly dust = Array.from({ length: 24 }, (_, i) => ({
    angle: ((i + this.w.rng()) * T) / 24,
    range: 245 + this.w.rng() * 179,
    size: 4 + this.w.rng() * 6,
  }));
  get nose() {
    return 44 + this.c.radius * 1.6;
  }
  get elapsed() {
    return this.sneezedAt === null
      ? 0
      : (this.t - this.sneezedAt) / this.c.duration;
  }
  get squeeze() {
    return sin(PI * min(1, this.elapsed / 0.145));
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const b = this.balls[0];
    b.vx = b.vy = 0;
    if (this.sneezedAt === null) {
      // Begin at the cheek. The feather tip crosses the nose once per inward stroke.
      const q = max(0, (this.progress - 0.12) / 0.67);
      const angle = q * (this.c.rounds - 0.62) * T;
      b.x =
        this.nose +
        24 +
        42 * cos(angle) +
        97 * max(0, 1 - this.progress / 0.12);
      b.y = 60 + 9 * sin(this.phase + angle);
      const contact = (b.x / this.nose) ** 2 + ((b.y - 60) / 43) ** 2 <= 1;
      if (contact && !this.touching) {
        this.contacts++;
        this.cue(b, 3 + (this.contacts % 7));
      }
      this.touching = contact;
      if (this.contacts === this.c.rounds) {
        this.sneezedAt = this.t;
        this.cue(b, -11, true);
      }
    } else {
      const f = min(1, this.elapsed / 0.22);
      b.x = this.nose + 383 * f;
      b.y = 60 + 235 * f * f * this.toss;
      if (this.elapsed >= 0.145) this.w.finish("ACHOO!");
    }
    this.label =
      this.sneezedAt === null
        ? this.contacts + " / " + this.c.rounds + " TICKLES"
        : "ACHOO!";
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -600, 0, 620);
    sky.addColorStop(0, "#44246c");
    sky.addColorStop(1, "#2e7596");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    const dark = "#0b142f";
    g.save();
    g.translate(0, 43 + 13 * this.squeeze + 2 * sin(this.t * 3));
    g.scale(1 + 0.09 * this.squeeze, 1 - 0.14 * this.squeeze);
    for (const sign of [-1, 1]) {
      g.beginPath();
      g.moveTo(sign * 70, -134);
      g.lineTo(sign * 134, -283);
      g.lineTo(sign * 228, -126);
      g.closePath();
      g.fillStyle = "#ffc736";
      g.fill();
    }
    g.beginPath();
    g.ellipse(0, 0, 246, 230, 0, 0, T);
    g.fillStyle = "#34d99d";
    g.fill();
    for (const sign of [-1, 1]) {
      g.beginPath();
      g.ellipse(sign * 84, -68, 44, 18, 0, 0, PI);
      g.strokeStyle = dark;
      g.lineWidth = 12;
      g.stroke();
    }
    g.beginPath();
    g.ellipse(0, 16, this.nose, 43, 0, 0, T);
    g.fillStyle = "#ff4663";
    g.fill();
    for (const sign of [-1, 1]) disk(g, sign * 20, 23, 7, dark);
    g.beginPath();
    g.ellipse(0, 115, 59, 13 + 51 * this.squeeze, 0, 0, T);
    g.fillStyle = dark;
    g.fill();
    g.restore();
    if (this.sneezedAt !== null) {
      const f = min(1, this.elapsed / 0.23);
      for (const d of this.dust) {
        const x = d.range * f * cos(d.angle),
          y = 87 + d.range * f * sin(d.angle),
          r = d.size * (1 - f);
        line(g, x - r, y, x + r, y, "#fff9d4", max(0.1, r * 0.45));
        line(g, x, y - r, x, y + r, "#fff9d4", max(0.1, r * 0.45));
      }
    }
    const b = this.balls[0];
    g.save();
    g.translate(b.x, b.y);
    g.rotate(this.lean + this.elapsed * 6 * this.toss);
    for (let i = 1; i < 30; i++) {
      const f = i / 30,
        x = f * 343,
        h = 86 * sin(f * PI);
      line(g, x - h * 0.29, -h, x + h * 0.29, h, "#f396cc", 10);
    }
    line(g, 0, 0, 347, 0, "#fff0e8", 5);
    g.restore();
  }
}
