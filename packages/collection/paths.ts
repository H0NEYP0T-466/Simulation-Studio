import type { World, Point } from "../core";
import {
  System,
  type Pen,
  dt,
  T,
  cos,
  sin,
  min,
  max,
  floor,
  hypot,
  line,
  ring,
  disk,
  text,
  hue,
} from "./system";

// At each fork keep the original on the left and activate one new body on
// the right. Unequal subtree sizes allow arbitrary leaf counts.
type Branch = {
  from: Point;
  to: Point;
  first: number;
  leaves: number;
  color: string;
};
export class ForkTree extends System {
  levels: Branch[][] = [];
  stage = 0;
  elapsed = 0;
  active = 1;
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    this.stage = this.elapsed = 0;
    this.active = 1;
    const depth = Math.ceil(Math.log2(this.c.count)),
      pitch = 552 / this.c.count;
    const phase = 360 * this.w.rng();
    this.levels = [];
    const grow = (from: Point, first: number, leaves: number, row: number) => {
      const x = -276 + (first + leaves / 2) * pitch;
      const to = {
        x: x * (this.c.spread + ((1 - this.c.spread) * row) / max(1, depth)),
        y: row === depth ? 260 : -234 + (420 * row) / depth,
      };
      const color = hue(phase + (205 * (first + leaves / 2)) / this.c.count);
      (this.levels[row] ??= []).push({ from, to, first, leaves, color });
      if (row === depth) return;
      const left = Math.ceil(leaves / 2);
      grow(to, first, left, row + 1);
      if (left < leaves) grow(to, first + left, leaves - left, row + 1);
    };
    grow({ x: 0, y: -290 }, 0, this.c.count, 0);
    for (const b of this.balls)
      Object.assign(b, { x: 0, y: -290, hidden: b.id !== 0, trail: [] });
  }
  step() {
    const rate =
      ((0.85 + 0.1 * this.c.speed) * this.levels.length) /
      (0.79 * this.c.duration);
    this.elapsed += dt * rate;
    const row = this.levels[this.stage];
    if (!row) {
      for (const b of this.balls)
        b.y = 260 + 24 * sin(this.elapsed * 5 + (T * b.id) / this.active);
      if (!this.finite && this.elapsed > 1.2) this.reset();
      return;
    }
    const f = min(1, this.elapsed);
    for (const { from, to, first, leaves } of row) {
      const b = this.balls[first];
      b.x = from.x + (to.x - from.x) * f;
      b.y = from.y + (to.y - from.y) * f;
      b.size = min(
        2 + leaves * 2,
        this.c.radius,
        (263 * leaves) / this.c.count,
      );
      if (f === 1 && leaves > 1) {
        const child = this.balls[first + Math.ceil(leaves / 2)];
        Object.assign(child, {
          x: b.x,
          y: b.y,
          size: b.size,
          hidden: false,
          trail: [],
        });
        this.active++;
        this.w.dispatch("spawn", child.id);
        this.w.emit("split", b);
      }
    }
    this.label = this.active + " / " + this.c.count + " LIGHTS";
    if (f === 1) {
      this.elapsed -= 1;
      if (++this.stage === this.levels.length) {
        this.w.finish(this.active + " LIGHTS");
        this.w.emit("burst", this.balls[floor(this.active / 2)]);
      }
    }
  }
  paint(g: Pen) {
    for (const [i, row] of this.levels.entries())
      for (const { from, to, color, first, leaves } of row) {
        const b = i === this.stage ? this.balls[first] : to;
        if (i <= this.stage)
          line(g, from.x, from.y, b.x, b.y, color, min(7, 2 + leaves / 6));
        if (leaves > 1)
          disk(g, to.x, to.y, 5, i <= this.stage ? color : "#405069");
        else if (i === this.levels.length - 1) disk(g, to.x, to.y, 2.5, color);
      }
  }
}

