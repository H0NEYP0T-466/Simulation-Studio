import type { World } from "../core";
import {
  System,
  dt,
  type Marble,
  type Pen,
  disk,
  line,
  ring,
  min,
  max,
  floor,
  sin,
  PI,
} from "./system";

type Pivot = { body: Marble; dx: number; dy: number; lock: boolean };

export class PivotChain extends System {
  hideBodies = true;
  pivots: Pivot[] = [];
  down = 0;
  locked = false;
  readonly vertical: boolean;
  private socket?: {
    index: number;
    axis: "x" | "y";
    goal: number;
    offset: number;
  };

  constructor(w: World) {
    super(w);
    const gate = this.c.chain_mode === "Vertical gate";
    this.vertical = gate || this.c.chain_mode === "Vertical";
    const reverse = this.c.chain_mode === "Reverse drop",
      drop = reverse || this.c.chain_mode === "Drop",
      sliding = this.vertical || drop,
      turnSteps = this.c.turn_steps || (sliding && !gate ? 2 : 3);
    const n = this.balls.length,
      rows = min(this.c.rows, max(1, floor(n / 2))),
      rise = 510 / max(1, rows - 1);
    const lockRow =
      gate && !this.c.bridge_row
        ? min(1, rows - 1)
        : reverse && !this.c.bridge_row
          ? floor(rows / 2)
          : sliding
            ? this.c.bridge_row
              ? min(rows - 1, this.c.bridge_row - 1)
              : max(0, rows - 2)
            : 1;
    const lockFraction =
      gate && !this.c.bridge_row
        ? 0.7
        : reverse && !this.c.bridge_row
          ? 0.6
          : sliding
            ? this.c.bridge_position
            : 0.6 + this.variant * 0.16;
    for (let row = 0; row < rows; row++) {
      const start = floor((row * n) / rows),
        cols = floor(((row + 1) * n) / rows) - start,
        sign = (row % 2 ? -1 : 1) * (reverse ? -1 : 1),
        span = 510 / max(1, cols - 1),
        lockColumn = Math.round((cols - 1) * lockFraction);
      for (let j = 0; j < cols; j++) {
        const body = this.balls[start + j],
          turn = j === cols - 1 && row < rows - 1;
        body.x = sign * (span * j - 255);
        body.y = rows === 1 ? 0 : rise * row - 255;
        body.vx = body.vy = body.lane = 0;
        this.pivots.push({
          body,
          dx: turn ? 0 : sign * min(span, 62),
          dy: turn ? rise / turnSteps : 0,
          lock: row === lockRow && j === lockColumn,
        });

        if (turn && (sliding || this.c.chain_mode === "Joined")) {
          for (let k = 1; k < turnSteps; k++) {
            this.pivots.push({
              body: { ...body, y: body.y + (k * rise) / turnSteps },
              dx: 0,
              dy: rise / turnSteps,
              lock: false,
            });
          }
        }
      }
    }
    if (drop) {
      const index = this.pivots.findIndex((p) => p.lock);
      const b = this.pivots[index].body;
      this.socket = {
        index,
        axis: "y",
        goal: b.y,
        offset: (this.c.bridge_below ? 1 : -1) * rise * 0.6,
      };
      b.y += this.socket.offset;
    }
    if (this.vertical) {
      // The gate run starts at the upper left. Vertical starts at the lower left.
      const direction = gate ? 1 : -1;
      const offset = ((this.c.bridge_below ? -1 : 1) * rise) / turnSteps;
      for (const [index, tile] of this.pivots.entries()) {
        const b = tile.body;
        [b.x, b.y] = [b.y, direction * b.x];
        [tile.dx, tile.dy] = [tile.dy, direction * tile.dx];
        if (index === this.pivots.length - 1) {
          tile.dx = min(51, Math.abs(offset));
          tile.dy = 0;
        }
        if (tile.lock) {
          this.socket = { index, axis: "x", goal: b.x, offset };
          b.x += offset;
        }
      }
    }
  }

