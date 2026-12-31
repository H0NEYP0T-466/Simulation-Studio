import type { World } from "../core";
import {
  System,
  type Pen,
  disk,
  line,
  text,
  ring,
  PI,
  min,
  floor,
} from "./system";
import { polygon } from "./inkScene";

const looks: Record<string, string[]> = {
  Headphones: ["#ffdb65", "#55e9d0", "#ff86a6"],
  Panda: ["#fff5e2", "#91cbff", "#ffac69"],
  Robot: ["#f88a81", "#ff9485", "#70c7f7"],
  Frog: ["#9ae878", "#c2ee60", "#ce89ff"],
  Fox: ["#ff9b54", "#c894ff", "#48efd3"],
  Owl: ["#c78f69", "#ffcb77", "#87b5ff"],
  Cat: ["#ffcf94", "#5ae5fd", "#ff917a"],
  Moon: ["#adbbff", "#ff98c3", "#94ebff"],
  Bear: ["#c58966", "#89e9d2", "#f7a5fe"],
};
const dark = "#10192f";
export class WinkLanes extends System {
  hideBodies = true;
  face: string;
  notes: { at: number; side: number }[] = [];
  hits = 0;
  paired = 0;
  readonly travel = min(this.c.duration * 0.16, 1.35);
  readonly span = this.c.duration * 0.89;
  constructor(w: World) {
    super(w);
    const c = this.c,
      n = c.blink_beats,
      style = c.blink_pattern;
    this.face =
      c.blink_face === "Seeded"
        ? Object.keys(looks)[floor(w.rng() * Object.keys(looks).length)]
        : c.blink_face;
    let t = 0;
    const first = floor(w.rng() * 2);
    for (let j = 0; j < n; j++) {
      let side = floor(w.rng() * 3),
        gap = 1;
      if (style === "Switch") side = j % 6 === 5 ? 2 : (first + j) % 2;
      if (style === "Pairs" && j % 3 === 1) side = 2;
      if (style === "Echo" && j % 2 === 1) side = this.notes[j - 1].side;
      if (style === "Offbeat") gap = j % 2 ? 1.33 : 0.67;
      if (style === "Shuffle") gap = 0.65 + w.rng() * 0.7;
      if (style === "Double time" && j >= n * 0.5) gap = 0.5;
      if (j) t += gap;
      this.notes.push({ at: t, side });
    }
    for (const note of this.notes)
      note.at = this.travel + ((this.span - this.travel) * note.at) / t;
  }
  get stage() {
    return min(
      this.c.rounds,
      1 + floor((this.hits * this.c.rounds) / this.notes.length),
    );
  }
  step() {
    while (
      this.hits < this.notes.length &&
      this.t >= this.notes[this.hits].at
    ) {
      const { side } = this.notes[this.hits++];
      if (side === 2) this.paired++;
      this.cue(this.balls[0], [5, 10, 17][side]);
    }
    this.label = this.hits + " / " + this.notes.length + " BEATS";
    if (this.t >= this.span + min(0.24, 0.05 * this.c.duration))
      this.w.finish(this.paired + " DOUBLE BLINKS");
  }
  paint(g: Pen) {
    const f = this.face,
      [base, l, r] = looks[f],
      last = this.notes[this.hits - 1];
    const beat = this.notes[this.hits]?.at ?? this.span + 0.34;
    const closed =
      last && this.t - last.at < min(0.19, 0.57 * (beat - last.at));
    const headphones = f === "Moon" || f === "Headphones",
      robot = f === "Robot";
    for (const d of [-1, 1]) {
      const x = d * 82,
        col = d === 1 ? r : l;
      line(g, x, -268, x, 44, "#21304a", 62);
      for (const edge of [-30, 30])
        line(g, x + edge, -266, x + edge, 44, col + "77", 2);
      if (f === "Panda" || f === "Bear") {
        disk(g, 142 * d, -60, 60, f === "Panda" ? dark : "#543739");
        disk(g, 142 * d, -60, 36, r);
      }
      if (f === "Fox" || f === "Cat") {
        polygon(g, base, d * 158, -127, d * 150, 55, d * 30, -53);
        polygon(g, "#ffada2", d * 139, -94, d * 135, -18, d * 81, -55);
      }
      if (f === "Frog") disk(g, x, -21, 80, base);
    }
    if (headphones) ring(g, 0, 74, 197, "#ffeacb", 14, PI, 2 * PI);
    if (robot) {
      g.fillStyle = base;
      g.beginPath();
      g.roundRect(-200, -57, 400, 261, 31);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-179, -32, 358, 151);
    } else disk(g, 0, 83, 186, base);
    for (const d of [-1, 1]) {
      const x = d * 82,
        col = d === 1 ? r : l;
      if (headphones || robot) {
        line(g, d * 199, 42, d * 199, 134, dark, 57);
        line(g, d * 199, 42, d * 199, 134, col, 37);
      }
      if (f === "Panda" || f === "Owl")
        disk(g, x, 44, 72, f === "Panda" ? dark : "#ffe2a0");
      if (closed && (last.side === 2 || last.side === (d + 1) / 2)) {
        disk(g, x, 44, 59, col);
        ring(g, x, 57, 33, dark, 8, PI + 0.32, 2 * PI - 0.32);
      } else {
        disk(g, x, 44, 52, "#fff");
        disk(g, x, 44, 38, dark);
        disk(g, x - 12, 33, 11, "#fff");
        disk(g, x + 11, 57, 5, "#fff");
      }
      if (!robot) disk(g, d * 113, 119, 13, "#ee848e");
    }
    if (f === "Owl" || f === "Fox" || f === "Cat")
      polygon(g, dark, -17, 106, 17, 106, 0, 123);
    ring(g, 0, 121, 37, dark, 7, 0.24, PI - 0.24);
    for (let i = this.hits; i < this.notes.length; i++) {
      const { at, side } = this.notes[i],
        q = 1 - (at - this.t) / this.travel;
      if (q < 0) break;
      const y = -266 + 310 * q;
      if (side === 2) line(g, -82, y, 82, y, "white", 5);
      for (const d of [-1, 1])
        if (side === 2 || side === (d + 1) / 2) {
          const x = d * 82;
          disk(g, x, y, min(30, 10 + this.c.radius), d === 1 ? r : l);
          text(g, x, y, d === 1 ? "R" : "L", dark, 16);
        }
    }
    text(
      g,
      0,
      -310,
      this.w.result
        ? "HOW MANY PAIRS?"
        : this.hits === 0
          ? "L • LEFT      R • RIGHT"
          : this.c.blink_pattern === "Double time" &&
              this.hits >= this.notes.length / 2
            ? "DOUBLE TIME"
            : "ROUND " + this.stage + " / " + this.c.rounds,
      "#ffdc90",
      19,
    );
    text(g, 0, 301, this.w.result?.label ?? this.label, "white", 23);
    line(g, -240, 334, 240, 334, "#23324b", 6);
    line(g, -240, 334, -240 + 480 * min(1, this.t / this.span), 334, l, 6);
  }
}