export class RingDuel extends System {
  cleared = [0, 0];
  phases: number[][] = [];
  hits = [0, 0];
  constructor(w: World) {
    super(w);
    this.reset();
  }
  get parallel() {
    return this.c.duel_layout === "Parallel";
  }
  get stacked() {
    return this.c.duel_layout === "Stacked";
  }
  centerY(side: number) {
    return this.stacked
      ? side
        ? 164
        : -164
      : this.parallel
        ? 0
        : this.center(side);
  }
  center(side: number) {
    if (this.stacked) return 0;
    if (this.parallel) return side ? 166 : -166;
    return side ? 146 : -146;
  }
  radius(i: number) {
    return (
      51 + ((this.parallel || this.stacked ? 95 : 107) * i) / (this.c.rings - 1)
    );
  }
  gate(side: number, i: number) {
    const angle =
      this.phases[side][i] + (i % 2 ? 1 : -1) * this.a * (1 + i * 0.12);
    // Impacts chip the two lips away. A missed shot only widens this gate.
    const half = min(
      Math.PI,
      (this.c.gap * T) / 720 +
        0.25 * this.hits[side] +
        max(0, this.progress - (0.74 * (i + 1)) / this.c.rings) * 15,
    );
    return { angle, half };
  }
  reset() {
    this.cleared = [0, 0];
    this.hits = [0, 0];
    this.phases = [0, 1].map(() =>
      Array.from({ length: this.c.rings }, () => T * this.w.rng()),
    );
    for (const b of this.balls) {
      const side = b.id % 2;
      b.x = this.center(side);
      b.y = this.centerY(side);
      b.tint = side;
      b.trail = [];
      b.size = min(this.c.radius, 44 / Math.sqrt(Math.ceil(this.c.count / 2)));
      this.launch(
        b,
        ((((300 + 80 * this.w.rng()) * this.c.rings) / 6) * 10) /
          this.c.duration,
      );
    }
  }
  step() {
    if (this.w.result) return;
    for (const b of this.balls) {
      const side = b.id % 2,
        i = this.cleared[side],
        center = this.center(side);
      const r = this.radius(i),
        { angle, half } = this.gate(side, i);
      const pace = max(
        0.24,
        min(2, 0.85 + 5 * (this.progress - (0.74 * i) / this.c.rings)),
      );
      b.x += b.vx * dt * pace;
      b.y += b.vy * dt * pace;
      const x = b.x - center,
        y = b.y - this.centerY(side),
        d = hypot(x, y);
      if (d < r) continue;
      const nx = x / d,
        ny = y / d;
      if (nx * cos(angle) + ny * sin(angle) > cos(half)) {
        this.cue(b, 4 + 2 * i, true);
        this.hits[side] = 0;
        if (++this.cleared[side] === this.c.rings) {
          if (!this.finite) {
            this.reset();
            return;
          }
          this.w.winner = b.id;
          this.w.finish((side ? "B" : "A") + " BREAKS FREE");
          return;
        }
      } else {
        b.x = center + nx * r;
        b.y = this.centerY(side) + ny * r;
        if (this.bounce(b, -nx, -ny, 0, 1)) {
          this.hits[side]++;
          this.cue(b, side ? 5 : 2);
          const kick = (this.w.rng() - 0.5) * 0.66,
            v = b.vx;
          b.vx = v * cos(kick) - b.vy * sin(kick);
          b.vy = v * sin(kick) + b.vy * cos(kick);
        }
      }
    }
    this.label = "A  " + this.cleared[0] + "    •    B  " + this.cleared[1];
  }
  paint(g: Pen, p: string[]) {
    for (const side of [0, 1]) {
      const o = this.center(side),
        cy = this.centerY(side),
        col =
          this.parallel || this.stacked
            ? side
              ? "#ff375b"
              : "#38dfff"
            : p[side];
      if (this.parallel)
        for (let j = 0; j < this.c.rings; j++) {
          disk(
            g,
            o + (j - (this.c.rings - 1) / 2) * min(23, 228 / this.c.rings),
            195,
            6,
            j < this.cleared[side] ? col : "#36445c",
          );
        }
      text(
        g,
        this.stacked ? -232 : this.parallel ? o : -o,
        this.stacked ? cy : this.parallel ? -200 : o,
        (side ? "B" : "A") + "   " + this.cleared[side] + " / " + this.c.rings,
        col,
        28,
      );
      for (let i = this.cleared[side]; i < this.c.rings; i++) {
        const { angle, half } = this.gate(side, i),
          r = this.radius(i);
        ring(
          g,
          o,
          cy,
          r,
          col,
          i === this.cleared[side] ? 5 : 3,
          angle + half,
          angle + T - half,
        );
        for (const t of [angle + half, angle - half])
          disk(g, o + r * cos(t), cy + r * sin(t), 3, "white");
      }
    }
  }
}

