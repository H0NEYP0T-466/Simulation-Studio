import type { World } from "../core";
import {
  System,
  type Pen,
  cos,
  sin,
  PI,
  min,
  max,
  floor,
  text,
  line,
  disk,
} from "./system";

type Pair = [number, number];
const ease = (q: number) => (1 - cos(PI * max(0, min(1, q)))) / 2;

// Each snapshot maps cup identity to its current slot. Tokens stay under
// their original cups, so the animation and the revealed answer agree.
export class DualCups extends System {
  hideBodies = true;
  marked: Pair;
  paths: number[][][] = [[], []];
  lastBeat = -1;

  constructor(w: World) {
    super(w);
    const { count: n, rounds, shuffle_pattern: pattern } = this.c;
    const pick = (limit: number) => floor(w.rng() * limit);
    this.marked =
      pattern === "Cross" ? [floor(n / 2), floor(n / 2)] : [pick(n), pick(n)];
    const adjacent = (): Pair => {
      const left = pick(n - 1);
      return [left, left + 1];
    };
    const any = (): Pair => {
      const a = pick(n);
      return [a, (a + 1 + pick(n - 1)) % n];
    };
    for (const path of this.paths) path.push(this.balls.map((b) => b.id));
    const offset = pick(n - 1);
    for (let j = 0; j < rounds; j++) {
      let top = any(),
        bottom = any();
      // Replaying the same slot exchange twice returns both identities to
      // their previous positions, even when other cups have moved earlier.
      if (pattern === "Reversal" && j % 3 === 1) {
        for (const path of this.paths) path.push(path[j - 1].slice());
        continue;
      }
      if (pattern === "Independent") {
        top = adjacent();
        bottom = adjacent();
      }
      if (pattern === "Cross") {
        if (j % 2 === 0) top = [0, n - 1];
        else bottom = [0, n - 1];
      }
      if (pattern === "Mirror") bottom = [n - 1 - top[0], n - 1 - top[1]];
      if (pattern === "Alternating") {
        const a = (j + offset) % (n - 1),
          b = (a + 1) % (n - 1);
        top = [a, a + 1];
        bottom = [b, b + 1];
        if (j % 3 === 2) {
          if (j % 2) top = [0, n - 1];
          else bottom = [0, n - 1];
        }
      }
      for (const [row, [a, b]] of [top, bottom].entries()) {
        const path = this.paths[row];
        path.push(
          path[j].map((slot) => (slot === a ? b : slot === b ? a : slot)),
        );
      }
    }
    this.step();
  }
  get answers() {
    return this.paths.map(
      (path, row) => path[this.c.rounds][this.marked[row]] + 1,
    );
  }
  get beat() {
    const u = max(0, min(1, (this.progress - 0.14) / 0.64));
    return (
      (this.c.shuffle_pattern === "Rush" ? u * (0.6 + 0.4 * u) : u) *
      this.c.rounds
    );
  }
  position(row: number, id: number) {
    const { shuffle_pattern: pattern, rounds } = this.c;
    const beat =
      pattern === "Relay"
        ? max(0, min(rounds, this.beat * (1 + 0.45 / rounds) - row * 0.45))
        : this.beat;
    const turn = min(rounds - 1, floor(beat));
    const path = this.paths[row],
      start = path[turn][id],
      end = path[turn + 1][id];
    const progress = beat - turn;
    // A short approach followed by a retreat before the real exchange.
    const f =
      pattern === "Bluff" && turn % 2 === 0
        ? progress < 0.42
          ? 0.3 * sin((PI * progress) / 0.42) ** 2
          : ease((progress - 0.42) / 0.58)
        : ease(progress);
    const slot = start + (end - start) * f;
    const x = 546 * ((slot + 0.5) / this.c.count - 0.5);
    const y = (row ? 135 : -135) + Math.sign(end - start) * 74 * sin(PI * f);
    return { x, y };
  }
  step() {
    const beat = floor(this.beat);
    for (const b of this.balls) {
      const { x, y } = this.position(0, b.id);
      b.x = x;
      b.y = y;
      b.vx = b.vy = 0;
    }
    if (beat !== this.lastBeat) {
      if (beat > 0)
        this.cue(this.balls[this.marked[beat % 2]], beat % 2 ? 7 : 0);
      this.lastBeat = beat;
    }
    this.label =
      this.progress < 0.14 ? "TRACK BOTH TOKENS" : "PICK BOTH NUMBERS";
    if (this.progress >= 0.85) {
      const [a, b] = this.answers;
      this.label = "TOP " + a + "   /   BOTTOM " + b;
      this.w.finish(this.label);
    }
  }
  paint(g: Pen, p: string[]) {
    const { count: n, radius } = this.c;
    const lift =
      1 -
      ease((this.progress - 0.09) / 0.05) +
      ease((this.progress - 0.82) / 0.05);
    const r = min(57, 226 / n);
    for (let row = 0; row < 2; row++) {
      const y = row ? 135 : -135;
      const color = p[row === 0 ? 0 : Math.floor(p.length / 2)];
      line(g, -272, y + 54, 272, y + 54, "#ffffff44", 2);
      text(g, 0, y - 135, row ? "BOTTOM" : "TOP", color, 20);
      for (let i = 0; i < n; i++) {
        const pos = this.position(row, i);
        const marked = i === this.marked[row];
        if (lift && marked) {
          disk(g, pos.x, pos.y + 30, radius + 9, "#ffb50044");
          disk(g, pos.x, pos.y + 30, radius + 4, "#ffd745");
          disk(g, pos.x - 5, pos.y + 24, 4, "#fffbd3");
        }
        const x = pos.x,
          cy = pos.y - 51 * lift;
        g.beginPath();
        g.moveTo(x - r, cy + 40);
        g.lineTo(x - r * 0.66, cy - 37);
        g.lineTo(x + r * 0.66, cy - 37);
        g.lineTo(x + r, cy + 40);
        g.closePath();
        g.fillStyle = color;
        g.fill();
        for (const t of [-0.45, 0, 0.45])
          line(g, x + t * r * 0.7, cy - 24, x + t * r, cy + 32, "#151527bd", 4);
        g.beginPath();
        g.ellipse(x, cy - 37, r * 0.66, 7, 0, 0, 2 * PI);
        g.fillStyle = "#fff9e3";
        g.fill();
        line(g, x - r - 3, cy + 40, x + r + 3, cy + 40, "#fff9e3", 5);
        if (this.progress >= 0.78)
          text(
            g,
            546 * ((i + 0.5) / n - 0.5),
            y + 81,
            String(i + 1),
            this.progress >= 0.85 && this.answers[row] === i + 1
              ? "#ffdc60"
              : "white",
            23,
          );
      }
    }
    if (!this.c.hud) text(g, 0, 275, this.label, "#ffdc60", 23);
  }
}
