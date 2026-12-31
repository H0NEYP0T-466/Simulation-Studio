import type { World } from "../core";
import {
  System,
  type Pen,
  type Marble,
  T,
  PI,
  dt,
  sin,
  cos,
  hypot,
  min,
  max,
  abs,
  floor,
  line,
  ring,
  disk,
  text,
  hue,
} from "./system";

const bowl = 260,
  neck = 94,
  lip = -Math.sqrt(bowl * bowl - neck * neck);
const colors = [
  "#59e5ca",
  "#87acff",
  "#ff8da7",
  "#ffcf65",
  "#c295ff",
  "#e1ff87",
  "#ffa071",
];
// Finite drop budget. A contact removes one body and conserves the sum of the printed values.
const ladders: Record<string, string[]> = {
  Browsers: ["IE", "OP", "EDGE", "SAFARI", "FOX", "CHROME", "TOR", "BRAVE"],
  "Dev tools": ["BOT", "VIM", "CODE", "IDE", "CHAT", "CLAUDE", "STACK", "GIT"],
};
export class MergeLab extends System {
  ladder: string;
  tier(level: number) {
    return ladders[this.ladder]?.[level - 1] ?? String(2 ** level);
  }
  get objective() {
    return this.ladder === "Numbers" ? "" : this.tier(this.c.merge_goal);
  }
  hideBodies = true;
  emitted = 0;
  best = 0;
  total = 0;
  merges = 0;
  bumpers: { x: number; y: number; flash: number }[] = [];
  constructor(w: World) {
    super(w);
    this.ladder =
      this.c.merge_ladder === "Seeded"
        ? w.rng() < 0.5
          ? "Browsers"
          : "Dev tools"
        : this.c.merge_ladder;
    for (const b of this.balls) {
      b.hidden = true;
      b.x = b.y = b.vx = b.vy = 0;
    }
    for (let i = 0; i < this.c.bumper_count; i++) {
      const side = i % 2 ? 1 : -1;
      const single = i === this.c.bumper_count - 1 && i % 2 === 0;
      this.bumpers.push({
        x: single ? 0 : side * (i < 2 ? 112 : 156),
        y: i < 2 ? -84 : i < 4 ? 18 : 60,
        flash: -1,
      });
    }
    this.release();
  }
  release() {
    const b = this.balls[this.emitted];
    const { min_rank, max_rank, feed_pattern, radius } = this.c;
    const rank =
      min(min_rank, max_rank) +
      floor(this.w.rng() * (abs(min_rank - max_rank) + 1));
    b.level = rank;
    b.size = this.size(rank);
    const span = neck - b.size - 2;
    const side =
      feed_pattern === "Twin"
        ? (this.emitted % 2 === 0 ? -1 : 1) * 0.92
        : (this.w.rng() * 2 - 1) * (feed_pattern === "Scatter" ? 1 : 0.42);
    b.x = span * side;
    b.y = -319 + radius;
    b.vx = 60 * (this.w.rng() - 0.5);
    // A center feeder aims alternating shots through the mouth toward each pin.
    if (feed_pattern === "Center" && this.bumpers.length >= 2) {
      const direction = this.emitted % 2 === 0 ? -1 : 1;
      b.x *= 0.2;
      b.vx = direction * 154 + b.vx * 0.25;
    }
    b.vy = 105;
    b.hidden = false;
    this.best = max(this.best, 2 ** rank);
    this.total += 2 ** rank;
    this.emitted++;
  }
  size(level: number) {
    return min(84, this.c.radius * 1.85 * 1.275 ** (level - 1));
  }
  // A disk may pass through the open throat. Large merged balls are redirected
  // inside the bulb whenever they no longer fit the narrower channel.
  boundary(b: Marble) {
    const r = b.size!;
    let hit = false;
    if (b.y < lip) {
      if (abs(b.x) > neck - r) {
        const side = Math.sign(b.x);
        b.x = side * (neck - r);
        hit = this.bounce(b, -side, 0);
      }
      if (b.y < -325) {
        b.y = -325;
        b.vy = abs(b.vy);
      }
    } else if (b.y < 0 && abs(b.x) < neck) {
      const dx = b.x - Math.sign(b.x || 1) * neck,
        dy = b.y - lip;
      const dist = hypot(dx, dy) || 1;
      if (dist < r) {
        b.x += (dx * (r - dist)) / dist;
        b.y += (dy * (r - dist)) / dist;
        hit = this.bounce(b, dx / dist, dy / dist);
      }
    } else hit = this.contain(b, bowl);
    for (const pin of this.bumpers) {
      const dx = b.x - pin.x,
        dy = b.y - pin.y,
        d = hypot(dx, dy),
        limit = r + 19;
      if (d >= limit) continue;
      const nx = d ? dx / d : 1,
        ny = d ? dy / d : 0;
      b.x = pin.x + nx * limit;
      b.y = pin.y + ny * limit;
      if (this.bounce(b, nx, ny, 0, 1.02)) {
        pin.flash = this.t;
        this.cue(b, 8);
      }
    }
    if (hit && hypot(b.vx, b.vy) > 190) this.cue(b);
  }
  contact(b: Marble, o: Marble) {
    const x = o.x - b.x,
      y = o.y - b.y,
      r = b.size! + o.size!;
    if (x * x + y * y >= r * r) return;
    if (b.level === o.level && !this.w.result) {
      b.x += x * 0.5;
      b.y += y * 0.5;
      b.vx = (b.vx + o.vx) * 0.5;
      b.vy = (b.vy + o.vy) * 0.5 - 38;
      b.level = b.level! + 1;
      b.size = this.size(b.level);
      b.ready = this.t;
      o.hidden = true;
      this.merges++;
      this.best = max(this.best, 2 ** b.level);
      this.cue(b, 2 * b.level, true);
      return;
    }
    const d = hypot(x, y),
      nx = d ? x / d : 1,
      ny = d ? y / d : 0;
    const share = o.size! ** 2 / (b.size! ** 2 + o.size! ** 2);
    b.x -= nx * (r - d) * share;
    b.y -= ny * (r - d) * share;
    o.x += nx * (r - d) * (1 - share);
    o.y += ny * (r - d) * (1 - share);
    const impulse =
      max(0, (b.vx - o.vx) * nx + (b.vy - o.vy) * ny) *
      (1 + this.c.bounce * 0.65);
    b.vx -= nx * impulse * share;
    b.vy -= ny * impulse * share;
    o.vx += nx * impulse * (1 - share);
    o.vy += ny * impulse * (1 - share);
  }
  step() {
    if (this.w.result) return;
    if (
      this.emitted < this.c.count &&
      this.progress >=
        (0.77 *
          (this.c.feed_pattern === "Pulse"
            ? this.emitted - 0.55 * (this.emitted % 3)
            : this.emitted)) /
          this.c.count
    )
      this.release();
    const wind = sin(this.t * 2.1 + this.variant) * this.c.tilt_force;
    for (let i = 0; i < this.emitted; i++) {
      const b = this.balls[i];
      if (b.hidden) continue;
      b.vx += dt * wind;
      this.move(b, this.c.gravity);
      this.boundary(b);
    }
    for (let i = 0; i < this.emitted; i++) {
      const b = this.balls[i];
      if (b.hidden) continue;
      for (let j = i + 1; j < this.emitted; j++) {
        const o = this.balls[j];
        if (!o.hidden) this.contact(b, o);
      }
      this.boundary(b);
    }
    this.label = "BEST " + this.tier(Math.log2(this.best));
    if (this.objective && this.best >= 2 ** this.c.merge_goal) {
      this.label = "UNLOCKED  " + this.objective;
    }
    if (this.progress >= 0.9) this.w.finish(this.label);
  }
  paint(g: Pen) {
    const opening = Math.asin(neck / bowl),
      base = -PI / 2 + opening;
    for (let i = 0; i < 72; i++) {
      const start = base + ((T - 2 * opening) * i) / 72;
      ring(
        g,
        0,
        0,
        bowl,
        hue(i * 5 + this.t * 38),
        4,
        start,
        start + (T - 2 * opening) / 72 + 0.002,
      );
    }
    for (const side of [-1, 1])
      line(g, side * neck, -332, side * neck, lip, hue(this.t * 38), 4);
    for (const pin of this.bumpers) {
      disk(g, pin.x, pin.y, 19, "#597fff");
      ring(g, pin.x, pin.y, 17, "#ccf6ff", 4);
      disk(g, pin.x, pin.y, 8, "#f0faff");
      const age = (this.t - pin.flash) / 0.3;
      if (age < 1)
        ring(g, pin.x, pin.y, 20 + age * 22, "#92e5ff", 4 * (1 - age));
    }
    for (const b of this.balls) {
      if (b.hidden) continue;
      const color = colors[(b.level! - 1) % colors.length],
        r = b.size!;
      disk(g, b.x, b.y, r - 2, color);
      ring(g, b.x, b.y, r, color, 2);
      text(
        g,
        b.x,
        b.y,
        this.tier(b.level!),
        "#101424",
        min(36, 1.2 * r, (2.4 * r) / this.tier(b.level!).length),
      );
      if (b.ready !== undefined && this.t - b.ready < 0.35) {
        const age = (this.t - b.ready) / 0.35;
        for (let i = 0; i < 10; i++) {
          const a = (T * i) / 10 + b.id;
          disk(
            g,
            b.x + (r + age * 45) * cos(a),
            b.y + (r + age * 45) * sin(a),
            3 * (1 - age),
            color,
          );
        }
      }
    }
    if (
      this.objective &&
      this.w.result &&
      this.best >= 2 ** this.c.merge_goal
    ) {
      const q = min(
        1,
        (this.t - this.w.result.at) / min(0.45, this.c.duration * 0.06),
      );
      const r = 206 * (1 - (1 - q) ** 3);
      if (r > 0) {
        disk(g, 0, 0, 257, "#080d20dc");
        const color = this.ladder === "Browsers" ? "#9e54dd" : "#ea7937";
        disk(g, 0, 0, r, color);
        ring(g, 0, 0, r * 0.88, "#ffffff99", 3);
        for (let j = 0; j < 20; j++) {
          const a = this.a * 0.55 + (T * j) / 20;
          disk(
            g,
            (r + 19) * cos(a),
            (r + 19) * sin(a),
            4 + 2 * sin(a * 5),
            "#ffea92",
          );
        }
        text(
          g,
          0,
          0,
          this.objective,
          "white",
          min(r * 0.62, (r * 2) / this.objective.length),
        );
      }
    }
    if (!this.c.hud)
      text(
        g,
        0,
        307,
        this.w.result
          ? this.label
          : this.objective
            ? "REACH  " + this.objective
            : "MATCH EQUAL NUMBERS",
        "#ffdb79",
        24,
      );
  }
}
