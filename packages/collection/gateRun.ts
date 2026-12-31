import type { World, Point } from "../core";
import {
  System,
  type Pen,
  T,
  cos,
  sin,
  max,
  min,
  floor,
  disk,
  ring,
  text,
  hue,
} from "./system";

type Stage = {
  start: number;
  end: number;
  spacing: number;
  count: number;
  blocks: { at: number; hp: number }[];
};
const gold = "#ffda65";
const seeded = [
  "2x2x2x2x3",
  "2x3x2x2x2",
  "3x3x2x2x2",
  "5x2x3x2",
  "2x2x2x2x2x2",
  "2x3x3x2x2",
];
// At each gate a train of n balls becomes n*k children with 1/k of the
// original headway. The closed-form crossing schedule avoids a per-ball
// physics update for large runs and preserves partial counts during transit.
export class GateRun extends System {
  hideBodies = true;
  factors: number[];
  stages: Stage[] = [];
  track: Point[] = [];
  gates: Point[] = [];
  target = 1;
  total = 1;
  passed = 0;
  ramps: boolean;
  color: number;
  constructor(w: World) {
    super(w);
    const c = w.c;
    this.ramps = c.gate_route === "Ramps";
    this.color = floor(w.rng() * 360);
    this.factors = (
      c.gate_factors === "Seeded"
        ? seeded[floor(w.rng() * seeded.length)]
        : c.gate_factors
    )
      .split("x")
      .map(Number);
    const n = this.factors.length;
    let start = 0;
    for (let i = 0; i <= n; i++) {
      const end = this.ramps
        ? (i + (i === n ? 1 : 0.84)) / (n + 1)
        : i === n
          ? 1
          : (i + 0.67 + (w.rng() - 0.5) * 0.22) / (n + 0.24);
      const blocks = [];
      if (this.ramps && i < n) {
        const size = 2 + ((i + (w.c.seed % 3)) % 3);
        for (let j = 0; j < size; j++)
          blocks.push({
            at: (i + (0.82 * (j + 1)) / (size + 1)) / (n + 1),
            hp: this.target * (1 + ((j + i) % 3)),
          });
      }
      this.stages.push({
        start,
        end,
        spacing: 0.19 / this.target,
        count: this.target,
        blocks,
      });
      if (i < n) {
        this.gates.push(this.point(end));
        this.target *= this.factors[i];
      }
      start = end;
    }
    for (let j = 0; j <= 1200; j++) this.track.push(this.point(j / 1200));
  }
  point(u: number): Point {
    const c = this.c,
      shape = c.gate_route,
      mirror = c.gate_reverse ? -1 : 1;
    if (this.ramps) {
      const n = this.factors.length,
        row = min(n, floor(u * (n + 1) + 1e-10)),
        f = u * (n + 1) - row,
        dir = (row % 2 ? -1 : 1) * mirror;
      const h = 440 / n,
        y = -257 + row * h;
      if (row === n) return { x: -dir * 267 * (1 - f), y: y + 106 * f * f };
      return {
        x: dir * (-267 + 534 * min(1, f / 0.84)),
        y:
          y + 17 * min(1, f / 0.84) + (h - 17) * max(0, (f - 0.84) / 0.16) ** 2,
      };
    }
    let a = T * c.gate_turns * u;
    const r = (1 - u) * 276;
    let x = cos(a),
      y = sin(a);
    if (shape === "Whirlpool") a += 1.7 * sin(T * u);
    if (
      shape === "Square" ||
      shape === "Diamond" ||
      shape === "Rounded" ||
      shape === "Hexagon"
    ) {
      const sides = shape === "Hexagon" ? 6 : 4;
      if (shape === "Diamond") a += T / 8;
      const scale =
        shape === "Rounded"
          ? 0.84 / (cos(a) ** 6 + sin(a) ** 6) ** (1 / 6)
          : cos(T / 2 / sides) /
            cos(((a + T / 2 / sides) % (T / sides)) - T / 2 / sides);
      x = scale * cos(a);
      y = scale * sin(a);
      if (shape === "Diamond") {
        const z = x;
        x = (z - y) * Math.SQRT1_2;
        y = (z + y) * Math.SQRT1_2;
      }
    } else if (shape === "Heart") {
      a += T / 4;
      x = sin(a) ** 3;
      y =
        (-13 * cos(a) + 5 * cos(2 * a) + 2 * cos(3 * a) + cos(4 * a) - 2) / 16;
    } else {
      const lobes =
        shape === "Ripple"
          ? 10
          : shape === "Clover"
            ? 4
            : shape === "Star"
              ? 5
              : 0;
      const depth = shape === "Ripple" ? 0.07 : 0.19;
      const scale = lobes ? 1 - depth * (1 - cos(lobes * a)) : 1;
      x = scale * cos(a);
      y = scale * sin(a);
    }
    return { x: x * r * mirror, y: y * r };
  }
  get head() {
    return this.progress / 0.745;
  }
  crossed(stage: Stage, u: number) {
    return min(stage.count, max(0, 1 + floor((this.head - u) / stage.spacing)));
  }
  step() {
    if (this.w.result) return;
    this.total = 1;
    this.stages.forEach((s, i) => {
      if (i < this.factors.length) {
        this.total += this.crossed(s, s.end) * (this.factors[i] - 1);
        if (this.head >= s.end && this.passed === i) {
          this.passed++;
          Object.assign(this.balls[0], this.gates[i]);
          this.cue(this.balls[0], i * 2);
        }
        for (const block of s.blocks) {
          if (block.hp > 0 && this.head >= block.at) {
            Object.assign(this.balls[0], this.point(block.at));
            this.cue(this.balls[0], i);
            block.hp = 0;
          }
        }
      }
    });
    const filled = this.crossed(this.stages.at(-1)!, 1);
    if (filled !== this.w.score) {
      this.w.score = filled;
      Object.assign(this.balls[0], this.point(1));
      this.cue(this.balls[0], 7 + (filled % 5));
    }
    this.label = this.total + " BALL" + (this.total === 1 ? "" : "S");
    if (filled === this.target)
      this.w.finish(filled + (this.ramps ? " • JAR FULL" : " • ALL IN"));
  }
  paint(g: Pen) {
    const tint = hue(this.color),
      full = this.w.score === this.target;
    g.save();
    g.lineJoin = "round";
    for (const [width, color] of [
      [this.ramps ? 6 : 26, "#ffffff12"],
      [this.ramps ? 3 : 1.5, tint],
    ] as const) {
      g.beginPath();
      for (let j = 0; j < this.track.length; j++) {
        const p = this.track[j];
        if (
          (this.ramps && ((j / 1200) * (this.factors.length + 1)) % 1 > 0.84) ||
          (this.ramps && j / 1200 >= this.stages.at(-1)!.start)
        )
          g.moveTo(p.x, p.y);
        else g.lineTo(p.x, p.y + (this.ramps ? 6 : 0));
      }
      g.lineWidth = width;
      g.strokeStyle = color;
      g.stroke();
    }
    for (const [i, s] of this.stages.entries()) {
      for (const block of s.blocks)
        if (block.hp > 0) {
          const p = this.point(block.at);
          g.fillStyle = hue(this.color + 40 * i, 37);
          g.fillRect(p.x - 31, p.y - 23, 62, 27);
          text(g, p.x, p.y - 10, String(block.hp), "white", 18);
        }
      const gate = this.gates[i];
      if (gate) {
        const done = this.head >= s.end;
        disk(g, gate.x, gate.y, 19, done ? "#15233e" : gold);
        ring(g, gate.x, gate.y, 19, gold, 2);
        text(
          g,
          gate.x,
          gate.y,
          "×" + this.factors[i],
          done ? gold : "#161427",
          16,
        );
      }
      const from = this.crossed(s, s.end),
        end = this.crossed(s, s.start);
      const radius = min(this.c.radius, max(2, 9 - Math.log2(s.count) * 0.64));
      for (let j = from; j < end; j++) {
        const u = this.head - j * s.spacing;
        const p = this.track[min(1200, max(0, Math.round(u * 1200)))];
        const wobble = min(9, s.count / 19);
        disk(
          g,
          p.x + wobble * sin(2.4 * j),
          p.y + wobble * cos(2.4 * j),
          radius,
          hue(this.color + 13 * j),
        );
      }
    }
    text(
      g,
      0,
      -315,
      this.total + " BALL" + (this.total === 1 ? "" : "S"),
      tint,
      25,
    );
    if (this.ramps) {
      g.strokeStyle = gold;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-121, 227);
      g.lineTo(-121, 309);
      g.lineTo(121, 309);
      g.lineTo(121, 227);
      g.stroke();
      const cols = Math.ceil(Math.sqrt(this.target * 3)),
        step = min(19, 230 / cols);
      for (let k = 0; k < this.w.score; k++)
        disk(
          g,
          step * ((k % cols) - (cols - 1) / 2),
          306 - step * (floor(k / cols) + 0.5),
          step * 0.45,
          hue(this.color + 13 * k),
        );
      g.fillStyle = "#0e1122db";
      g.fillRect(-105, 251, 210, 36);
      text(g, 0, 269, this.w.score + " / " + this.target, gold, 23);
    } else if (full) {
      disk(g, 0, 0, 61, "#101321");
      ring(g, 0, 0, 61, tint);
      text(g, 0, 0, String(this.target), gold, 36);
    }
    text(
      g,
      0,
      338,
      full
        ? this.ramps
          ? "JAR FULL"
          : "ALL IN"
        : this.ramps
          ? "HOW MANY MAKE IT?"
          : this.w.score
            ? this.w.score + " IN THE CORE"
            : this.factors.join(" × "),
      full ? gold : "white",
      21,
    );
    g.restore();
  }
}
