import { routes, feed, drawRoute } from "./fillRoutes";
import type { Machine } from "./machines";
import { dt, cos, sin, min, max, line, ring, disk, type Pen } from "./system";

export const reservoirs = new Set([
  ...routes,
  "Lanes",
  "Rooms",
  "Crank",
  "Piston",
  "Hopper",
]);
/** Gravity-fed cassettes. The guides assign a stacking slot to each marble.
 * A full set of seated marbles trips the release, independent of frame rate. */
export class Reservoir {
  readonly m: Machine;
  readonly lanes: number;
  readonly across: number;
  readonly side: number;
  readonly perRoom: number;
  readonly levels: number;
  readonly radius: number;
  readonly jitter: number[];
  landed = new Set<number>();
  get mode() {
    return this.m.c.rotor_pins;
  }
  constructor(m: Machine) {
    this.m = m;
    const { c } = m;
    this.lanes =
      this.mode === "Rooms" || this.mode === "Lanes"
        ? c.gate_count + (this.mode === "Lanes" ? 1 : 0)
        : 1;
    this.side = this.mode === "Rooms" ? this.lanes : 1;
    this.perRoom = Math.ceil(c.count / (this.side * this.lanes));
    this.across = Math.ceil(Math.sqrt((this.perRoom * this.side) / this.lanes));
    this.levels = Math.ceil(this.perRoom / this.across);
    this.radius = min(
      216 / this.lanes / this.across,
      215 / this.side / this.levels,
    );
    this.jitter = m.balls.map(() => m.w.rng() - 0.5);
    m.active = 0;
    for (const b of m.balls) {
      b.hidden = true;
      b.size = this.radius;
      b.vx = b.vy = 0;
    }
  }
  get floor() {
    return this.mode === "Piston"
      ? 290 - (this.landed.size / this.m.c.count) * 147
      : 270;
  }
  get ceiling() {
    return this.mode === "Crank" ? -232 + 64 * sin(this.m.a) : -280;
  }
  step() {
    const { m, lanes, side, perRoom, across, levels, mode } = this,
      ch = m.chamber!;
    if (ch.burstAt !== null) {
      ch.disperse();
      return;
    }
    const { c, t } = m;
    const width = 470 / lanes,
      height = (this.floor - this.ceiling) / side;
    const n = min(
      c.count,
      c.starters + Math.floor((c.count * t) / (c.duration * 0.77)),
    );
    m.active = n;
    for (let i = 0; i < n; i++) {
      if (routes.has(mode)) {
        if (feed(this, i) && !this.landed.has(i)) {
          this.landed.add(i);
          m.w.emit("impact", m.balls[i]);
          m.w.score++;
        }
        continue;
      }
      const b = m.balls[i],
        room = mode === "Rooms" ? Math.floor(i / perRoom) : i % lanes;
      const col = room % lanes,
        row = Math.floor(room / lanes);
      const slot = mode === "Rooms" ? i % perRoom : Math.floor(i / lanes);
      const floor = this.floor - height * row,
        target = floor - (height * (Math.floor(slot / across) + 0.5)) / levels;
      const x = width * (col + ((slot % across) + 0.5) / across) - 235;
      if (b.hidden) {
        b.hidden = false;
        b.y = floor - height;
        b.vy = 94 + 42 * this.jitter[i];
      }
      if (!this.landed.has(i)) {
        b.vy += dt * (1040 + c.gravity);
        b.y += dt * b.vy;
        if (b.y >= target) {
          this.landed.add(i);
          b.vy = 0;
          m.w.emit("impact", b);
          m.w.score++;
        }
      }
      if (this.landed.has(i)) b.y = target;
      const taper =
        mode === "Hopper"
          ? min(1, max(0.25, 1 - (0.72 * (b.y + 240)) / 510))
          : 1;
      b.x = x * taper;
      b.size = this.radius * taper;
    }
    ch.coverage = this.landed.size / c.count;
    m.label = this.landed.size + " / " + c.count + " SEATED";
    if (this.landed.size === c.count) {
      ch.released = true;
      ch.rupture();
    }
  }
  paint(g: Pen) {
    const { m, mode, lanes, side, floor, ceiling } = this;
    if (m.chamber?.released) return;
    if (routes.has(mode)) return drawRoute(this, g);
    const edge = mode === "Hopper" ? 66 : 235;
    for (let i = 0; i <= lanes; i++) {
      const d = (2 * i) / lanes - 1;
      line(g, 235 * d, ceiling, edge * d, floor, "#9fe9ff", 5);
    }
    for (let i = 0; i < side; i++) {
      const y = floor - (i * (floor - ceiling)) / side;
      line(g, -edge, y, edge, y, "#ffae66", 7);
    }
    if (mode === "Piston") {
      line(g, 0, floor, 0, 367, "#b1c3dc", 37);
      line(g, -235, floor, 235, floor, "#c6e5ff", 19);
    } else if (mode === "Crank") {
      const x = 64 * cos(m.a),
        y = -354 + 64 * sin(m.a);
      ring(g, 0, -354, 65, "#ffad42", 8);
      line(g, 0, -354, x, y, "#ed7049", 14);
      line(g, x, y, 0, ceiling, "#bad9ee", 9);
      disk(g, x, y, 11, "#ffffff");
      line(g, -235, ceiling, 235, ceiling, "#ffd983", 19);
    } else if (mode === "Hopper") ring(g, 0, floor, 68, "#ffbd4a", 6);
  }
}
