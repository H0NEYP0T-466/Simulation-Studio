import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  cos,
  sin,
  line,
  ring,
  disk,
  min,
  max,
  floor,
  hue,
} from "./system";

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

export class SilkLoop extends System {
  stride: number;
  pins: { x: number; y: number }[] = [];
  visited = 0;
  constructor(w: World) {
    super(w);
    const n = max(3, this.c.count);
    const options = Array.from(
      { length: floor(n / 2) },
      (_, i) => i + 1,
    ).filter((i) => gcd(n, i) === 1);
    const fraction = min(0.99, max(0, this.c.spread + this.variant * 0.21));
    this.stride = options[floor(options.length * fraction)];
    const phase = T * w.rng();
    for (let i = 0; i < n; i++) {
      const a = phase + (T * ((i * this.stride) % n)) / n;
      if (this.c.pin_shape === "Lotus") {
        const radius = 242 + 53 * cos(7 * a + phase);
        this.pins.push({ x: radius * cos(a), y: radius * sin(a) });
      } else if (this.c.pin_shape === "Butterfly") {
        const t = a - phase;
        this.pins.push({
          x: 294 * cos(t),
          y: sin(t) * (86 + 340 * cos(t) ** 2),
        });
      } else if (this.c.pin_shape === "Heart") {
        const t = a - phase;
        this.pins.push({
          x: 18 * 16 * sin(t) ** 3,
          y:
            -39 -
            18 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)),
        });
      } else this.pins.push({ x: 292 * cos(a), y: 292 * sin(a) });
    }
    this.balls.forEach((b, i) => (b.hidden = i !== 0));
    this.step();
  }
  step() {
    const n = this.pins.length,
      q = min(n, (this.progress * n) / 0.88),
      i = floor(q),
      b = this.balls[0];
    const from = this.pins[i % n],
      to = this.pins[(i + 1) % n];
    b.x = from.x + (to.x - from.x) * (q - i);
    b.y = from.y + (to.y - from.y) * (q - i);
    while (this.visited < i)
      this.cue(b, [0, 4, 7, 11, 14][this.visited++ % 5], true);
    this.label = i === n ? "LOOP CLOSED" : max(0, n - i - 1) + " PINS LEFT";
    if (i === n) this.w.finish("LOOP CLOSED");
  }
  paint(g: Pen, p: string[]) {
    if (this.c.pin_shape === "Circle") ring(g, 0, 0, 304, p[0], 2);
    for (const [i, a] of this.pins.entries()) {
      const b =
        i < this.visited
          ? this.pins[(i + 1) % this.pins.length]
          : this.balls[0];
      if (i <= this.visited)
        line(
          g,
          a.x,
          a.y,
          b.x,
          b.y,
          hue((360 * i) / this.pins.length + this.variant * 130),
          i === this.visited ? 4 : 2,
        );
      disk(g, a.x, a.y, 5, i <= this.visited ? "white" : "#51628a");
    }
  }
}

export class SunReel extends System {
  order: number[];
  caught = 0;
  locked = false;
  phase: number;
  constructor(w: World) {
    super(w);
    this.order = this.balls.map((b) => b.id);
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = floor(w.rng() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    this.phase = T * w.rng();
    this.step();
  }
  angle(i: number) {
    return this.phase + (T * i) / this.c.count + this.a * 0.55;
  }
  step() {
    const n = this.c.count,
      q = min(n, (this.progress * n) / 0.87),
      j = floor(q);
    for (; this.caught < j; this.caught++) {
      const b = this.balls[this.order[this.caught]];
      b.level = 1;
      this.cue(b, 4 + (this.caught % 12), true);
    }
    const f = q - j;
    const r = 272 * (1 - Math.abs(2 * f - 1));
    for (const b of this.balls) {
      const a = this.angle(b.id),
        target = b.id === this.order[j];
      const d = b.level ? 67 : target && f >= 0.5 ? max(67, r) : 272;
      b.hidden = !b.level && !(target && f >= 0.5);
      b.size = min(this.c.radius, 180 / n);
      b.x = d * cos(a);
      b.y = d * sin(a);
    }
    if (!this.locked && f >= 0.5) this.cue(this.balls[this.order[j]], 16);
    this.locked = f >= 0.5;
    this.label = j + " / " + n + " CAUGHT";
    if (j === n) this.w.finish("ALL " + n + " CAUGHT");
  }
  paint(g: Pen, p: string[]) {
    ring(g, 0, 0, 272, "#ffffff40");
    ring(g, 0, 0, 67, p[1]);
    for (const b of this.balls) {
      if (!b.hidden) continue;
      const s = min(23, 760 / this.c.count);
      if (this.c.target_shape === "Meteor") {
        const radius = min(18, s);
        const color = (360 * b.id) / this.c.count;
        const shine = g.createRadialGradient(
          b.x - radius * 0.4,
          b.y - radius * 0.4,
          1,
          b.x,
          b.y,
          radius,
        );
        shine.addColorStop(0, "white");
        shine.addColorStop(0.28, hue(color));
        shine.addColorStop(0.9, hue(color, 35));
        shine.addColorStop(1, hue(color, 68));
        g.fillStyle = shine;
        g.beginPath();
        g.arc(b.x, b.y, radius, 0, T);
        g.fill();
        continue;
      }
      if (this.c.target_shape === "Jewel") {
        const color = hue((360 * b.id) / this.c.count + this.variant * 80);
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (T * i) / 8,
            r = i % 2 ? s * 0.4 : s;
          g.lineTo(b.x + r * cos(a), b.y + r * sin(a));
        }
        g.closePath();
        g.fillStyle = color;
        g.fill();
        disk(g, b.x, b.y, s * 0.22, "white");
        continue;
      }
      if (this.c.target_shape === "Candy") {
        const color = p[b.id % p.length];
        disk(g, b.x, b.y, s, color);
        ring(g, b.x, b.y, s * 0.82, "#00000050", s * 0.24);
        ring(
          g,
          b.x,
          b.y,
          s * 0.52,
          "white",
          s * 0.16,
          this.a + b.id,
          this.a + b.id + 4.3,
        );
        continue;
      }
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (T * i) / 10 + this.a,
          r = i % 2 ? s * 0.48 : s;
        g.lineTo(b.x + cos(a) * r, b.y + sin(a) * r);
      }
      g.fillStyle = p[b.id % p.length];
      g.fill();
    }
    const id = this.order[this.caught];
    if (id !== undefined) {
      const b = this.balls[id],
        a = this.angle(id),
        r =
          272 *
          (1 -
            Math.abs(
              2 * ((this.progress * this.c.count) / 0.87 - this.caught) - 1,
            ));
      line(g, 0, 0, r * cos(a), r * sin(a), "white", 2);
      disk(g, r * cos(a), r * sin(a), this.c.radius, "white");
      ring(g, b.x, b.y, 30 + 2 * sin(26 * this.t), "white", 3);
    }
    for (let i = 0; i < 16; i++) {
      const a = this.a + (T * i) / 16;
      line(g, 30 * cos(a), 30 * sin(a), 48 * cos(a), 48 * sin(a), "#ffc561", 5);
    }
    disk(g, 0, 0, 38, "#ffb343");
    disk(g, 0, 0, 31, "#fff1a3");
  }
}

