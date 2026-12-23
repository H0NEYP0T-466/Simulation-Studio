import type { World } from "../core";
import {
  System,
  type Pen,
  type Marble,
  dt,
  min,
  max,
  hypot,
  abs,
  ring,
  disk,
  line,
  text,
} from "./system";

type Peg = { x: number; y: number; r: number; kick: number; flash: number };
export class BoostRace extends System {
  pegs: Peg[] = [];
  distance: number[] = [];
  leader = 0;
  camera = 0;
  boosts = 0;
  get finish() {
    return (this.c.rows + 1) * 198;
  }
  get pace() {
    return (this.finish / this.c.duration) * (1.35 + 0.21 * this.c.speed);
  }
  constructor(w: World) {
    super(w);
    for (let i = 0; i < this.c.rows; i++) {
      const kick = i % 3 === 1 ? (i % 2 === 1 ? 1 : -1) : 0;
      const n = kick ? 3 : 4;
      for (let j = 0; j < n; j++)
        this.pegs.push({
          x: (j - (n - 1) / 2) * (kick ? 165 : 166) + (w.rng() - 0.5) * 44,
          y: 198 * (i + 1),
          r: kick ? 34 : i % 3 ? 43 : 25,
          kick,
          flash: -1,
        });
    }
    for (const b of this.balls) {
      this.distance.push(0);
      b.x = 504 * ((b.id + 0.5) / this.c.count - 0.5);
      b.y = -285;
      b.vx = (w.rng() - 0.5) * this.pace;
      b.vy = this.pace * (0.6 + 0.25 * w.rng());
      b.mark = String(b.id + 1);
    }
  }
  impact(b: Marble, p: Peg) {
    const dx = b.x - p.x,
      dy = this.distance[b.id] - p.y;
    const d = hypot(dx, dy),
      r = p.r + this.c.radius;
    if (d >= r || !d) return;
    const x = dx / d,
      y = dy / d;
    b.x += x * (r - d);
    this.distance[b.id] += y * (r - d);
    if (!this.bounce(b, x, y, 0, 0.68)) return;
    p.flash = this.t;
    if (p.kick) {
      this.boosts++;
      b.vx = this.pace * 1.06 * p.kick;
    } else if (abs(b.vx) < 0.28 * this.pace)
      b.vx = this.pace * (dx < 0 ? -0.5 : 0.5);
    this.cue(b, p.kick ? 12 : 4);
  }
  step() {
    const pace = this.pace;
    let first = Infinity,
      winning = -1;
    for (const b of this.balls) {
      const i = b.id,
        old = this.distance[i];
      b.vy = min(pace, b.vy + dt * pace * (2.25 + this.c.gravity / 110));
      b.x += b.vx * dt;
      this.distance[i] += b.vy * dt;
      for (const p of this.pegs)
        if (abs(this.distance[i] - p.y) < 60) this.impact(b, p);
      const wall = 288 - this.c.radius;
      if (abs(b.x) > wall) {
        b.x = Math.sign(b.x) * wall;
        b.vx = -Math.sign(b.x) * max(0.38 * pace, abs(b.vx) * 0.88);
      }
      if (this.distance[i] > this.distance[this.leader]) this.leader = i;
      if (this.distance[i] > this.finish + 72) {
        this.distance[i] = this.finish + 72;
        b.vy = -abs(b.vy) * 0.32;
        b.vx *= 0.86;
      }
      if (old < this.finish && this.distance[i] >= this.finish) {
        const at = (this.finish - old) / (this.distance[i] - old);
        if (at < first) {
          first = at;
          winning = i;
        }
      }
    }
    this.camera = min(
      this.finish - 570,
      max(this.camera, this.distance[this.leader] - 356),
    );
    for (const b of this.balls) {
      const y = this.distance[b.id] - this.camera - 285;
      b.hidden = y < -390;
      b.y = max(-395, y);
    }
    this.label = "#" + (1 + this.leader) + " IN THE LEAD";
    if (winning >= 0 && this.w.winner === undefined) {
      this.w.winner = winning;
      this.w.finish("#" + (winning + 1) + " WINS");
    }
  }
  paint(g: Pen, p: string[]) {
    for (const x of [-288, 288]) line(g, x, -388, x, 388, "#799fcf", 3);
    line(
      g,
      -288,
      -388,
      -288 + 576 * min(1, this.distance[this.leader] / this.finish),
      -388,
      p[this.leader % p.length],
      6,
    );
    for (const peg of this.pegs) {
      const { x, r, kick } = peg,
        y = peg.y - this.camera - 285;
      if (abs(y) > 398) continue;
      const color = kick ? "#ffbf40" : "#637d9b";
      disk(g, x, y, r, "#101928");
      ring(g, x, y, r, color);
      if (kick) text(g, x, y + 10, kick > 0 ? "»" : "«", color, 36);
      else disk(g, x, y, 5, color);
      const age = this.t - peg.flash;
      if (age < 0.14) ring(g, x, y, r + age * 130, "#ddf6ff", 2);
    }
    const y = this.finish - this.camera - 285;
    if (y < 410)
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 32; i++) {
          g.fillStyle = (i + j) % 2 ? "#fff8d7" : "#152236";
          g.fillRect(-288 + 18 * i, y + j * 18, 18, 18);
        }
  }
}
