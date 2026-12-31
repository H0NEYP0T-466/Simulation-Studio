import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  cos,
  sin,
  max,
  min,
  floor,
  text,
  disk,
  ring,
} from "./system";

type Slot = { a: number; r: number; lane: number; side: number; width: number };
type Turn = {
  before: number[];
  rotated: number[];
  after: number[];
  angles: number[];
};
const ease = (x: number) => (1 - cos(PI * max(0, min(1, x)))) / 2;

// A participant always has a stable identity. The answer is the slot it
// actually reaches when the last inter-ring shuttle has finished.
export class StarTrack extends System {
  hideBodies = true;
  marked: number;
  slots: Slot[] = [];
  turns: Turn[] = [];
  last = 0;
  constructor(w: World) {
    super(w);
    const { count, rounds, star_lanes, star_pattern } = this.c;
    this.marked = floor(w.rng() * count);
    const lanes = min(star_lanes, max(1, floor(count / 3)));
    const rows: number[][] = [];
    for (let lane = 0; lane < lanes; lane++) {
      const width = floor(count / lanes) + (lane < count % lanes ? 1 : 0);
      const r = lanes === 1 ? 186 : 90 + (168 * lane) / (lanes - 1);
      const row: number[] = [];
      for (let side = 0; side < width; side++) {
        row.push(this.slots.length);
        this.slots.push({
          a: (T * side) / width - PI / 2,
          r,
          lane,
          side,
          width,
        });
      }
      rows.push(row);
    }
    let before = this.balls.map((b) => b.id);
    for (let j = 0; j < (this.c.star_swaps || rounds); j++) {
      const direction = w.rng() < 0.5 ? 1 : -1;
      const shifts = rows.map(
        (row, lane) =>
          direction *
          (star_pattern !== "Spiral" && lane % 2 ? -1 : 1) *
          (1 + floor(w.rng() * min(3, row.length / 3))),
      );
      const angles = before.map(
        (v) => (T * shifts[this.slots[v].lane]) / this.slots[v].width,
      );
      const rotated = before.map((v) => {
        const { lane, width, side } = this.slots[v];
        return rows[lane][(side + shifts[lane] + width) % width];
      });
      const after = rotated.slice();
      for (let lane = lanes === 2 ? 0 : j % 2; lane + 1 < lanes; lane += 2) {
        const inner = rows[lane],
          outer = rows[lane + 1];
        const start = floor(w.rng() * outer.length);
        const step =
          star_pattern === "Switch" ? 1 : star_pattern === "Spiral" ? 3 : 2;
        for (let i = 0; i < outer.length; i += step) {
          const index = (i + start) % outer.length;
          const a = rotated.indexOf(
            inner[
              Math.round((index * inner.length) / outer.length) % inner.length
            ],
          );
          const b = rotated.indexOf(outer[index]);
          [after[a], after[b]] = [after[b], after[a]];
        }
      }
      this.turns.push({ before, rotated, after, angles });
      before = after;
    }
    this.step();
  }
  get answer() {
    return this.turns.at(-1)!.after[this.marked] + 1;
  }
  step() {
    const beat =
      max(0, min(1, (this.progress - 0.11) / 0.64)) * this.turns.length;
    const j = min(floor(beat), this.turns.length - 1),
      f = beat - j;
    const { before, rotated, after, angles } = this.turns[j];
    for (const b of this.balls) {
      const id = b.id,
        from = this.slots[before[id]],
        to = this.slots[after[id]];
      const u = ease(f / 0.6),
        v = ease((f - 0.6) / 0.4);
      const ripple =
        this.c.star_pattern === "Ripple"
          ? sin(PI * u) * sin(3 * from.a + j) * 14
          : 0;
      const a = from.a + angles[id] * u;
      // Lateral offsets keep a passing pair visible at the midpoint.
      const side =
        after[id] === rotated[id]
          ? 0
          : Math.sign(to.r - from.r) *
            sin(PI * v) *
            min(18, (from.r * 2) / from.width);
      b.x =
        (from.r + ripple) * cos(a) * (1 - v) +
        v * to.r * cos(to.a) -
        side * sin(a);
      b.y =
        (from.r + ripple) * sin(a) * (1 - v) +
        v * to.r * sin(to.a) +
        side * cos(a);
      b.vx = b.vy = 0;
    }
    if (floor(beat) > this.last) {
      this.last = floor(beat);
      this.cue(this.balls[this.marked], this.last % 8);
    }
    this.label =
      this.progress < 0.75 ? "TRACK THE GOLD LIGHT" : "WHICH NUMBER?";
    if (this.progress >= 0.86) {
      this.label = "GOLD  #" + this.answer;
      this.w.finish(this.label, true, this.balls[this.marked]);
    }
  }
  paint(g: Pen, p: string[]) {
    const reveal = this.progress >= 0.86,
      numbered = this.progress >= 0.75;
    const r = min(this.c.radius, 170 / this.slots[0].width);
    for (const b of this.balls) {
      const marked = b.id === this.marked && (this.progress < 0.105 || reveal);
      disk(g, b.x, b.y, r + 3, "#ffffff19");
      disk(g, b.x, b.y, marked ? r * 1.4 : r, marked ? "#ffce43" : p[0]);
      disk(g, b.x - r * 0.2, b.y - r * 0.25, r * 0.32, "#fff");
      if (marked) ring(g, b.x, b.y, r + 10, "#ffd349", 2.5);
      if (numbered)
        text(
          g,
          b.x,
          b.y + r + 11,
          String(this.turns.at(-1)!.after[b.id] + 1),
          marked ? "#ffd349" : "white",
          min(15, 280 / this.slots[0].width),
        );
    }
    if (!this.c.hud) {
      text(g, 0, 319, this.label, "#ffdf78", 22);
      if (this.c.star_swaps)
        text(
          g,
          0,
          -310,
          "SWAP " + this.last + " / " + this.turns.length,
          "#a4f3ff",
          21,
        );
    }
  }
}
