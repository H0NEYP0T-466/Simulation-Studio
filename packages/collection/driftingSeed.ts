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
  disk,
  line,
} from "./system";
const cream = "#fff6d9",
  mint = "#21dca3";
const smooth = (q: number) => {
  const u = min(1, max(0, q));
  return u * u * (3 - 2 * u);
};

export class DriftingSeed extends System {
  hideBodies = true;
  readonly gust = this.w.rng() * T;
  readonly destination = 26 + 210 * this.c.spread + this.w.rng() * 26 - 13;
  readonly lift = 305 + this.w.rng() * 61;
  readonly landing = 0.769 - 0.064 * Math.tanh(this.c.speed - 1);
  landed = false;
  crossedPeak = false;
  get growth() {
    return smooth((this.progress - this.landing) / (0.95 - this.landing));
  }
  hill(x: number) {
    return 313 + 31 * sin((x - 3) / 84);
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const b = this.balls[0];
    const u = min(1, this.progress / this.landing);
    if (!this.landed) {
      // A gust lifts the parachute, then the seed tip meets the local terrain.
      b.x =
        -168 +
        (this.destination + 168) * u +
        sin(PI * u) * 34 * sin(T * u + this.gust);
      b.y = -this.lift * 4 * u * (1 - u) + this.hill(this.destination) * u * u;
      b.vx = b.vy = 0;
      if (
        !this.crossedPeak &&
        u >= (this.lift * 2) / (this.lift * 4 + this.hill(this.destination))
      ) {
        this.crossedPeak = true;
        this.cue(b, 10);
      }
      if (u === 1 || b.y >= this.hill(b.x)) {
        this.landed = true;
        b.y = this.hill(b.x);
        this.cue(b, 3);
      }
    }
    this.label = this.landed ? "SPROUTING" : "FOLLOW THE SEED";
    if (this.landed && this.growth >= 0.97 && !this.w.result) {
      this.cue(b, 14, true);
      this.w.finish("SPROUTED");
    }
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -640, 0, 350);
    sky.addColorStop(0, "#3796b9");
    sky.addColorStop(1, "#85d6ae");
    g.fillStyle = sky;
    g.fillRect(-1800, -1800, 3600, 3600);
    g.save();
    g.scale(1, min(1, (g.canvas.height / g.canvas.width) * 0.83));
    g.fillStyle = "#377c5a";
    g.beginPath();
    g.moveTo(-1800, 1800);
    for (let x = -1800; x <= 1800; x += 8) g.lineTo(x, this.hill(x));
    g.lineTo(1800, 1800);
    g.fill();
    const cx = -168 + 6 * sin(this.a * 2),
      n = this.c.tiles;
    line(g, -191, this.hill(-191) + 25, cx, 0, mint, 13);
    for (let i = 0; i < 4 * n; i++) {
      const a = (i * T) / (4 * n) + 0.04 * sin(this.a);
      const len = 113 - 15 * (i % 3);
      const x = cx + len * cos(a),
        y = len * sin(a);
      line(g, cx, 0, x, y, cream, 1.8);
      line(g, x - 7, y, x + 7, y, cream, 3);
      line(g, x, y - 7, x, y + 7, cream, 3);
      disk(g, x, y, 4, cream);
    }
    disk(g, cx, 0, 17, cream);
    const b = this.balls[0];
    g.translate(b.x, b.y);
    if (!this.landed) {
      g.rotate(0.12 * sin(this.a * 3 + this.gust));
      line(g, 0, 0, 8, -47, "#213335", 4);
      for (let i = 0; i < n; i++) {
        const a = (PI * i) / (n - 1);
        line(g, 8, -47, 8 + 59 * cos(a), -47 - 58 * sin(a), cream, 3);
      }
      disk(g, 8, -47, 6, cream);
    } else {
      const q = this.growth;
      line(g, 0, 0, 0, -144 * q, mint, 14);
      for (const side of [-1, 1]) {
        g.beginPath();
        g.ellipse(side * 35 * q, -122 * q, 42 * q, 15 * q, -side * 0.53, 0, T);
        g.fillStyle = mint;
        g.fill();
      }
    }
    g.restore();
  }
}
