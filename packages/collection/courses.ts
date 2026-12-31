import { cloverBlocks } from "./clover";
import {
  System,
  type Marble,
  type Pen,
  dt,
  T,
  PI,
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
  // Gate lanes determine both the physical dividers and the finish order layout.
  readonly gateLanes =
    this.kind === "duel" ? 2 : this.kind === "slalom" ? 1 : 0;
  rails: Rail[] = [];
  get collecting() {
    return this.kind === "hourglass" || this.kind === "multiplier";
  }
  active = 1;
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      this.drop(b);
      if (this.finite && !this.collecting) b.mark = String(b.id + 1);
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
    if (this.gateLanes === 2) b.x = b.x * 0.44 + (b.id % 2 ? 145 : -145);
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
      if (this.gateLanes > 0) {
        const width = 300 / this.gateLanes;
        for (let i = 0; i < this.gateLanes; i++) {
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
    if (this.kind === "pinball" || this.gateLanes > 0) this.layout();
    for (const b of this.balls) {
      if (b.hidden) continue;
      if (this.finite) {
        if (b.level && !this.collecting) {
          // Keep competitors on their own side and show the actual order.
          const dual = this.gateLanes === 2,
            rank = b.level - 1;
          const x = dual
            ? (b.id % 2 ? 150 : -150) +
              ((b.id >> 1) - floor((this.c.count - 1) / 4)) *
                min(32, 440 / this.c.count)
            : 540 * ((rank + 0.5) / this.c.count - 0.5);
          b.x += (x - b.x) * 0.05;
          b.y += (316 - b.y) * 0.05;
          continue;
        }
        if (b.level) {
          const slot = b.level - 1,
            cols = Math.min(20, this.c.count);
          const x =
              ((slot % cols) - (cols - 1) / 2) *
              Math.min(23, 2 * this.c.radius + 4),
            y = 283 - floor(slot / cols) * (2 * this.c.radius + 3);
          b.x += (x - b.x) * 0.05;
          b.y += (y - b.y) * 0.05;
          continue;
        }
        if (
          this.kind === "hourglass" &&
          this.progress < (0.56 * b.id) / this.c.count
        )
          continue;
        if (this.gateLanes > 0) {
          const rail = this.rails.find(
            (r) =>
              r.y > b.y &&
              r.x === (this.gateLanes === 1 ? -300 : b.id % 2 ? 0 : -300),
          );
          if (rail && rail.y - b.y < 78) {
            const target = rail.u + this.c.gap * 0.45 + 14;
            b.vx += ((target - b.x) * 6 - b.vx) * dt * (1 + this.progress * 8);
          }
        }
        if (this.kind === "switchback") {
          const rail = this.rails.find((r) => b.y <= r.v + 6);
          if (rail)
            b.vx += Math.sign(rail.u - rail.x) * this.c.gravity * dt * 0.85;
        }
      }
      if (!this.finite) this.move(b, this.c.gravity);
      else {
        const slow =
          this.kind === "multiplier"
            ? Math.max(1, this.c.duration * 0.6)
            : this.gateLanes === 2
              ? 1.38
              : 1;
        b.vy += (this.c.gravity * dt) / slow;
        b.x += (b.vx * dt) / slow;
        b.y += (b.vy * dt) / slow;
      }
      const dual = this.gateLanes === 2,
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
                vx: b.vx + 68 + (this.finite ? this.w.rng() * 90 : 0),
                trail: [],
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
        if (this.gateLanes > 0) b.vx += sin(this.a * 4 + level) * 1.7;
      }
      if (b.y > (this.finite && this.collecting ? 270 : 302)) {
        if (!this.finite || !this.collecting) this.w.winner ??= b.id;
        this.cue(b, 19, true);
        if (this.finite) {
          b.level = this.w.score;
          b.trail = [];
        } else if (this.kind === "multiplier") {
          b.hidden = true;
        } else this.drop(b);
      }
    }
    if (this.finite) {
      const winner = this.w.winner,
        target =
          this.kind === "multiplier"
            ? min(2 ** this.c.rows, this.c.count)
            : this.c.count;
      if (this.collecting) {
        this.label =
          this.kind === "multiplier"
            ? this.active + " / " + target + " MARBLES"
            : this.w.score + " / " + target + " COLLECTED";
        if (this.w.score === target)
          this.w.finish(
            this.kind === "hourglass"
              ? "ALL " + target + " COLLECTED"
              : "1 → " + target + " MARBLES",
          );
      } else {
        const lead =
          winner === undefined
            ? ""
            : this.gateLanes === 2
              ? winner % 2
                ? "RIGHT"
                : "LEFT"
              : "#" + (winner + 1);
        this.label = lead
          ? lead + "   " + this.w.score + " FINISHED"
          : "FIRST TO THE STRIPE";
        if ((this.w.closing || this.w.score === target) && !this.w.result)
          this.w.finish(lead ? lead + " WINS" : "NO FINISHERS", !!lead);
      }
      return;
    }
    if (this.kind === "multiplier" && this.balls.every((b) => b.hidden)) {
      this.active = 1;
      this.drop(this.balls[0]);
      this.balls[0].hidden = false;
    }
    this.label =
      this.gateLanes === 2 && this.w.winner !== undefined
        ? "FIRST  " + (this.w.winner % 2 ? "RIGHT" : "LEFT")
        : "COLLECTED  " + this.w.score;
  }
  paint(g: Pen, p: string[]) {
    for (const x of this.gateLanes === 2 ? [-300, 0, 300] : [-300, 300])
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

export const melon = ["#ff365a", "#91e549", "#fffdd2", "#71468f"];
type Brick = {
  lastHit?: number;
  x: number;
  y: number;
  hp: number;
  tone: number;
};
const rocketColors: Record<number, string> = {
  351: "#ff2646",
  50: "#fff9df",
  189: "#23d4f3",
  44: "#ffc528",
};
export class Demolition extends System {
  teams = [0, 0];
  get ice() {
    return this.kind === "diamond" && this.c.wall_mode === "Convert";
  }
  get freeOrbs() {
    return this.kind === "brick_orbit" && this.c.wall_mode === "Convert";
  }
  get claimWall() {
    return this.kind === "tile_rivals" && this.c.claim_shape !== "Ring";
  }
  get barbell() {
    return this.kind === "tile_rivals" && this.c.claim_shape === "Barbell";
  }
  get potion() {
    return this.kind === "brick" && this.c.brick_shape === "Potion";
  }
  get clover() {
    return this.kind === "brick" && this.c.brick_shape === "Clover";
  }
  get badge() {
    return (
      this.kind === "brick" &&
      ["Eye", "Shield", "Skull"].includes(this.c.brick_shape)
    );
  }
  get shield() {
    return this.badge && this.c.brick_shape === "Shield";
  }
  get crescent() {
    return this.kind === "brick" && this.c.brick_shape === "Crescent";
  }
  get fork() {
    return this.kind === "tile_rivals" && this.c.claim_shape === "Fork";
  }
  get hourglass() {
    return this.kind === "brick" && this.c.brick_shape === "Hourglass";
  }
  get hexagon() {
    return this.kind === "brick" && this.c.brick_shape === "Hexagon";
  }
  get castle() {
    return this.kind === "brick" && this.c.brick_shape === "Castle";
  }
  get doubleWall() {
    return this.castle || this.shield || this.pyramid;
  }
  get pyramid() {
    return this.kind === "brick" && this.c.brick_shape === "Pyramid";
  }
  get butterfly() {
    return this.kind === "brick" && this.c.brick_shape === "Butterfly";
  }
  get rocket() {
    return this.kind === "brick" && this.c.brick_shape === "Rocket";
  }
  get heartGrid() {
    return this.kind === "heart" && this.c.wall_mode === "Convert";
  }
  get wallGrid() {
    return (
      this.heartGrid ||
      this.potion ||
      this.rocket ||
      this.butterfly ||
      this.doubleWall ||
      this.clover ||
      this.hourglass ||
      this.crescent ||
      this.badge ||
      this.fork ||
      this.claimWall ||
      (this.kind === "brick" && this.c.wall_mode === "Convert")
    );
  }
  get gridRows() {
    if (this.badge) return this.shield ? 15 : 13;
    if (this.castle) return this.c.tiles - 1;
    if (this.barbell) return 7;
    if (this.claimWall && this.c.claim_shape === "Checker") return this.c.tiles;
    if (this.hexagon) return this.c.tiles - 2;
    if (
      this.butterfly ||
      this.doubleWall ||
      this.hourglass ||
      this.crescent ||
      this.badge ||
      this.fork
    )
      return this.c.tiles;
    if (this.rocket) return this.c.tiles + 3;
    return (
      this.c.tiles +
      (this.claimWall ? -2 : this.heartGrid ? -1 : this.potion ? 2 : 1)
    );
  }
  get tileWidth() {
    if (this.barbell) return 269 / this.c.tiles;
    if (this.clover) return 199 / this.c.tiles;
    if (this.rocket) return 232 / this.c.tiles;
    return (
      (this.claimWall || this.heartGrid || this.potion ? 238 : 271) /
      this.c.tiles
    );
  }
  get tileHeight() {
    if (this.barbell) return 237 / this.c.tiles;
    if (this.clover) return 174 / this.c.tiles;
    return (
      (this.butterfly ||
      this.doubleWall ||
      this.hourglass ||
      this.crescent ||
      this.badge ||
      this.fork ||
      this.hexagon
        ? 211
        : this.rocket
          ? 193
          : 145) / this.gridRows
    );
  }
  get falling() {
    return (
      this.ice ||
      this.freeOrbs ||
      this.wallGrid ||
      [
        "melon_break",
        "orb_spiral",
        "solar_shield",
        "ice_skull",
        "infinity_break",
        "bolt_break",
        "star_break",
        "tile_rivals",
      ].includes(this.kind)
    );
  }
  get radial() {
    return ["brick_orbit", "orb_spiral", "solar_shield"].includes(this.kind);
  }
  get solar() {
    return this.kind === "solar_shield";
  }
  blocks: Brick[] = [];
  shape: Brick[] = [];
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
    if (this.clover) {
      this.blocks = cloverBlocks(n);
      this.label = this.blocks.length + " LEFT";
    } else if (this.hexagon) {
      const widths = [5, 7, 9, 11, 13, 13, 15, 13, 13, 11, 9, 7, 5],
        rows = this.gridRows;
      for (let j = 0; j < rows; j++) {
        const u = (j + 0.5) / rows,
          row = floor(u * widths.length);
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) / n - 0.5;
          if (abs(x) * 15 >= widths[row] / 2) continue;
          this.blocks.push({
            x: 570 * x,
            y: 450 * u - 239,
            hp: 1,
            tone: 48 + 185 * u + 14 * sin((PI * (row + abs(x) * 15)) / 2),
          });
        }
      }
      this.label = this.blocks.length + " LEFT";
    } else if (this.badge) {
      const eye = this.c.brick_shape === "Eye",
        cols = eye ? 17 : 15;
      for (let j = 0; j < this.gridRows; j++)
        for (let i = 0; i < n; i++) {
          const d = Math.abs(floor(((i + 0.5) * cols) / n) - floor(cols / 2)),
            r = Math.abs(j - 6);
          const visible = eye
            ? d <= [8, 7, 5, 4, 2, 1, 0][r] &&
              !(
                (r === 3 && d === 0) ||
                (r === 2 && d <= 2) ||
                (r < 2 && d === 2)
              )
            : this.shield
              ? j === 0
                ? d % 2 === 0
                : d <= min(7, 15 - j)
              : d <= min(7, 11 - r) &&
                !(
                  (j >= 4 && j <= 6 && d >= 2 && d <= 4) ||
                  (j >= 8 && j <= 9 && d <= 3)
                );
          if (visible)
            this.blocks.push({
              x: 570 * ((i + 0.5) / n - 0.5),
              y: 450 * ((j + 0.5) / this.gridRows - 0.5),
              tone:
                (eye ? 204 : 176) + ((eye ? 185 : -131) * j) / this.gridRows,
              hp: this.shield ? 2 : 1,
            });
        }
      this.label = this.blocks.length + " LEFT";
    } else if (this.crescent || this.fork) {
      // Inclusive runs for the 17-by-17 moon and its detached star.
      const moon = [
        [5, 6],
        [4, 5],
        [2, 5],
        [2, 4, 12, 12],
        [1, 4, 11, 13],
        [0, 4, 10, 14],
        [0, 4, 11, 13],
        [0, 4, 12, 12],
        [0, 5],
        [0, 5],
        [0, 6, 16, 16],
        [0, 8, 14, 16],
        [1, 14],
        [2, 14],
        [2, 14],
        [4, 12],
        [5, 11],
      ];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const y = floor(((j + 0.5) * 17) / n),
            x = floor(((i + 0.5) * 17) / n),
            row = moon[y];
          const visible = this.fork
            ? x === 0 || (y >= 3 && y <= 13 && (y < 7 || y > 9 || x < 13))
            : (x >= row[0] && x <= row[1]) || (x >= row[2] && x <= row[3]);
          if (visible)
            this.blocks.push({
              x: 570 * ((i + 0.5) / n - 0.5),
              y: 450 * ((j + 0.5) / n - 0.5),
              tone: 200 + (208 * j) / (n - 1),
              hp: 1,
            });
        }
      this.label = this.blocks.length + " LEFT";
    } else if (this.hourglass) {
      // Each row narrows by one cell on both sides up to the waist.
      for (let row = 0; row < n; row++) {
        const width = n - 2 * min(row, n - 1 - row);
        for (let col = 0; col < width; col++)
          this.blocks.push({
            x: 570 * ((col + 0.5 - width / 2) / n),
            y: 450 * ((row + 0.5) / n - 0.5),
            hp: 1,
            tone: 65 + (230 * row) / (n - 1),
          });
      }
      this.label = this.blocks.length + " LEFT";
    } else if (this.castle) {
      const rows = n - 1;
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < n; col++) {
          const x = (col + 0.5) / n - 0.5,
            d = abs(x);
          if (row === 0 && d > 0.15) continue;
          if (row < Math.round(rows * 0.31) && d > 0.15 && d < 0.265) continue;
          if (row >= Math.round(rows * 0.69) && d < 0.09) continue;
          this.blocks.push({
            x: x * 570,
            y: 450 * ((row + 0.5) / rows - 0.5),
            hp: 2,
            tone: 190 + (95 * row) / (rows - 1),
          });
        }
      this.label = this.blocks.length + " LEFT";
    } else if (this.pyramid) {
      // Repeating each odd width twice produces 145 blocks for 17 rows.
      for (let row = 0; row < n; row++) {
        const half = floor(row / 2);
        for (let col = -half; col <= half; col++)
          this.blocks.push({
            x: (570 * col) / n,
            y: 450 * ((row + 0.5) / n - 0.5),
            hp: 2,
            tone: 190 + (86 * row) / (n - 1),
          });
      }
      this.label = this.blocks.length + " LEFT";
    } else if (this.butterfly) {
      const widths = [
        1, 11, 13, 15, 17, 17, 17, 15, 13, 11, 11, 13, 13, 13, 11, 9, 1,
      ];
      for (let j = 0; j < n; j++) {
        const v = (j + 0.5) / n,
          row = floor(v * 17);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n - 0.5,
            col = Math.round(abs(u) * 17);
          if (col >= (widths[row] + 1) / 2) continue;
          if (
            (row === 1 && col > 0 && col <= 2) ||
            ([2, 8, 9, 15].includes(row) && col === 1)
          )
            continue;
          this.blocks.push({
            x: 570 * u,
            y: 450 * v - 239,
            hp: 1,
            tone: col === 0 ? 48 : 220 - 190 * v + col * 4,
          });
        }
      }
    } else if (this.rocket) {
      // Scale the 15 × 18 silhouette with the tile control.
      const widths = [1, 3, 5, 7, 7, 7, 7, 7, 7, 7, 7, 15, 15, 15, 15, 5, 3, 1];
      for (let j = 0; j < this.gridRows; j++) {
        const v = (j + 0.5) / this.gridRows;
        const row = floor(v * widths.length);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n - 0.5;
          const col = abs(u * 15);
          if (col >= widths[row] / 2) continue;
          const tone =
            row >= 15
              ? 44
              : row < 4 || col > 3.5
                ? 351
                : col + abs(row - 7) < 2.5
                  ? 189
                  : 50;
          this.blocks.push({ x: 500 * u, y: 444 * v - 234, hp: 1, tone });
        }
      }
    } else if (this.barbell) {
      // Five continuous courses with matching raised weights top and bottom.
      const inset = Math.round((2 * n) / 17),
        span = Math.round((3 * n) / 17);
      for (let row = -3; row <= 3; row++) {
        for (let col = 0; col < n; col++) {
          const edge = min(col, n - 1 - col);
          if (abs(row) === 3 && (edge < inset || edge >= inset + span))
            continue;
          this.blocks.push({
            x: 570 * ((col + 0.5) / n - 0.5),
            y: (510 * row) / n,
            hp: 1,
            tone: 0,
          });
        }
      }
    } else if (this.claimWall || this.heartGrid || this.potion) {
      const potion = [
        7, 5, 5, 5, 5, 11, 13, 13, 15, 15, 15, 13, 13, 11, 11, 7, 3,
      ];
      const heart = [11, 13, 15, 15, 15, 15, 15, 13, 13, 11, 9, 7, 5, 1];
      const rows = this.gridRows;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n - 0.5,
            v = (j + 0.5) / rows;
          if (
            this.claimWall &&
            this.c.claim_shape === "Mosaic" &&
            (i + j) % 3 === 0
          )
            continue;
          if (
            this.claimWall &&
            this.c.claim_shape === "Checker" &&
            (floor(i / 3) + floor(j / 3)) % 2 !== 0
          )
            continue;
          const col = 15 * abs(u),
            widths = this.potion ? potion : heart;
          const row = floor(v * widths.length);
          if (
            !this.claimWall &&
            (col >= widths[row] / 2 ||
              (this.heartGrid && row === 0 && col < 1.5))
          )
            continue;
          this.blocks.push({
            x: 510 * u,
            y: 330 * v - (this.claimWall ? 165 : 226),
            hp: 1,
            tone: this.potion
              ? row >= 9
                ? 274
                : row < 5 || col >= widths[row] / 2 - 1
                  ? 186
                  : 229
              : 345 - (230 * row) / 13,
          });
        }
    } else if (this.wallGrid) {
      for (let j = 0; j < n + 1; j++)
        for (let i = 0; i < n; i++) {
          this.blocks.push({
            x: 580 * ((i + 0.5) / n - 0.5),
            y: -285 + (330 * (j + 0.5)) / (n + 1),
            hp: 1,
            tone: 345 - (300 * j) / n,
          });
        }
    } else if (k === "orb_spiral") {
      const turns = this.c.rings,
        offset = this.variant * T;
      for (let a = 0; a < turns * T;) {
        const radius = 52 + (224 * a) / (turns * T);
        this.blocks.push({
          x: radius * cos(a + offset),
          y: radius * sin(a + offset),
          hp: 1,
          tone: (a * 360) / (turns * T),
        });
        a += 25 / radius;
      }
    } else if (this.solar) {
      const layers = this.c.rings;
      for (let j = 0; j < layers; j++) {
        const radius = 65 + (169 * j) / (layers - 1),
          count = floor((T * radius) / 28);
        for (let i = 0; i < count; i++) {
          const a = (T * (i + j * 0.31)) / count;
          this.blocks.push({
            x: radius * cos(a),
            y: radius * sin(a),
            hp: 1,
            tone: 46 + (316 * j) / (layers - 1),
          });
        }
      }
    } else if (this.freeOrbs) {
      // Dense concentric layers with a fixed tangential pitch at each radius.
      for (let j = 0; j < this.c.rings; j++) {
        const r = 110 + (144 * j) / (this.c.rings - 1);
        const number = Math.round((r * T) / 31.7);
        for (let i = 0; i < number; i++) {
          const a = T * (i / number + this.variant * 0.1 + j * 0.043);
          this.blocks.push({
            x: r * cos(a),
            y: r * sin(a),
            hp: 1,
            tone: (360 * i) / number + j * 42,
          });
        }
      }
    } else if (k === "brick_orbit") {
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
          if (
            k === "bolt_break" &&
            (y < 0
              ? x < -0.62 - 0.6 * y || x > 0.1 - 0.58 * y
              : x < 0.05 - 0.68 * y || x > 0.7 - 1.22 * y)
          )
            continue;
          if (k === "melon_break") {
            const d = hypot(x, y);
            if (y < 0 || d > 1) continue;
            const seed = d > 0.18 && d < 0.67 && this.w.rng() < 0.17;
            this.blocks.push({
              x: 263 * x,
              y: 200 * y - 78,
              hp: 1,
              tone: d > 0.84 ? 1 : d > 0.72 ? 2 : seed ? 3 : 0,
            });
            continue;
          }
          if (k === "infinity_break") {
            // The 17-column preset has two 3×5 eyes and 137 breakable tiles.
            const col = abs(x) * 8.5,
              row = abs(y) * 8.5;
            if (
              row > 5.2 ||
              (row > 4.2 && (col < 1.9 || col > 6.2)) ||
              (row > 3.2 && (col < 0.8 || col > 7.2)) ||
              (row < 2.5 && abs(col - 4) < 1.5)
            )
              continue;
            this.blocks.push({
              x: 263 * x,
              y: 200 * y,
              hp: 1,
              tone: 179 + x * 64 + y * 42,
            });
            continue;
          }
          if (k === "star_break") {
            const t = ((Math.atan2(x, -y) + T * 2.1) % (T / 5)) - T / 10;
            const d = hypot(x, y);
            if (d * (cos(t) + 1.98 * abs(sin(t))) > 0.99) continue;
          }
          if (k === "tile_rivals" && (hypot(x, y) > 0.99 || hypot(x, y) < 0.4))
            continue;
          if (k === "heart" && (x * x + y * y - 0.64) ** 3 + x * x * y ** 3 > 0)
            continue;
          if (k === "ice_skull") {
            const u = abs(x);
            if (
              y < 0.42
                ? hypot(u, y + 0.13) > 0.88
                : u > 0.6 || (y > 0.65 && i % 2)
            )
              continue;
            if (hypot(u - 0.37, y + 0.04) < 0.235 || hypot(u, y - 0.32) < 0.115)
              continue;
          }
          if (k === "diamond" && abs(x) + abs(y) > 0.99) continue;
          if (k === "brick" && j >= n * 0.64) continue;
          this.blocks.push({
            x: 263 * x,
            y: 200 * y - 78,
            hp: k === "diamond" || k === "ice_skull" ? 2 : 1,
            tone: this.ice
              ? [187, 222, 277][j % 3]
              : k === "ice_skull"
                ? 174 + (j * 54) / n
                : k === "bolt_break"
                  ? 58 - (52 * j) / n
                  : k === "star_break"
                    ? 185 + (151 * j) / n
                    : 300 - (j * 215) / n,
          });
        }
    this.teams = [0, 0];
    this.active = k === "tile_rivals" ? min(2, this.c.count) : 1;
    this.shape = this.blocks.slice();
    this.initial = this.blocks.length;
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      b.trail = [];
      b.x = 0;
      b.y = this.solar ? 273 : this.radial ? 0 : 236;
      b.vx = 145 + this.w.rng() * 120;
      b.vy = -330;
      if (
        this.doubleWall ||
        this.hourglass ||
        this.crescent ||
        this.badge ||
        this.fork
      )
        b.y = 255;
      if (this.castle || this.shield) b.vx = (this.w.rng() - 0.5) * 120;
      if (k === "tile_rivals") {
        b.tint = b.id % 2;
        b.x = b.id % 2 ? 275 : -275;
        b.vx *= b.id % 2 ? -1 : 1;
        if (this.claimWall) {
          b.x = b.id % 2 ? 145 : -145;
          if (!b.id) {
            b.y = -236;
            b.vy = 330;
          }
        }
      }
    }
  }
  step() {
    const radial = this.radial,
      r = radial ? (this.freeOrbs ? 14 : 10) : 186 / this.c.tiles,
      // Every brick shares the same bounds throughout this physics tick.
      wallGrid = this.wallGrid,
      falling = this.falling,
      progress = this.progress,
      reachX = (wallGrid ? this.tileWidth : r) + this.c.radius,
      reachY = (wallGrid ? this.tileHeight : r) + this.c.radius;
    for (const b of this.balls) {
      if (b.hidden) continue;
      if (this.w.result) {
        if (falling) {
          b.vy += dt * 1050;
          b.x += dt * b.vx;
          b.y += dt * b.vy;
          if (Math.abs(b.x) > 320) {
            b.x = Math.sign(b.x) * 320;
            b.vx *= -0.8;
          }
          if (b.y > 415) {
            b.y = 415;
            b.vy = -Math.abs(b.vy) * 0.3;
            b.vx *= 0.93;
          }
          if (b.y < -420) {
            b.y = -420;
            b.vy = Math.abs(b.vy);
          }
          continue;
        }
        const target = this.shape[floor((b.id * this.initial) / this.active)];
        const pulse = 1 + 0.05 * sin((this.t - this.w.result.at) * 5);
        b.x += (target.x * pulse - b.x) * 0.034;
        b.y += (target.y * pulse - b.y) * 0.034;
        continue;
      }
      if (
        this.finite &&
        progress >
          (this.castle || this.shield
            ? 0.38
            : this.ice || this.freeOrbs
              ? 0.51
              : this.kind === "ice_skull"
                ? 0.48
                : wallGrid
                  ? 0.52
                  : falling
                    ? 0.63
                    : 0.52) &&
        this.blocks.length
      ) {
        // Distribute the homing volley over the remaining targets.
        const tile = this.solar
          ? { x: 0, y: 0 }
          : this.blocks[b.id % this.blocks.length];
        const dx = tile.x - b.x,
          dy = tile.y - b.y,
          d = hypot(dx, dy) || 1;
        const steering = min(
          0.32,
          (progress -
            (this.castle || this.shield
              ? 0.38
              : this.kind === "ice_skull" || this.ice
                ? 0.4
                : 0.52)) *
            0.8,
        );
        b.vx += ((385 * dx) / d - b.vx) * steering;
        b.vy += ((385 * dy) / d - b.vy) * steering;
      }
      const pace = this.solar
        ? ((0.058 + max(0, progress - 0.48) * 3.1) * 10) / this.c.duration
        : falling && this.finite
          ? (((this.castle || this.shield ? 0.38 : 0.22) +
              max(0, progress - 0.47) * 2.4) *
              10) /
            this.c.duration
          : this.finite && this.kind !== "diamond"
            ? (this.kind === "heart" ? 0.36 : 0.56) +
              min(0.8, max(0, progress - 0.45) * 2)
            : 1;
      const speed = this.ice
        ? 1.32 + 0.69 * this.c.speed
        : wallGrid
          ? 1.12 + 0.66 * this.c.speed
          : this.kind === "ice_skull"
            ? 1.25 + 0.55 * this.c.speed
            : this.c.speed;
      b.x += dt * speed * b.vx * pace;
      b.y += dt * speed * b.vy * pace;
      if (radial ? this.contain(b) : this.box(b)) this.cue(b);
      if (this.solar && hypot(b.x, b.y) <= 28 + this.c.radius) {
        if (!this.finite) {
          this.reset();
          return;
        }
        this.w.finish("SOLAR FLARE", true, b);
        this.w.emit("burst", b);
        for (const tile of this.blocks) {
          if (this.active === this.c.count) break;
          const o = this.balls[this.active++];
          Object.assign(o, {
            x: tile.x,
            y: tile.y,
            hidden: false,
            vx: tile.x * 2,
            vy: tile.y * 2,
          });
        }
        this.blocks = [];
        break;
      }
      for (let i = this.blocks.length - 1; i >= 0; i--) {
        const tile = this.blocks[i],
          x = b.x - tile.x,
          y = b.y - tile.y;
        if (abs(x) > reachX || abs(y) > reachY) continue;
        const d = hypot(x, y) || 1;
        if (radial && falling && d > r + this.c.radius) continue;
        this.bounce(b, x / d, y / d, 0, 1);
        if (this.finite && this.t - (tile.lastHit ?? -1) < 0.06) continue;
        if (this.kind === "ice_skull" && this.t < (b.ready ?? 0)) break;
        tile.lastHit = this.t;
        if (falling && this.t < (b.ready ?? 0)) break;
        if (--tile.hp === 0) {
          this.blocks.splice(i, 1);
          if (this.kind === "tile_rivals") this.teams[b.tint ?? 0]++;
          this.cue(b, i % 14, true);
          if (falling && this.finite)
            b.ready =
              this.t +
              this.c.duration *
                (this.freeOrbs
                  ? 0.031
                  : this.ice
                    ? 0.012
                    : wallGrid
                      ? 0.013
                      : 0.024);
          if (this.active < this.c.count) {
            const child = this.balls[this.active++];
            child.hidden = false;
            if (this.kind === "tile_rivals") child.tint = b.tint;
            if (
              this.freeOrbs ||
              this.ice ||
              (wallGrid && !this.claimWall) ||
              this.kind === "infinity_break"
            )
              child.tint = tile.tone;
            if (this.kind === "melon_break") child.tint = tile.tone;
            if (falling && this.finite) child.ready = b.ready;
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
    this.label = this.rocket
      ? this.blocks.length + " BRICKS LEFT"
      : this.blocks.length + " / " + this.initial + " LEFT";
    if (
      this.doubleWall ||
      this.clover ||
      this.hourglass ||
      this.crescent ||
      this.badge ||
      this.fork ||
      this.hexagon
    )
      this.label = this.blocks.length + " LEFT";
    const [left, right] = this.teams;
    if (this.kind === "tile_rivals")
      this.label =
        left + " VS " + right + "   •   " + this.blocks.length + " LEFT";
    if (this.solar) {
      this.label = "TOUCH THE SUN  •  " + this.blocks.length + " SHIELDS";
      return;
    }
    if (!this.blocks.length) {
      if (!this.finite) this.reset();
      else if (!this.w.result) {
        if (this.kind === "tile_rivals") {
          if (left !== right) this.w.winner = left > right ? 0 : 1;
          this.w.finish(
            (left === right
              ? "DRAW"
              : left > right
                ? "TEAM A WINS"
                : "TEAM B WINS") +
              "  " +
              left +
              " • " +
              right,
          );
        } else if (
          this.butterfly ||
          this.doubleWall ||
          this.clover ||
          this.hourglass ||
          this.crescent ||
          this.badge ||
          this.fork ||
          this.hexagon
        )
          this.w.finish("ALL CLEAR");
        else if (this.rocket) this.w.finish("LIFTOFF");
        else
          this.w.finish(
            this.ice
              ? "ICE CLEARED"
              : this.freeOrbs
                ? "ALL FREE"
                : this.potion
                  ? "POTION SPILLED"
                  : this.kind === "melon_break"
                    ? "MELON JUICE"
                    : this.kind === "ice_skull"
                      ? "FROST BROKEN"
                      : this.kind === "orb_spiral"
                        ? "SPIRAL CLEARED"
                        : this.kind === "star_break"
                          ? "SUPERNOVA"
                          : this.kind === "bolt_break"
                            ? "FULL CHARGE"
                            : this.initial + " BLOCKS CLEARED",
          );
      }
    }
  }
  paint(g: Pen) {
    if (this.falling && this.w.result) return;
    const radial = this.radial;
    if (radial) ring(g, 0, 0, 306, "#bac7ef99");
    else {
      g.strokeStyle = "#bac7ef88";
      g.lineWidth = 3;
      g.strokeRect(-300, -300, 600, 600);
    }
    if (this.w.result) {
      for (const [i, b] of this.shape.entries()) {
        const age = this.t - this.w.result.at;
        if (age > (i / this.initial) * 1.2)
          disk(g, b.x, b.y, 4 + 2 * sin(i * 0.1 + age * 4), hue(b.tone));
      }
    }
    if (this.solar) {
      const r = 31 + sin(this.t * 6) * 3;
      ring(g, 0, 0, r, "#fb943377", 9);
      disk(g, 0, 0, 28, "#ffb330");
      disk(g, -7, -7, 14, "#ffef9d");
    }
    for (const b of this.blocks) {
      const col = this.rocket
          ? rocketColors[b.tone]
          : this.kind === "melon_break"
            ? melon[b.tone]
            : this.kind === "tile_rivals"
              ? ["Mosaic", "Checker", "Barbell"].includes(this.c.claim_shape)
                ? "hsl(196 35% " + (73 - b.y * 0.13) + "%)"
                : "#bbc5dc"
              : hue(b.tone),
        x = this.wallGrid ? this.tileWidth : 250 / this.c.tiles,
        y = this.wallGrid ? this.tileHeight : 185 / this.c.tiles;
      if (radial) {
        disk(g, b.x, b.y, this.freeOrbs ? 14 : 10, col);
        if (this.falling) disk(g, b.x - 3, b.y - 3, 3, "#ffffffb0");
      } else {
        g.fillStyle = col;
        g.fillRect(b.x - x, b.y - y, 2 * x, 2 * y);
        if (this.kind === "melon_break" || this.wallGrid)
          line(
            g,
            b.x - x + 1,
            b.y - y + 2,
            b.x + x - 1,
            b.y - y + 2,
            "#ffffff80",
            3,
          );
        if (this.kind === "ice_skull") {
          line(g, b.x - x, b.y - y, b.x + x, b.y - y, "#e6faff", 2);
          if (b.hp === 1) {
            line(g, b.x - x, b.y - y, b.x + 3, b.y, "#112946", 3);
            line(g, b.x + 3, b.y, b.x - 4, b.y + y, "#112946", 3);
            line(g, b.x + 3, b.y, b.x + x, b.y - 4, "#112946", 2);
          }
        }
        if ((this.ice || this.doubleWall) && b.hp === 2)
          disk(g, b.x, b.y, 3, "#fafaff");
        if ((this.kind === "diamond" || this.doubleWall) && b.hp === 1)
          line(g, b.x - x, b.y + y, b.x + x, b.y - y, "#19172d");
      }
    }
  }
}
export class Swarm extends System {
  heart: { x: number; y: number }[] = [];
  get survival() {
    return this.kind === "infection" && this.c.formation === "Survival";
  }
  get valentine() {
    return this.kind === "infection" && this.c.formation === "Heart";
  }
  // A uniform grid restricts high population contact checks to adjacent cells.
  // Small classic scenes retain their original traversal and contact order.
  neighbors() {
    const grid = new Map<number, number[]>(),
      nearby: number[][] = [];
    const size = 2.4 * this.c.radius;
    for (const b of this.balls) {
      const key = floor(b.y / size) * 1024 + floor(b.x / size);
      const cell = grid.get(key) ?? [];
      cell.push(b.id);
      grid.set(key, cell);
    }
    for (const b of this.balls) {
      const key = floor(b.y / size) * 1024 + floor(b.x / size);
      const ids: number[] = [];
      for (const row of [-1024, 0, 1024])
        for (const j of [-1, 0, 1]) {
          const cell = grid.get(key + row + j);
          if (cell) for (const id of cell) if (id > b.id) ids.push(id);
        }
      nearby.push(ids.sort((a, b) => a - b));
    }
    return nearby;
  }
  constructor(w: World) {
    super(w);
    this.balls.forEach((b) => {
      this.launch(b);
      this.assign(b);
    });
    if (this.valentine || this.survival) {
      const sites = [];
      for (let j = -15; j <= 15; j++)
        for (let i = -15; i <= 15; i++) {
          const x = i / 10,
            y = j / 10;
          if ((x * x + y * y - 1) ** 3 + x * x * y ** 3 <= 0)
            sites.push({ x: x * 215, y: y * 215 });
        }
      const points = [];
      for (let i = -8; i <= 8; i++)
        for (let j = -8; j <= 8; j++) points.push({ x: i * 41, y: j * 41 });
      points.sort((a, b) => hypot(a.x, a.y) - hypot(b.x, b.y));
      for (const b of this.balls) {
        b.x = points[b.id].x;
        b.y = points[b.id].y;
        this.heart.push(sites[floor((b.id * sites.length) / this.c.count)]);
      }
    }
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
    if (this.w.result && (k === "infection" || k === "rps")) {
      if (this.survival) {
        // Freeze the outcome but keep the swarm moving.
        for (const b of this.balls) {
          this.move(b);
          this.contain(b, 300);
        }
        return;
      }
      if (this.valentine && this.w.score === c.count - 1) {
        for (const b of this.balls) {
          const p = this.heart[b.id];
          const scale = 1 + 0.045 * sin(this.t * 9);
          b.x += (p.x * scale - b.x) * 0.032;
          b.y += (p.y * scale - b.y) * 0.032;
        }
        return;
      }
      // Separate the surviving factions into concentric victory formations.
      const age = this.t - this.w.result.at;
      const groups = [0, 1, 2, 3].map((i) =>
        this.balls.filter((b) => b.tint === i),
      );
      for (const group of groups)
        group.forEach((b, i) => {
          const angle = (T * i) / group.length + age * 0.65;
          const r =
            group.length === c.count
              ? 210 + 48 * sin(6 * angle - age * 4)
              : 88 + 58 * (b.tint ?? 0);
          b.x += (r * cos(angle) - b.x) * 0.026;
          b.y += (r * sin(angle) - b.y) * 0.026;
        });
      return;
    }
    for (const b of this.balls) {
      if (b.hidden) continue;
      if (this.finite && !merge && this.progress > 0.5) {
        const r = k === "absorb" ? this.balls[0] : { x: 0, y: 0 };
        const force = (this.progress - 0.5) * dt * 13;
        b.vx += (r.x - b.x) * force;
        b.vy += (r.y - b.y) * force;
      }
      if (merge) this.move(b, c.gravity);
      else {
        b.x += b.vx * c.speed * dt;
        b.y += b.vy * c.speed * dt;
      }
      if (this.contain(b, 300, 0) && merge) this.cue(b);
    }
    const near =
      k === "infection" && c.count > 100 ? this.neighbors() : undefined;
    for (const b of this.balls)
      for (
        let offset = 0;
        offset < (near ? near[b.id].length : this.balls.length - b.id - 1);
        offset++
      ) {
        const j = near ? near[b.id][offset] : b.id + 1 + offset;
        if (b.hidden || this.balls[j].hidden) continue;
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
        if (this.w.result) continue;
        if (merge || absorb) {
          if (merge ? b.level !== o.level : b.id !== 0) continue;
          const rank = (b.level ?? 1) + 1;
          b.level = rank;
          b.size = merge ? c.radius * sqrtRank(rank) : min(90, 32 + rank * 3);
          b.tint = rank % 4;
          if (merge) b.mark = String(2 ** rank);
          this.cue(b, rank * 2, true);
          if (rank >= (merge ? 7 : 20) && !this.finite) this.assign(b);
          if (this.finite && absorb) {
            o.hidden = true;
            continue;
          }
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
          b.ready = o.ready =
            this.t +
            c.cooldown * (this.finite ? (k === "infection" ? 1.75 : 1.35) : 1);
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
    if (merge || absorb) {
      this.label = this.w.score + (merge ? " FUSIONS" : " ABSORBED");
      if (this.finite) {
        const biggest = this.balls.reduce((a, b) =>
          (a.level ?? 0) >= (b.level ?? 0) ? a : b,
        );
        const size = 2 ** (biggest.level ?? 1);
        this.label = merge
          ? "BEST " + size + "  •  " + this.label
          : this.w.score + " / " + (c.count - 1) + " ABSORBED";
        if (this.w.closing || (absorb && this.w.score === c.count - 1)) {
          this.w.winner = biggest.id;
          this.w.finish(
            merge
              ? "HIGHEST TILE  " + size
              : this.w.score === c.count - 1
                ? "LAST ONE STANDING"
                : c.count - 1 - this.w.score + " SURVIVED",
            !merge || this.w.score > 0,
            biggest,
          );
        }
      }
    } else {
      const groups = [0, 1, 2, 3].map(
        (i) => this.balls.filter((b) => b.tint === i).length,
      );
      this.label =
        k === "rps"
          ? groups.slice(0, 3).join("    /    ")
          : groups[3] + " RED    " + groups[1] + " BLUE";
      if (this.finite) {
        const high = max(...groups),
          leaders = groups.filter((x) => x === high).length;
        if (k === "rps") {
          for (const b of this.balls) b.mark = ["R", "S", "P"][b.tint ?? 0];
          this.label =
            "ROCK " +
            groups[0] +
            "   SCISSORS " +
            groups[1] +
            "   PAPER " +
            groups[2];
        }
        if (this.survival) {
          const remaining = max(
            0,
            c.duration - min(1.25, c.duration * 0.13) - this.t,
          );
          this.label =
            remaining.toFixed(2) + "s  •  " + groups[1] + " BLUE LEFT";
          if (this.w.closing || !groups[1]) {
            this.w.winner = groups[1] ? 1 : 3;
            this.w.finish(
              groups[1] ? groups[1] + " BLUE SURVIVED" : "TOTAL INFECTION",
            );
          }
          return;
        }
        if (this.w.closing || high === c.count)
          this.w.finish(
            k === "infection"
              ? groups[1]
                ? groups[1] + " BLUE SURVIVED"
                : this.valentine
                  ? "ALL RED"
                  : "TOTAL INFECTION"
              : leaders > 1
                ? "DRAW  •  " + high
                : ["ROCK", "SCISSORS", "PAPER"][groups.indexOf(high)] +
                  (groups.indexOf(high) === 1 ? " WIN  •  " : " WINS  •  ") +
                  high,
          );
        return;
      }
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
    if (this.valentine || this.survival) {
      ring(
        g,
        0,
        0,
        303,
        "#ff4866",
        6,
        -T / 4,
        (T * this.w.score) / this.c.count - T / 4,
      );
      if (!this.w.result)
        for (const b of this.balls)
          if (b.tint === 3 && (b.ready ?? 0) > this.t)
            ring(
              g,
              b.x,
              b.y,
              this.c.radius + 3,
              "#ffce49",
              2,
              0,
              T * (1 - (b.ready! - this.t) / (this.c.cooldown * 1.75)),
            );
    }
    if (this.kind === "fusion") {
      line(g, -80, -300, -80, -250, p[1]);
      line(g, 80, -300, 80, -250, p[1]);
    }
  }
}
function sqrtRank(level: number) {
  return Math.min(4, Math.sqrt(2 ** (level - 1)));
}
