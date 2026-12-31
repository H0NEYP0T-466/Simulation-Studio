import type { World } from "../core";
import {
  System,
  type Pen,
  type Marble,
  min,
  max,
  floor,
  cos,
  sin,
  T,
  disk,
  ring,
  line,
  text,
  sqrt,
  dt,
} from "./system";
const colors = ["#62bfff", "#6af8a4", "#ffad55"],
  names = ["ROCK", "PAPER", "SCISSORS"];
const sign = (g: Pen, x: number, y: number, r: number, k: number) => {
  const col = colors[k];
  if (k === 0) {
    g.fillStyle = col;
    g.beginPath();
    for (let j = 0; j < 6; j++)
      g.lineTo(x + r * cos((j * T) / 6 + 0.3), y + r * sin((j * T) / 6 + 0.3));
    g.closePath();
    g.fill();
    line(g, x - r * 0.7, y, x + r * 0.7, y - r * 0.28, "#ffffff99", r * 0.26);
  } else if (k === 1) {
    g.fillStyle = col;
    g.fillRect(x - r * 0.8, y - r, r * 1.6, r * 2);
    for (let j = -1; j <= 1; j++)
      line(
        g,
        x - r * 0.5,
        y + r * j * 0.45,
        x + r * 0.5,
        y + r * j * 0.45,
        "#154b3c",
        r * 0.18,
      );
  } else
    for (const d of [-1, 1]) {
      ring(g, x + d * r * 0.57, y + r * 0.57, r * 0.29, col, r * 0.22);
      line(
        g,
        x + d * r * 0.42,
        y + r * 0.37,
        x - d * r * 0.89,
        y - r * 0.96,
        col,
        r * 0.27,
      );
    }
};
export class Kingdoms extends System {
  hideBodies = true;
  census = [0, 0, 0];
  conversions = 0;
  posts: [number, number, number][] = [];
  constructor(w: World) {
    super(w);
    const { lone_team: team, count, rps_arena: arena } = this.c;
    if (arena === "Island") this.posts.push([0, 0, 90]);
    for (const d of [-1, 1]) {
      if (arena === "Hourglass") this.posts.push([222 * d, 0, 162]);
      if (arena === "Pillars")
        for (const v of [-1, 1]) this.posts.push([134 * d, 134 * v, 55]);
      if (arena === "Gate")
        for (let j = 0; j < 7; j++) this.posts.push([0, d * (84 + 34 * j), 18]);
    }
    if (arena === "Twin lanes") {
      for (const d of [-1, 1])
        for (let j = -5; j <= 5; j++) this.posts.push([108 * d, 34 * j, 18]);
    }
    if (arena === "Diagonal") {
      for (const d of [-1, 1])
        for (let j = 0; j < 7; j++) {
          const q = (95 + 25 * j) * d;
          this.posts.push([q, q, 19]);
        }
    }
    if (arena === "Whirlpool" || arena === "Trio") {
      const n = arena === "Trio" ? 3 : 5;
      for (let j = 0; j < n; j++) {
        const a = (T * j) / n + (n === 3 ? -T / 4 : 0);
        this.posts.push([119 * cos(a), 119 * sin(a), n === 3 ? 57 : 36]);
      }
    }
    const sole = ["Rock", "Paper", "Scissors"].indexOf(team);
    const cut = max(1, min(count - 2, floor(count * (0.4 + w.rng() * 0.2))));
    const shape = arena === "Hourglass" ? T / 4 : 0;
    const seen = [0, 0, 0];
    for (const b of this.balls) {
      const minority = max(1, floor(count * 0.08));
      const group =
        team === "Paper pair"
          ? b.id < min(2, count - 2)
            ? 1
            : b.id % 2
              ? 0
              : 2
          : team === "Rock wave"
            ? b.id < minority
              ? 1
              : b.id < 2 * minority
                ? 2
                : 0
            : sole < 0
              ? team === "Corner"
                ? b.id < max(1, floor(count / 3.7))
                  ? 0
                  : b.id < count - max(1, floor(count / 4))
                    ? 1
                    : 2
                : b.id % 3
              : b.id === 0
                ? sole
                : (sole + (b.id <= cut ? 1 : 2)) % 3;
      b.tint = group;
      b.ready = 0;
      const angle = (group * T) / 3 - T / 4;
      const side = group === sole ? 0 : group === (sole + 1) % 3 ? 1 : -1;
      const off = seen[group]++,
        q = 2.4 * off,
        len = 13 * sqrt(off);
      const dir = w.rng() * T;
      let x = 0,
        y = 0;
      if (team === "Paper pair") {
        x = (group - 1) * 188;
      } else if (team === "Rock wave") {
        y = group === 0 ? -195 : 190;
        x = group === 0 ? 0 : group === 1 ? -187 : 187;
      } else if (team === "Mirrored") {
        x = group === 0 ? -171 : group === 1 ? 141 : (off % 2 ? -1 : 1) * 161;
        y = group === 0 ? 155 : group === 1 ? -152 : x;
      } else if (team === "Corner") {
        x = (group - 1) * 161;
        y = x;
      } else if (sole < 0) {
        x = 170 * cos(angle);
        y = 170 * sin(angle);
      } else {
        x = 151 * side * cos(shape);
        y = 151 * side * sin(shape);
        if (arena === "Island" && !side) y = 152;
      }
      if (team === "Rock wave" && group === 0) {
        x += ((off % 14) - 6.5) * 19;
        y += floor(off / 14) * 15 - 60;
      }
      const spread = team === "Rock wave" && group === 0 ? 0 : len;
      b.x = x + spread * cos(q);
      b.y = y + spread * sin(q);
      b.vx = 116 * this.c.speed * cos(dir);
      b.vy = 116 * this.c.speed * sin(dir);
      this.census[group]++;
    }
  }
  get compression() {
    return max(0, min(1, (this.progress - 0.36) / 0.48));
  }
  get edge() {
    return 290 - 113 * this.compression;
  }
  step() {
    if (this.w.result) return;
    const edge = this.edge,
      r = 7,
      scale = edge / 290;
    for (const b of this.balls) {
      const speed = 116 * this.c.speed;
      const v = Math.hypot(b.vx, b.vy);
      if (v === 0) b.vx = speed;
      else {
        b.vx *= speed / v;
        b.vy *= speed / v;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      for (const [x, y, rad] of this.posts) {
        const dx = b.x - x * scale,
          dy = b.y - y * scale,
          limit = rad * scale + r;
        if (dx * dx + dy * dy >= limit * limit) continue;
        const d = Math.hypot(dx, dy),
          nx = d ? dx / d : 1,
          ny = d ? dy / d : 0;
        b.x = x * scale + nx * limit;
        b.y = y * scale + ny * limit;
        this.bounce(b, nx, ny, 0, 1);
      }
      for (const key of ["x", "y"] as const)
        if (Math.abs(b[key]) > edge - r) {
          const v = key === "x" ? "vx" : "vy",
            dir = Math.sign(b[key]);
          b[key] = dir * (edge - r);
          b[v] = -dir * Math.abs(b[v]);
        }
    }
    for (let i = 0; i < this.balls.length; i++) {
      const a = this.balls[i];
      for (let j = i + 1; j < this.balls.length; j++) {
        const b = this.balls[j],
          dx = b.x - a.x,
          dy = b.y - a.y,
          d2 = dx * dx + dy * dy;
        if (d2 >= 4 * r * r) continue;
        const d = sqrt(d2),
          nx = d ? dx / d : 1,
          ny = d ? dy / d : 0,
          s = r - d / 2;
        b.x += nx * s;
        b.y += ny * s;
        a.x -= nx * s;
        a.y -= ny * s;
        const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (approach > 0) {
          a.vx -= nx * approach;
          a.vy -= ny * approach;
          b.vx += nx * approach;
          b.vy += ny * approach;
          if (a.tint !== b.tint && a.ready! <= this.t && b.ready! <= this.t) {
            if ((a.tint! + 1) % 3 === b.tint) this.take(b, a);
            else this.take(a, b);
          }
        }
      }
    }
    const best = max(...this.census),
      winner = this.census.indexOf(best);
    this.label =
      this.compression > 0 && this.compression < 0.27
        ? "WALLS CLOSING"
        : names[winner] + " IN FRONT";
    if (best === this.c.count || this.w.closing) {
      const draw = this.census.filter((n) => n === best).length > 1;
      if (!draw) this.w.winner = winner;
      this.label = draw
        ? "DRAW"
        : names[winner] + (best === this.c.count ? " WINS" : " LEADS AT TIME");
      this.w.finish(
        this.label,
        true,
        this.balls.find((b) => b.tint === winner),
      );
    }
  }
  take(a: Marble, b: Marble) {
    this.census[b.tint!]--;
    this.census[a.tint!]++;
    this.conversions++;
    b.tint = a.tint;
    b.ready = this.t + this.c.cooldown;
    this.cue(b, 4 * b.tint!);
  }
  paint(g: Pen) {
    const edge = this.edge,
      s = edge / 290;
    g.strokeStyle = this.compression ? "#ffd85d" : "#ffffff99";
    g.lineWidth = 3;
    g.strokeRect(-edge, -edge, edge * 2, edge * 2);
    for (const [x, y, r] of this.posts) {
      disk(g, x * s, y * s, r * s, "#1f273c");
      ring(g, x * s, y * s, r * s, g.strokeStyle.toString(), 1);
    }
    let x = -290;
    for (let j = 0; j < 3; j++) {
      sign(g, 184 * (j - 1) - 45, -319, 14, j);
      text(g, 184 * (j - 1) + 16, -319, String(this.census[j]), colors[j], 27);
      const len = (580 * this.census[j]) / this.c.count;
      line(g, x, 305, x + len, 305, colors[j], 10);
      x += len;
    }
    for (const b of this.balls) sign(g, b.x, b.y, 7, b.tint!);
    if (this.w.result && this.w.winner !== undefined) {
      disk(g, 0, 0, 94, "#070b18e6");
      sign(g, 0, 0, 61, this.w.winner);
    }
    if (!this.c.hud)
      text(
        g,
        0,
        g.canvas.height / g.canvas.width > 1.3 ? 353 : 328,
        this.label,
        goldColor(this.w.winner),
        23,
      );
  }
}
function goldColor(winner: number | undefined) {
  return winner === undefined ? "#ffdf89" : colors[winner];
}