export class StarMaze extends System {
  edges = new Set<number>();
  routes: number[][] = [];
  distances: number[] = [];
  rates: number[] = [];
  get n() {
    return this.c.tiles;
  }
  get pitch() {
    return 594 / this.n;
  }
  get goal() {
    return floor(this.n / 2) * (this.n + 1);
  }
  constructor(w: World) {
    super(w);
    this.reset();
  }
  edge(a: number, b: number) {
    return min(a, b) * this.n ** 2 + max(a, b);
  }
  point(i: number) {
    return {
      x: ((i % this.n) + 0.5) * this.pitch - 297,
      y: (floor(i / this.n) + 0.5) * this.pitch - 297,
    };
  }
  reset() {
    this.edges.clear();
    const n = this.n,
      neighbors = (i: number) => {
        const out: number[] = [];
        if (i % n) out.push(i - 1);
        if (i % n < n - 1) out.push(i + 1);
        if (i >= n) out.push(i - n);
        if (i < n * n - n) out.push(i + n);
        return out;
      };
    // Randomized Prim tree plus shortcuts. Breadth-first parents give a
    // legal route from every cell, even for asymmetric even-sized boards.
    const seen = new Set([this.goal]),
      front = neighbors(this.goal).map((j) => [this.goal, j]);
    while (front.length) {
      const [a, b] = front.splice(floor(this.w.rng() * front.length), 1)[0];
      if (seen.has(b) && this.w.rng() > 0.22) continue;
      this.edges.add(this.edge(a, b));
      if (seen.has(b)) continue;
      seen.add(b);
      for (const j of neighbors(b)) if (!seen.has(j)) front.push([b, j]);
    }
    const queue = [this.goal],
      parent = new Map([[this.goal, this.goal]]);
    for (const i of queue)
      for (const j of neighbors(i)) {
        if (parent.has(j) || !this.edges.has(this.edge(i, j))) continue;
        parent.set(j, i);
        queue.push(j);
      }
    this.routes = this.balls.map((b) => {
      const route = [b.id % 2 ? n * n - 1 : 0];
      while (route.at(-1) !== this.goal) route.push(parent.get(route.at(-1)!)!);
      Object.assign(b, this.point(route[0]), {
        size: min(this.c.radius, this.pitch * 0.33),
        trail: [],
        tint: b.id % 2,
      });
      return route;
    });
    const pace =
      min(...this.routes.map((r) => r.length - 1)) / (0.79 * this.c.duration);
    this.rates = this.routes.map(
      () => pace * (0.88 + 0.08 * this.c.speed) * (0.96 + this.w.rng() * 0.1),
    );
    this.distances = this.routes.map(() => 0);
  }
  step() {
    if (this.w.result) return;
    for (const b of this.balls) {
      const i = b.id,
        route = this.routes[i],
        prev = this.distances[i];
      const d = (this.distances[i] = min(
        route.length - 1,
        prev + dt * this.rates[i] * (1 + 0.27 * sin(this.a * 2.7 + i * 3)),
      ));
      const j = floor(d),
        from = this.point(route[j]),
        to = this.point(route[j + 1] ?? route[j]);
      b.x = from.x + (d - j) * (to.x - from.x);
      b.y = from.y + (d - j) * (to.y - from.y);
      if (j !== floor(prev)) this.cue(b, (j + i * 3) % 14);
      if (j === route.length - 1) {
        if (!this.finite) {
          this.reset();
          return;
        }
        this.w.winner = i;
        this.cue(b, 12, true);
        this.w.finish((i % 2 ? "B" : "A") + " REACHED THE STAR");
        return;
      }
    }
    this.label = "FIRST TO THE STAR";
  }
  paint(g: Pen, p: string[]) {
    const n = this.n,
      h = this.pitch / 2;
    g.strokeStyle = "#e8be76";
    g.lineWidth = 5;
    g.strokeRect(-297, -297, 594, 594);
    for (let i = 0; i < n * n; i++) {
      const { x, y } = this.point(i);
      if (i % n < n - 1 && !this.edges.has(this.edge(i, i + 1)))
        line(g, x + h, y - h, x + h, y + h, "#a89373", 4);
      if (i < n * n - n && !this.edges.has(this.edge(i, i + n)))
        line(g, x - h, y + h, x + h, y + h, "#a89373", 4);
    }
    for (const b of this.balls) {
      g.beginPath();
      for (let j = 0; j <= this.distances[b.id]; j++) {
        const q = this.point(this.routes[b.id][j]);
        g.lineTo(q.x, q.y);
      }
      g.lineTo(b.x, b.y);
      g.strokeStyle = p[b.id % 2];
      g.lineWidth = 0.16 * this.pitch;
      g.stroke();
    }
    const { x, y } = this.point(this.goal);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const t = (i * T) / 10 - T / 4,
        r = h * (i % 2 ? 0.42 : 0.95);
      g.lineTo(x + r * cos(t), y + r * sin(t));
    }
    g.fillStyle = "#ffdc65";
    g.fill();
  }
}
