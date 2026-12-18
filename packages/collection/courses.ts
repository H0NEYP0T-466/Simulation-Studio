import {
  System,
  type Marble,
  type Pen,
  dt,
  T,
  sin,
  cos,
  abs,
  hypot,
  max,
  min,
  floor,
  disk,
  ring,
  line,
  text,
  hue,
} from "./system";
import type { World } from "../core";

type Rail = {
  x: number;
  y: number;
  u: number;
  v: number;
  r: number;
  level: number;
};
export class Course extends System {
  rails: Rail[] = [];
  active = 1;
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      this.drop(b);
      b.y += w.rng() * 90;
      b.hidden = this.kind === "multiplier" && b.id > 0;
    }
    this.layout();
  }
  drop(b: Marble) {
    b.lane = 0;
    b.y = -295;
    b.x = (this.w.rng() - 0.5) * 410;
    b.vx = this.w.rng() * 70 - 35;
    b.vy = 45;
    b.trail = [];
    if (this.kind === "duel") b.x = b.x * 0.44 + (b.id % 2 ? 145 : -145);
    if (this.kind === "switchback") b.x = -265 + this.w.rng() * 80;
  }
  layout() {
    const k = this.kind,
      c = this.c,
      n = c.rows;
    this.rails = [];
    const bar = (
      x: number,
      y: number,
      u: number,
      v: number,
      r: number,
      level: number,
    ) => this.rails.push({ x, y, u, v, r, level });
    if (k === "hourglass") {
      const throat = 12 + c.gap * 0.45;
      for (const dir of [-1, 1]) bar(dir * 300, -170, dir * throat, 25, 6, 0);
      return;
    }
    for (let j = 0; j < n; j++) {
      const h = 510 / n,
        y = -193 + j * h,
        dir = j % 2 ? -1 : 1;
      if (k === "switchback") bar(-dir * 300, y, dir * 209, y + h * 0.57, 5, j);
      if (k === "pinball")
        for (let i = 0; i < 6; i++) {
          const x = -235 + i * 94 + 36 * sin(this.a * 1.4 + j * 2 + i * 0.38);
          bar(x, y, x, y, 14, j);
        }
      if (k === "slalom" || k === "duel") {
        const width = k === "duel" ? 150 : 300;
        for (let i = 0; i < 300 / width; i++) {
          const center = -300 + width + 2 * width * i;
          const gap = c.gap * 0.45 + 14,
            lane =
              center + sin(this.a + j * 2.2 + i * 2.6) * (width - gap - 14);
          bar(center - width, y, lane - gap, y, 5, j);
          bar(lane + gap, y, center + width, y, 5, j);
        }
      }
      if (k === "multiplier") bar(-300, y, 300, y, 2, j);
    }
  }
  step() {
    if (
      this.kind === "pinball" ||
      this.kind === "duel" ||
      this.kind === "slalom"
    )
      this.layout();
    for (const b of this.balls) {
      if (b.hidden) continue;
      this.move(b, this.c.gravity);
      const dual = this.kind === "duel",
        cx = dual ? (b.id % 2 ? 150 : -150) : 0,
        limit = (dual ? 150 : 300) - this.c.radius;
      if (abs(b.x - cx) > limit) {
        b.x = cx + Math.sign(b.x - cx) * limit;
        b.vx *= -1;
      }
      if (b.y < -308) {
        b.y = -308;
        b.vy = abs(b.vy);
      }
      for (const rail of this.rails) {
        const { x, y, u, v, r, level } = rail;
        if (this.kind === "multiplier") {
          if (b.y >= y && b.lane === level) {
            b.lane++;
            this.cue(b, level * 2);
            if (this.active < this.c.count) {
              const next = this.balls[this.active++];
              Object.assign(next, {
                hidden: false,
                x: b.x,
                y: b.y,
                lane: b.lane,
                vx: b.vx + 68,
                vy: b.vy,
              });
              b.vx -= 68;
            }
          }
          continue;
        }
        if (b.y < y - r - this.c.radius || b.y > v + r + this.c.radius)
          continue;
        const dx = u - x,
          dy = v - y,
          f = max(
            0,
            min(
              1,
              ((b.x - x) * dx + (b.y - y) * dy) / (dx * dx + dy * dy || 1),
            ),
          );
        const ox = b.x - x - dx * f,
          oy = b.y - y - dy * f,
          d = hypot(ox, oy),
          size = this.c.radius + r;
        if (d >= size || d === 0) continue;
        const nx = ox / d,
          ny = oy / d;
        b.x += nx * (size - d);
        b.y += ny * (size - d);
        if (
          this.bounce(
            b,
            nx,
            ny,
            0,
            this.kind === "pinball" ? 1.06 : min(0.6, this.c.bounce * 0.5),
          )
        )
          this.cue(b, level * 2);
        if (this.kind === "slalom" || this.kind === "duel")
          b.vx += sin(this.a * 4 + level) * 1.7;
      }
      if (b.y > 302) {
        this.w.winner ??= b.id;
        this.cue(b, 19, true);
        if (this.kind === "multiplier") {
          b.hidden = true;
        } else this.drop(b);
      }
    }
    if (this.kind === "multiplier" && this.balls.every((b) => b.hidden)) {
      this.active = 1;
      this.drop(this.balls[0]);
      this.balls[0].hidden = false;
    }
    this.label =
      this.kind === "duel" && this.w.winner !== undefined
        ? "FIRST  " + (this.w.winner % 2 ? "RIGHT" : "LEFT")
        : "COLLECTED  " + this.w.score;
  }
  paint(g: Pen, p: string[]) {
    for (const x of this.kind === "duel" ? [-300, 0, 300] : [-300, 300])
      line(g, x, -310, x, 310, "#93a4c295");
    for (const { x, y, u, v, r, level } of this.rails) {
      const col = p[level % p.length];
      if (x === u) {
        disk(g, x, y, r, col + "52");
        ring(g, x, y, r, col);
        disk(g, x, y, 5, "white");
      } else if (this.kind === "multiplier") {
        line(g, x, y, u, y, col + "55", 2);
        text(g, 245, y - 8, "×2", col, 17);
      } else {
        line(g, x, y, u, v, col + "44", r * 2.5);
        line(g, x, y, u, v, col, 4);
      }
    }
    for (let i = 0; i < 30; i++)
      line(g, -300 + i * 20, 307, -292 + i * 20, 307, p[0], 5);
  }
}

