import type { World } from "../core";
import {
  System,
  type Pen,
  dt,
  sin,
  cos,
  min,
  max,
  floor,
  line,
  disk,
  ring,
  hue,
  text,
} from "./system";

// The camera tracks the descent. Successive targets sit one level lower.
// The parabola has zero offset at both contacts, even across a short beat.
export class BassDrop extends System {
  pads: { x: number; note: number }[] = [];
  landed = 0;
  elapsed = 0;
  get moons() {
    return this.c.step_path === "Moons";
  }
  get beat() {
    return max(
      0.09,
      (this.c.duration * 0.81) / this.c.rounds / (0.86 + 0.1 * this.c.speed),
    );
  }
  get camera() {
    return min(
      this.pads.length - 1,
      max(0, this.landed - 1 + this.elapsed / this.beat),
    );
  }
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    this.landed = this.elapsed = 0;
    if (this.moons) {
      this.pads = Array.from({ length: this.c.rounds }, (_, i) => ({
        x: (i % 2 ? -1 : 1) * (50 + this.w.rng() * 180 * this.c.spread),
        note: 0,
      }));
    } else {
      const scale = [-12, -9, -7, -5, -2, 0, 3, 5, 7, 10];
      let index = 2 + floor(this.w.rng() * 5);
      this.pads = Array.from({ length: this.c.rounds }, (_, i) => {
        index = max(
          0,
          min(scale.length - 1, index + floor(this.w.rng() * 5) - 2),
        );
        return {
          x:
            this.c.step_path === "Staircase"
              ? (1.5 - Math.abs((i % 6) - 3)) * (85 + 60 * this.c.spread)
              : (i % 2 ? 1 : -1) * (103 + this.c.spread * 136 * this.w.rng()),
          note: i === this.c.rounds - 1 ? 0 : scale[index],
        };
      });
    }
    for (const b of this.balls)
      Object.assign(b, {
        x: this.pads[0].x,
        y: -180,
        hidden: b.id > 0,
        trail: [],
      });
    this.label = "0 / " + this.c.rounds + (this.moons ? " MOONS" : " NOTES");
  }
  step() {
    if (this.w.result) return;
    const b = this.balls[0],
      pad = this.pads[this.landed];
    this.elapsed += dt;
    const f = min(1, this.elapsed / this.beat);
    const start = this.pads[max(0, this.landed - 1)];
    b.x = start.x + (pad.x - start.x) * f;
    b.y = this.landed ? -4 * 136 * f * (1 - f) : -180 * (1 - f * f);
    if (f < 1) return;
    if (this.moons) this.w.score++;
    else this.cue(b, pad.note, true);
    this.landed++;
    this.elapsed -= this.beat;
    this.label =
      this.landed + " / " + this.c.rounds + (this.moons ? " MOONS" : " NOTES");
    if (this.landed === this.pads.length) {
      if (this.finite)
        this.w.finish(this.moons ? "ALL MOONS LIT" : "SONG COMPLETE");
      else this.reset();
    }
  }
  paint(g: Pen) {
    for (const [i, pad] of this.pads.entries()) {
      const y = (i - this.camera) * 137 + this.c.radius + 7;
      if (y > 309 || y < -309) continue;
      const col = hue(275 - 238 * (i / this.pads.length) + this.variant * 45);
      const age = this.landed - 1 - i + this.elapsed / this.beat;
      if (i === this.landed - 1 && age < 1 && !this.w.result)
        ring(g, pad.x, y, 30 + 52 * age, col, 2);
      if (this.moons) {
        const cy = y + 26;
        ring(g, pad.x, cy, 43, col, 3, 0, Math.PI);
        disk(g, pad.x, cy, 33, col);
        disk(g, pad.x - 8, cy - 9, 20, "#ffffff28");
        disk(g, pad.x - 12, cy - 12, 6, "#ffffffbc");
        if (i < this.landed) ring(g, pad.x, cy, 34, "#ffffffbb", 2);
        continue;
      }
      line(g, pad.x - 62, y, pad.x + 62, y, col, 15);
      if (i < this.landed)
        line(g, pad.x - 62, y - 5, pad.x + 62, y - 5, "white", 6);
      for (let j = -2; j <= 2; j++) {
        const x = pad.x + 19 * j;
        line(g, x, y + 18, x, y + 29 + 8 * sin(pad.note + 1.8 * j), col, 5);
      }
    }
  }
}