  active = 1;
  resetAt = Infinity;

  step() {
    const n = this.pivots.length,
      threshold = 1 / 1.4,
      increment =
        (dt * this.c.speed * (n + 0.4) * threshold) /
        (1.3 * this.c.duration * 0.8);
    if (!this.finite && this.t >= this.resetAt) {
      for (const tile of this.pivots) tile.body.lane = 0;
      this.active = 1;
      this.down = 0;
      this.locked = false;
      this.resetAt = Infinity;
      if (this.socket)
        this.pivots[this.socket.index].body[this.socket.axis] =
          this.socket.goal + this.socket.offset;
    }
    // The approaching chain draws the loose piece into its empty socket.
    const socket = this.socket;
    if (socket && !this.locked && this.active >= socket.index - 4) {
      const b = this.pivots[socket.index].body;
      const { axis, goal, offset } = socket;
      const next = b[axis] - (offset * increment) / (3 * threshold);
      b[axis] = offset < 0 ? min(goal, next) : max(goal, next);
      this.locked = b[axis] === goal;
    }
    // Transfer only the fraction of the tick after the preceding pivot
    // tipped. Gapped turns transfer directly to the next row.
    let delta = increment;
    for (let i = this.down; i < this.active; i++) {
      if (socket && i === socket.index && !this.locked) break;
      const tile = this.pivots[i],
        angle = tile.body.lane + delta;
      tile.body.lane = min(1, angle);
      if (tile.lock && tile.body.lane > 0) this.locked = true;
      if (i + 1 === this.active && this.active < n && angle >= threshold) {
        this.active++;
        delta = angle - threshold;
      }
      if (i === this.down && tile.body.lane === 1) {
        this.down++;
        this.cue(tile.body, tile.lock ? 12 : i % 8, tile.lock);
        if (this.down === n)
          this.resetAt = this.t + (this.c.duration * 0.2 * 1.3) / this.c.speed;
      }
    }
    this.w.score = this.down;
    this.label =
      (this.locked ? "LOCKED" : this.socket ? "WATCH THE GAP" : "CROSSING") +
      "   " +
      this.down +
      " / " +
      n;
    if (this.down === n)
      this.w.finish(n + " TILES DOWN", true, this.pivots[n - 1].body);
  }

  paint(g: Pen) {
    const mode = this.c.chain_mode;
    const [accent, standing, fallen] =
      mode === "Vertical gate"
        ? ["#65ff58", "#ff5c94", "#ffebf4"]
        : mode === "Reverse drop"
          ? ["#ffdc43", "#c861ff", "#f5e6ff"]
          : mode === "Drop"
            ? this.c.bridge_row
              ? ["#8046ff", "#6aff58", "#e6fcd4"]
              : ["#ff4269", "#5094ff", "#e6fcd4"]
            : this.vertical
              ? ["#bf59ff", "#41ffab", "#e6fcd4"]
              : ["#569cff", "#b5ff4c", "#e6fcd4"];
    for (const {
      body: { x, y, lane },
      dx,
      dy,
      lock,
    } of this.pivots) {
      const reach = 0.13 + 0.87 * sin((lane * PI) / 2),
        width = min(19, Math.hypot(dx, dy) * 0.47),
        color = lock ? accent : lane === 1 ? fallen : standing;
      line(g, x, y, x + dx * reach, y + dy * reach, color, width);
      disk(g, x, y, width * 0.62, color);
      if (lock)
        ring(
          g,
          this.socket?.axis === "x" ? this.socket.goal : x,
          this.socket?.axis === "y" ? this.socket.goal : y,
          width * 0.87,
          accent,
          3,
        );
      if (this.vertical && lane > 0 && lane < 1)
        disk(g, x + dx * reach, y + dy * reach, width * 0.42, accent);
    }
    line(g, -264, 292, 264, 292, "#25303c", 6);
    if (this.down)
      line(
        g,
        -264,
        292,
        -264 + (528 * this.down) / this.pivots.length,
        292,
        standing,
        6,
      );
  }
}