// Each stage removes one bit of the grid address. Two neighbors at the
// same destination become one body with their combined value.
export class MergeGrid extends System {
  depth = floor(Math.log2(this.c.count));
  axes: boolean[] = [];
  stage = 0;
  constructor(w: World) {
    super(w);
    let x = floor(this.depth / 2),
      y = this.depth - x;
    while (x + y) {
      const horizontal = y === 0 || (x > 0 && w.rng() < x / (x + y));
      this.axes.push(horizontal);
      if (horizontal) x--;
      else y--;
    }
    this.balls.forEach((b) => (b.hidden = b.id >= 2 ** this.depth));
    this.step();
  }
  point(id: number, stage: number) {
    if (this.c.merge_shape === "Ring") {
      const group = 2 ** stage,
        n = 2 ** (this.depth - stage);
      const angle =
        (T * (floor(id / group) + 0.5)) / n + this.variant * PI + stage * 0.27;
      const size = min(56, 800 / n);
      const r = n === 1 ? 0 : min(268, 58 + 60 * Math.log2(n));
      return {
        x: r * cos(angle),
        y: r * sin(angle),
        r: size,
        keep: id % group === 0,
      };
    }
    let x = id % 2 ** floor(this.depth / 2),
      y = floor(id / 2 ** floor(this.depth / 2));
    let cols = 2 ** floor(this.depth / 2),
      rows = 2 ** Math.ceil(this.depth / 2);
    let keep = true;
    for (let i = 0; i < stage; i++) {
      if (this.axes[i]) {
        if (x % 2) keep = false;
        x = floor(x / 2);
        cols /= 2;
      } else {
        if (y % 2) keep = false;
        y = floor(y / 2);
        rows /= 2;
      }
    }
    const pitch = min(145, 540 / cols, 700 / rows);
    return {
      x: (x - (cols - 1) / 2) * pitch,
      y: (y - (rows - 1) / 2) * pitch,
      r: pitch * 0.38,
      keep,
    };
  }
  step() {
    const q = min(this.depth, (this.progress * this.depth) / 0.86);
    const j = floor(q);
    const f =
      (1 - cos(Math.PI * max(0, 1 - (1 - (q - j)) / this.c.spread))) / 2;
    for (const b of this.balls) {
      if (b.hidden) continue;
      const a = this.point(b.id, j),
        next = this.point(b.id, min(this.depth, j + 1));
      if (!a.keep) {
        b.hidden = true;
        this.cue(b, 3 * j, true);

        continue;
      }
      // The wave runs around the ring. Each adjoining pair meets at
      // the same point before the odd member disappears.
      const phase =
        this.c.merge_shape === "Ring"
          ? min(
              1,
              max(
                0,
                (q - j) * 1.6 -
                  (0.6 * floor(b.id / 2 ** (j + 1))) /
                    2 ** (this.depth - j - 1),
              ),
            )
          : 0;
      const u =
        this.c.merge_shape === "Ring"
          ? (1 - cos(Math.PI * phase ** (1 / this.c.spread))) / 2
          : f;
      b.x = a.x + (next.x - a.x) * u;
      b.y = a.y + (next.y - a.y) * u;
      b.tint = j;
      b.mark = String(2 ** (j + 1));
      b.size = a.r * (1 - 0.2 * u);
      if (this.stage !== j) b.trail = [];
    }
    this.stage = j;
    this.label =
      2 ** (this.depth - j) + " LEFT  •  TARGET " + 2 ** (this.depth + 1);
    if (j === this.depth && this.t > 0)
      this.w.finish(2 ** (j + 1) + " REACHED");
  }
  paint(g: Pen, p: string[]) {
    for (let j = 0; j < this.depth; j++)
      disk(
        g,
        (j - (this.depth - 1) / 2) * 42,
        397,
        10,
        j < this.stage ? p[j % p.length] : "#43516b",
      );
  }
}