type Brick = { x: number; y: number; hp: number; tone: number };
export class Demolition extends System {
  blocks: Brick[] = [];
  active = 1;
  initial = 0;
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    const k = this.kind,
      n = this.c.tiles;
    this.blocks = [];
    if (k === "brick_orbit") {
      for (let j = 0; j < this.c.rings; j++) {
        const r = 103 + (j * 172) / max(1, this.c.rings - 1),
          n = floor((T * r) / 24);
        for (let i = 0; i < n; i++)
          this.blocks.push({
            x: r * cos((T * i) / n),
            y: r * sin((T * i) / n),
            hp: 1,
            tone: j * 34 + 174,
          });
      }
    } else
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const x = ((i + 0.5 - n / 2) * 2) / n,
            y = ((j + 0.5 - n / 2) * 2) / n;
          if (k === "heart" && (x * x + y * y - 0.64) ** 3 + x * x * y ** 3 > 0)
            continue;
          if (k === "diamond" && abs(x) + abs(y) > 0.99) continue;
          if (k === "brick" && j >= n * 0.64) continue;
          this.blocks.push({
            x: 263 * x,
            y: 200 * y - 78,
            hp: k === "diamond" ? 2 : 1,
            tone: 300 - (j * 215) / n,
          });
        }
    this.active = 1;
    this.initial = this.blocks.length;
    for (const b of this.balls) {
      b.hidden = b.id > 0;
      b.trail = [];
      b.x = 0;
      b.y = k === "brick_orbit" ? 0 : 236;
      b.vx = 145 + this.w.rng() * 120;
      b.vy = -330;
    }
  }
  step() {
    const radial = this.kind === "brick_orbit",
      r = radial ? 10 : 186 / this.c.tiles;
    for (const b of this.balls) {
      if (b.hidden) continue;
      b.x += dt * this.c.speed * b.vx;
      b.y += dt * this.c.speed * b.vy;
      if (radial ? this.contain(b) : this.box(b)) this.cue(b);
      for (let i = this.blocks.length - 1; i >= 0; i--) {
        const tile = this.blocks[i],
          x = b.x - tile.x,
          y = b.y - tile.y;
        if (abs(x) > r + this.c.radius || abs(y) > r + this.c.radius) continue;
        const d = hypot(x, y) || 1;
        this.bounce(b, x / d, y / d, 0, 1);
        if (--tile.hp === 0) {
          this.blocks.splice(i, 1);
          this.cue(b, i % 14, true);
          if (this.active < this.c.count) {
            const child = this.balls[this.active++];
            child.hidden = false;
            child.x = tile.x;
            child.y = tile.y;
            this.launch(child, 380);
          }
        } else this.cue(b, 2);
        break;
      }
      const d = hypot(b.vx, b.vy) || 1;
      b.vx *= 385 / d;
      b.vy *= 385 / d;
    }
    this.label = this.blocks.length + " / " + this.initial + " LEFT";
    if (!this.blocks.length) this.reset();
  }
  paint(g: Pen) {
    const radial = this.kind === "brick_orbit";
    if (radial) ring(g, 0, 0, 306, "#bac7ef99");
    else {
      g.strokeStyle = "#bac7ef88";
      g.lineWidth = 3;
      g.strokeRect(-300, -300, 600, 600);
    }
    for (const b of this.blocks) {
      const col = hue(b.tone),
        x = 250 / this.c.tiles,
        y = 185 / this.c.tiles;
      if (radial) disk(g, b.x, b.y, 10, col);
      else {
        g.fillStyle = col;
        g.fillRect(b.x - x, b.y - y, 2 * x, 2 * y);
        if (this.kind === "diamond" && b.hp === 1)
          line(g, b.x - x, b.y + y, b.x + x, b.y - y, "#19172d");
      }
    }
  }
}
export class Swarm extends System {
  constructor(w: World) {
    super(w);
    this.balls.forEach((b) => {
      this.launch(b);
      this.assign(b);
    });
  }
  assign(b: Marble) {
    b.ready = 0;
    b.level = 1;
    if (this.kind === "infection") b.tint = b.id === 0 ? 3 : 1;
    if (this.kind === "rps") b.tint = b.id % 3;
    if (this.kind === "fusion") {
      b.mark = "2";
      b.size = this.c.radius;
      b.tint = 0;
    }
    if (this.kind === "absorb" && b.id === 0) {
      b.size = 32;
      b.tint = 3;
    }
  }
  step() {
    const k = this.kind,
      c = this.c,
      merge = k === "fusion",
      absorb = k === "absorb";
    for (const b of this.balls) {
      if (merge) this.move(b, c.gravity);
      else {
        b.x += b.vx * c.speed * dt;
        b.y += b.vy * c.speed * dt;
      }
      if (this.contain(b, 300, 0) && merge) this.cue(b);
    }
    for (const b of this.balls)
      for (let j = b.id + 1; j < this.balls.length; j++) {
        const o = this.balls[j],
          r = (b.size ?? c.radius) + (o.size ?? c.radius);
        const x = o.x - b.x,
          y = o.y - b.y;
        if (abs(x) > r || abs(y) > r) continue;
        const d = hypot(x, y) || 0.01;
        if (d >= r) continue;
        const nx = x / d,
          ny = y / d,
          over = (r - d) * 0.5;
        b.x -= nx * over;
        b.y -= ny * over;
        o.x += nx * over;
        o.y += ny * over;
        const v = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny;
        if (v > 0) {
          const imp = v * (merge ? 0.92 : 1);
          b.vx -= imp * nx;
          b.vy -= imp * ny;
          o.vx += imp * nx;
          o.vy += imp * ny;
        }
        if (merge || absorb) {
          if (merge ? b.level !== o.level : b.id !== 0) continue;
          const rank = (b.level ?? 1) + 1;
          b.level = rank;
          b.size = merge ? c.radius * sqrtRank(rank) : min(90, 32 + rank * 3);
          b.tint = rank % 4;
          if (merge) b.mark = String(2 ** rank);
          this.cue(b, rank * 2, true);
          if (rank >= (merge ? 7 : 20)) this.assign(b);
          this.assign(o);
          o.x = this.w.rng() * 160 - 80;
          o.y = -220;
          this.launch(o, 175);
        } else if (
          o.tint !== b.tint &&
          this.t >= (o.ready ?? 0) &&
          this.t >= (b.ready ?? 0)
        ) {
          const bWins =
            k === "infection"
              ? b.tint === 3
              : ((b.tint ?? 0) + 1) % 3 === o.tint;
          const loser = bWins ? o : b;
          loser.tint = bWins ? b.tint : o.tint;
          b.ready = o.ready = this.t + c.cooldown;
          this.cue(loser, 5 * (loser.tint ?? 0), true);
        }
      }
    for (const b of this.balls) {
      const d = hypot(b.vx, b.vy);
      if (!merge && d > 0 && d < 215) {
        b.vx *= 215 / d;
        b.vy *= 215 / d;
      }
      this.contain(b, 300);
    }
    if (merge || absorb)
      this.label = this.w.score + (merge ? " FUSIONS" : " ABSORBED");
    else {
      const groups = [0, 1, 2, 3].map(
        (i) => this.balls.filter((b) => b.tint === i).length,
      );
      this.label =
        k === "rps"
          ? groups.slice(0, 3).join("    /    ")
          : groups[3] + " RED    " + groups[1] + " BLUE";
      if (
        this.balls.length > 1 &&
        groups.includes(c.count) &&
        this.w.tick % 480 === 0
      )
        this.balls.forEach((b) => this.assign(b));
    }
  }
  paint(g: Pen, p: string[]) {
    ring(g, 0, 0, 302, "#adc6ee88", 4);
    if (this.kind === "fusion") {
      line(g, -80, -300, -80, -250, p[1]);
      line(g, 80, -300, 80, -250, p[1]);
    }
  }
}
function sqrtRank(level: number) {
  return Math.min(4, Math.sqrt(2 ** (level - 1)));
}
