import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  sin,
  cos,
  min,
  max,
  disk,
  text,
  line,
} from "./system";

const roofs = ["#ff405d", "#ff8634", "#ffc437", "#38dd9a", "#38baff"];
const tags = ["C", "D", "E", "G", "A"];
const pitch = [3, 5, 7, 10, 12];
export class UmbrellaRain extends System {
  hideBodies = true;
  readonly lanes = min(this.c.rounds, this.c.count);
  readonly width = 694 / this.lanes;
  readonly radius = min(94, this.width / 2);
  readonly hits = Array<number>(this.lanes).fill(0);
  readonly last = Array<number>(this.lanes).fill(-1);
  readonly drops = this.balls.map((b) => ({
    lane: b.id % this.lanes,
    offset: this.w.rng() * 0.8 - 0.4,
    phase: this.w.rng(),
    rate: 0.82 + 0.5 * this.w.rng(),
  }));
  readonly first = this.drops.map((d) => (1 - d.phase) / d.rate);
  center(i: number) {
    return this.width * (i + 0.5 - this.lanes / 2);
  }
  rim(i: number) {
    return 118 + 58 * sin((i * PI) / max(1, this.lanes - 1) + 0.18);
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    for (const b of this.balls) {
      const d = this.drops[b.id],
        i = d.lane;
      const end =
        this.rim(i) - this.radius * 0.8 * Math.sqrt(1 - d.offset ** 2);
      // Stagger the initial rain and vary the next drop's fall speed after impact.
      if (this.t >= this.first[b.id]) {
        b.x = this.center(i) + this.radius * d.offset;
        b.y = end;
        if (
          this.t - this.last[i] > 0.58 &&
          this.t - (this.w.events.at(-1)?.time ?? -1) > 0.09
        ) {
          this.cue(
            b,
            pitch[i % 5] + 12 * Math.floor(i / 5),
            this.hits[i] === 0,
          );
          this.last[i] = this.t;
          this.hits[i]++;
        }
        d.phase = 0;
        d.rate = 0.82 + 0.5 * this.w.rng();
        this.first[b.id] = this.t + 1 / d.rate;
      }
      const remaining = (this.first[b.id] - this.t) * d.rate;
      b.x = this.center(i) + this.radius * d.offset + 92 * remaining;
      b.y = end - (end + 364) * remaining;
      b.vx = -92 * d.rate;
      b.vy = (end + 364) * d.rate;
    }
    const active = this.hits.filter(Boolean).length;
    this.label = active + " / " + this.lanes + " UMBRELLAS";
    if (active === this.lanes && this.progress >= 0.86)
      this.w.finish("ALL UMBRELLAS");
  }
  paint(g: Pen) {
    const bg = g.createLinearGradient(0, -580, 0, 610);
    bg.addColorStop(0, "#232449");
    bg.addColorStop(1, "#306f94");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const b of this.balls)
      line(g, b.x, b.y, b.x - b.vx * 0.054, b.y - b.vy * 0.054, "#59ceff", 2.7);
    for (let i = 0; i < this.lanes; i++) {
      const x = this.center(i),
        r = this.radius,
        y = this.rim(i),
        age = this.t - this.last[i],
        f = min(1, age / 0.5);
      const handle = min(18, r * 0.32);
      line(g, x, y, x, y + 132, "#fff9de", 5);
      g.strokeStyle = "#fff9de";
      g.beginPath();
      g.arc(x - handle, y + 132, handle, 0, PI);
      g.stroke();
      g.beginPath();
      g.ellipse(x, y, r, r * 0.8, 0, PI, T);
      g.closePath();
      g.fillStyle = roofs[i % 5];
      g.fill();
      if (f >= 1) continue;
      const top = y - r * 0.8;
      for (let j = 0; j < 12; j++) {
        const a = (j * T) / 12;
        disk(
          g,
          x + f * r * 0.76 * cos(a),
          top + f * (r * 0.61 * sin(a) - 42),
          4 * (1 - f),
          "#fff8d2",
        );
      }
      text(g, x, top - 39 - 32 * f, tags[i % 5], "#ffde56", min(30, r));
    }
  }
}
