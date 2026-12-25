import { dropThroughPegs, obstacles, mechanics } from "../mechanics";
import { text, ring } from "./system";
import type { World } from "../core";
import { System, type Pen, min, max, floor, hue, line, T } from "./system";

type Floor = { left: number; right: number };
type Shard = Floor & { start: number; side: number; index: number };

export class ShearTower extends System {
  floors: Floor[] = [{ left: -211, right: 211 }];
  offcuts: Shard[] = [];
  offsets: number[];
  constructor(w: World) {
    super(w);
    this.offsets = Array.from(
      { length: this.c.rounds },
      (_, i) => (i % 2 ? -1 : 1) * (w.rng() - 0.12) * this.c.spread * 36,
    );
    for (const b of this.balls) b.hidden = true;
    this.step();
  }
  get height() {
    return min(59, 670 / (this.c.rounds + 1));
  }
  get placed() {
    return this.floors.length - 1;
  }
  get side() {
    return this.placed % 2 ? 1 : -1;
  }
  step() {
    const n = this.c.rounds;
    const q = min(n, (this.progress * n) / 0.86);
    const b = this.balls[0];
    while (this.placed < floor(q)) {
      const { left, right } = this.floors[this.placed];
      const shift = this.offsets[this.placed];
      const next = {
        left: max(left, left + shift),
        right: min(right, right + shift),
      };
      if (next.right <= next.left) {
        this.w.finish("MISSED AT FLOOR " + (this.placed + 1), false);
        return;
      }
      this.floors.push(next);
      this.offcuts.push({
        left: shift > 0 ? right : left + shift,
        right: shift > 0 ? right + shift : left,
        side: Math.sign(shift),
        index: this.placed,
        start: this.t,
      });
      this.cue(b, this.placed, true);
    }
    this.label = this.placed + " / " + n + " FLOORS";
    if (this.placed === n) {
      this.w.finish("TOWER COMPLETE");
      return;
    }
    const top = this.floors[this.placed];
    const u = min(1, (q - this.placed) / 0.98);
    const target = (top.left + top.right) / 2 + this.offsets[this.placed];
    b.x = target + (this.side * 465 - target) * (1 - u) ** 1.5;
    b.y = 335 - this.height * (this.placed + 1.5);
  }
  paint(g: Pen, p: string[]) {
    const h = this.height;
    const slab = (i: number, x: number, y: number, width: number, a = 0) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = hue(197 + this.variant * 130 + i * 20);
      g.fillRect(-width / 2, -h / 2, width, h - 4);
      line(g, -width / 2, -h / 2 + 2, width / 2, -h / 2 + 2, "#ffffffbd", 3);
      g.restore();
    };
    line(g, -313, 336, 313, 336, p[0], 6);
    this.floors.forEach(({ left, right }, i) =>
      slab(i, (left + right) / 2, 335 - h * (i + 0.5), right - left),
    );
    const b = this.balls[0],
      top = this.floors[this.placed];
    if (this.placed < this.c.rounds && !this.w.result)
      slab(this.placed + 1, b.x, b.y, top.right - top.left);
    for (const cut of this.offcuts) {
      const f = ((this.t - cut.start) * this.c.rounds) / this.c.duration;
      if (f < 1.55)
        slab(
          cut.index,
          (cut.left + cut.right) / 2 + cut.side * 85 * f,
          335 - h * (cut.index + 0.5) + 545 * f * f,
          cut.right - cut.left,
          cut.side * f * T * 0.64,
        );
    }
  }
}

export class CupVote extends System {
  rest = obstacles(this.c.rows);
  cups: number[] = Array(this.c.arms).fill(0);
  winners: number[] = [];
  constructor(w: World) {
    super(w);
    w.pegs = obstacles(this.c.rows);
    for (const b of this.balls) {
      Object.assign(b, mechanics.peg_race.init(w, b.id));
      b.hidden = b.id !== 0;
      b.ready = (0.48 * this.c.duration * b.id) / this.c.count;
      b.tint = 0;
    }
    this.label = this.c.count + " LEFT TO LAND";
  }
  step() {
    const { w, c } = this;
    const steps = this.progress > 0.7 ? 4 : 2;
    if (c.peg_sway) {
      for (const [i, pin] of w.pegs.entries()) {
        const phase = this.t * 2.8 + pin.y * 0.022 + this.variant;
        pin.x = this.rest[i].x + c.peg_sway * Math.sin(phase);
        pin.vx = (c.peg_sway * 2.8 * Math.cos(phase)) / steps;
      }
    }
    for (const b of this.balls) {
      if (b.level || this.t < b.ready!) continue;
      b.hidden = false;
      for (let step = 0; step < steps && b.y <= 285; step++)
        dropThroughPegs(w, b);
      if (b.y <= 285) continue;
      const cup = min(c.arms - 1, max(0, floor(((b.x + 300) * c.arms) / 600)));
      b.level = cup + 1;
      b.hidden = true;
      b.trail = [];
      this.cups[cup]++;
      this.cue(b, cup * 2, true);
      this.label = c.count - w.score + " LEFT TO LAND";
      if (w.score === c.count) {
        const high = max(...this.cups);
        this.winners = this.cups.flatMap((v, i) => (v === high ? [i + 1] : []));
        this.label =
          this.winners.length === 1
            ? "CUP " + this.winners[0] + " WINS"
            : "TIE  " + this.winners.join(" + ");
        w.finish(this.label, true, b);
      }
    }
  }
  paint(g: Pen) {
    for (const b of this.w.pegs) ring(g, b.x, b.y, 8, hue(182 + b.y * 0.29), 4);
    const width = 600 / this.c.arms;
    for (const [i, count] of this.cups.entries()) {
      const x = -300 + width * i,
        col = hue(154 + (175 * i) / this.c.arms);
      g.fillStyle = col;
      g.globalAlpha = this.winners.includes(i + 1) ? 1 : 0.26;
      g.fillRect(x + 2, 278, width - 4, 61);
      g.globalAlpha = 1;
      text(
        g,
        x + width / 2,
        307,
        String(count),
        this.winners.includes(i + 1) ? "#151526" : "white",
        min(32, width * 0.5),
      );
      text(g, x + width / 2, 257, String(i + 1), col, 18);
    }
    for (const x of [-300, 300]) line(g, x, -308, x, 340, "#9ab1cc");
  }
}