export class PaintFlood extends System {
  get trio() {
    return this.c.paint_mode === "Trio";
  }
  get quartet() {
    return this.c.paint_mode === "Quartet";
  }
  totals = this.quartet ? [0, 0, 0, 0] : this.trio ? [0, 0, 0] : [0, 0];
  tint(team: number) {
    return this.trio || this.quartet ? team : team * 2;
  }
  get deadline() {
    return this.c.duration * 0.83;
  }
  get n() {
    return this.c.tiles;
  }
  constructor(w: World) {
    super(w);
    this.w.grid = Array(this.n ** 2).fill(-1);
    for (const b of this.balls) {
      const side = b.id % this.totals.length,
        dir = side ? -1 : 1;
      // Give the brushes different slopes so they don't trace the same diagonal.
      const a = 0.79 + dir * (0.11 + 0.26 * w.rng());
      b.x = b.y = -dir * (300 - (1.5 * 600) / this.n);
      b.vx = dir * 296 * this.c.speed * cos(a);
      b.vy = dir * 296 * this.c.speed * sin(a);
      if (side === 2) {
        b.y = -b.y;
        b.vy = -b.vy;
      }
      if (side === 3) {
        b.x = -b.x;
        b.vx = -b.vx;
      }
      b.mark = "ABCD"[side];
      b.tint = this.tint(side);
      b.lane = -1;
    }
  }
  stamp(x: number, y: number, side: number) {
    for (const [i, j] of this.trio
      ? [[x, y]]
      : [
          [x, y],
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1],
        ]) {
      if (i < 0 || j < 0 || i >= this.n || j >= this.n) continue;
      const idx = j * this.n + i,
        old = this.w.grid[idx];
      if (old === side) continue;
      if (old >= 0) this.totals[old]--;
      this.w.grid[idx] = side;
      this.totals[side]++;
    }
    this.w.score = this.totals[0];
  }
  step() {
    if (this.w.result) return;
    for (const b of this.balls) {
      this.move(b);
      if (this.box(b)) this.cue(b, b.id % 2 ? 3 : 10);
      const x = floor(((b.x + 300) * this.n) / 600),
        y = floor(((b.y + 300) * this.n) / 600);
      if (b.lane === y * this.n + x) continue;
      b.lane = y * this.n + x;
      this.stamp(x, y, b.id % this.totals.length);
    }
    this.label =
      this.n ** 2 - this.totals.reduce((a, b) => a + b, 0) + " UNPAINTED";
    if (this.finite && this.t >= this.deadline) this.resolve();
  }
  resolve() {
    const high = max(...this.totals);
    const leader = this.totals.indexOf(high);
    if (this.totals.lastIndexOf(high) === leader) this.w.winner = leader;
    this.w.finish(
      (this.w.winner === undefined ? "DRAW" : "ABCD"[leader] + " WINS") +
        "   " +
        this.totals.join(" • "),
    );
  }
  paint(g: Pen, p: string[]) {
    const size = 600 / this.n;
    for (const [i, team] of this.w.grid.entries()) {
      g.fillStyle = team < 0 ? "#20283b" : p[this.tint(team)] + "bd";
      g.fillRect(
        (i % this.n) * size - 299,
        floor(i / this.n) * size - 299,
        size - 2,
        size - 2,
      );
    }
    for (const b of this.balls) {
      disk(g, b.x, b.y, this.c.radius + 3, "#081424");
      ring(g, b.x, b.y, this.c.radius + 4, "white", 2);
    }
    if (this.finite && !this.w.result)
      text(
        g,
        0,
        this.trio || this.quartet ? -362 : -326,
        (this.deadline - this.t).toFixed(1) + " SEC",
      );
    for (const [side, count] of this.totals.entries()) {
      text(
        g,
        this.quartet
          ? 150 * (side - 1.5)
          : this.trio
            ? 209 * (side - 1)
            : side
              ? 180
              : -180,
        -326,
        "ABCD"[side] + "  " + count,
        p[this.tint(side)],
        25,
      );
    }
  }
}
