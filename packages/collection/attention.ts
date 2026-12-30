import {
  System,
  type Pen,
  T,
  PI,
  cos,
  sin,
  disk,
  line,
  ring,
  min,
  max,
  floor,
  text,
} from "./system";
import { DualCups } from "./dualCups";
import type { World } from "../core";

const letter = (i: number) => String.fromCharCode(i + 65);
const blue = "#69d4ff",
  mint = "#63efc0",
  pink = "#ff869f",
  gold = "#ffcf61";
const tile = (
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, min(13, w / 6));
  g.fill();
};
function icon(g: Pen, x: number, y: number, r: number, k: number, c: string) {
  if (k === 0) ring(g, x, y, r, c, 6);
  else if (k === 1)
    for (const d of [-1, 1]) line(g, x - r, y + d * r, x + r, y - d * r, c, 6);
  else {
    const n = k + 1;
    g.strokeStyle = c;
    g.lineWidth = 6;
    g.beginPath();
    for (let i = 0; i < n; i++)
      g.lineTo(x + sin((T * i) / n) * r, y - cos((T * i) / n) * r);
    g.closePath();
    g.stroke();
  }
}
export class OrbShuffle extends DualCups {
  step() {
    const beat = floor(this.beat);
    for (const b of this.balls) {
      const p = this.position(0, b.id);
      b.x = p.x;
      b.y = (p.y + 135) * 2.06;
      b.vx = b.vy = 0;
    }
    if (beat !== this.lastBeat) {
      if (beat) this.cue(this.balls[this.marked[0]], beat % 2 ? 7 : 0);
      this.lastBeat = beat;
    }
    this.label = "FOLLOW GOLD";
    if (this.progress >= 0.83) {
      this.label = "GOLD IS AT " + letter(this.answers[0] - 1);
      this.w.finish(this.label, true, this.balls[this.marked[0]]);
    }
  }
  paint(g: Pen) {
    const r = min(239 / this.c.count, this.c.radius * 5);
    for (const b of this.balls) {
      const show =
        b.id === this.marked[0] &&
        (this.progress < 0.12 || this.progress >= 0.83);
      disk(g, b.x, b.y, r, show ? gold : "#ba92fc");
      disk(g, b.x - r * 0.24, b.y - r * 0.28, r * 0.22, "#ffffff6c");
      text(
        g,
        546 * ((b.id + 0.5) / this.c.count - 0.5),
        236,
        letter(b.id),
        "white",
        31,
      );
    }
    if (!this.c.hud) text(g, 0, 306, this.label, gold, 27);
  }
}

export class Attention extends System {
  hideBodies = true;
  turns: { cells: number[]; target: number; answer: string }[] = [];
  corners = [0, 0, 0, 0];
  steps = -1;
  constructor(w: World) {
    super(w);
    const { rounds, memory_mode: mode, attention_size: n } = this.c;
    const pick = (m: number) => floor(w.rng() * m);
    const grid = n * n;
    for (let j = 0; j < rounds; j++) {
      let target = pick(grid),
        answer = "";
      const cells: number[] = [];
      if (mode === "Corners") {
        const choice = pick(grid - 1),
          prev = this.turns.at(-1)?.target;
        target = prev === undefined ? target : choice + Number(choice >= prev);
        const corner = [0, n - 1, grid - n, grid - 1].indexOf(target);
        if (corner >= 0) this.corners[corner]++;
        answer = this.corners.reduce((a, b) => a + b, 0) + " CORNER HITS";
      } else if (mode === "Rows") {
        target = pick(n);
        for (let row = 0; row < n; row++) {
          const columns = Array.from({ length: n }, (_, i) => i),
            num = row === target ? n - 1 : pick(n - 1);
          for (let j = 0; j < num; j++)
            cells.push(row * n + columns.splice(pick(columns.length), 1)[0]);
        }
        answer = "ROW " + (target + 1);
      } else if (mode === "Switch") {
        for (let i = 0; i < grid; i++) cells.push(pick(6));
        cells.push((cells[target] + 1 + pick(5)) % 6);
        answer =
          "ROW " + (floor(target / n) + 1) + "   COLUMN " + ((target % n) + 1);
      } else if (mode === "Gap") {
        answer =
          "ROW " + (floor(target / n) + 1) + "   COLUMN " + ((target % n) + 1);
      } else if (mode === "Peripheral") {
        const l = pick(5);
        cells.push(l, pick(2) === 0 ? l : (l + 1 + pick(4)) % 5);
        answer = cells[0] === cells[1] ? "MATCH" : "DIFFERENT";
      } else {
        target = pick(3);
        cells.push(pick(3));
        answer = "EXIT " + letter(target);
      }
      this.turns.push({ cells, target, answer });
    }
  }
  get beat() {
    return (
      min(
        0.999999,
        this.t / (this.c.duration - max(0.5, this.c.duration * 0.1)),
      ) * this.c.rounds
    );
  }
  get round() {
    return this.turns[floor(this.beat)];
  }
  get f() {
    return this.beat % 1;
  }
  get reveal() {
    return this.c.memory_mode === "Corners"
      ? this.t >= this.c.duration - max(0.5, this.c.duration * 0.1)
      : this.f > 0.77;
  }
  step() {
    const step = floor(this.beat);
    if (step !== this.steps) {
      this.steps = step;
      this.cue(this.balls[0], (step % 5) + 2);
    }
    const mode = this.c.memory_mode;
    this.label = this.reveal
      ? this.round.answer
      : mode === "Tunnel"
        ? "WHICH EXIT?"
        : mode === "Corners"
          ? "COUNT THE CORNER HITS"
          : mode === "Peripheral"
            ? "MATCH OR DIFFERENT?"
            : mode === "Gap"
              ? "FIND THE REVERSED GAP"
              : mode === "Rows"
                ? this.f < 0.46
                  ? "REMEMBER"
                  : "WHICH ROW HAD MOST?"
                : this.f < 0.4
                  ? "LOOK CLOSELY"
                  : "WHAT CHANGED?";
    if (this.reveal && step === this.c.rounds - 1) this.w.finish(this.label);
  }
  paint(g: Pen) {
    const { cells, target } = this.round,
      { memory_mode: mode, attention_size: n } = this.c,
      f = this.f;
    if (mode === "Tunnel") {
      for (let i = 0; i < 3; i++) {
        line(g, -299, (i - 1) * 167, 255, (i - 1) * 167, "#ffdc6b40", 3);
        text(
          g,
          289,
          (i - 1) * 167,
          letter(i),
          this.reveal && i === target ? gold : "white",
          34,
        );
      }
      const x = -296 + min(1, f / 0.87) * 522;
      disk(
        g,
        x,
        (cells[0] + (target - cells[0]) * max(0, min(1, (x + 80) / 160)) - 1) *
          167,
        24,
        gold,
      );
      tile(g, 0, 0, 223, 526, "#232638");
      for (let x = -90; x < 106; x += 20)
        line(g, x, -247, x, 247, "#ffffff0c", 4);
    } else if (mode === "Peripheral") {
      disk(g, 0, 0, 13, "white");
      ring(g, 0, 0, 42, mint, 2);
      if (f > 0.34)
        for (let i = 0; i < 2; i++)
          icon(g, i ? 218 : -218, 0, 51, cells[i], mint);
    } else if (mode === "Switch" && f > 0.4 && f < 0.55) {
      tile(g, 0, 0, 488, 488, "#1d3b4c");
      text(g, 0, 0, "?", blue, 61);
    } else {
      const s = 480 / n;
      for (let i = 0; i < n * n; i++) {
        const row = floor(i / n),
          col = i % n,
          x = (col - (n - 1) / 2) * s,
          y = (row - (n - 1) / 2) * s;
        if (mode === "Gap") {
          const a = i === target ? PI : 0;
          ring(g, x, y, s * 0.29, "white", s * 0.065, a + 0.56, a + T - 0.56);
          if (i === target && this.reveal) ring(g, x, y, s * 0.46, blue, 5);
        } else if (mode === "Corners") {
          const corner = [0, n - 1, n * (n - 1), n * n - 1].indexOf(i);
          tile(g, x, y, s * 0.9, s * 0.9, corner >= 0 ? "#224665" : "#20273a");
          if (this.reveal) {
            if (corner >= 0)
              text(g, x, y, String(this.corners[corner]), blue, 31);
          } else if (i === target) {
            disk(g, x, y, s * 0.28, "#ff485e");
            disk(g, x - s * 0.08, y - s * 0.08, s * 0.067, "#ffffffaa");
          }
        } else if (mode === "Rows") {
          const lit = cells.includes(i) && (f < 0.46 || this.reveal);
          tile(
            g,
            x,
            y,
            s * 0.88,
            s * 0.88,
            lit ? (this.reveal && row === target ? gold : pink) : "#22253a",
          );
          if (!col)
            text(
              g,
              -276,
              y,
              String(row + 1),
              this.reveal && row === target ? gold : "white",
              26,
            );
        } else {
          tile(g, x, y, s * 0.91, s * 0.91, "#21283b");
          icon(
            g,
            x,
            y,
            s * 0.263,
            i === target && f > 0.5 ? cells[n * n] : cells[i],
            blue,
          );
          if (i === target && this.reveal) ring(g, x, y, s * 0.43, gold, 6);
        }
      }
    }
    if (!this.c.hud) {
      if (mode !== "Corners") {
        line(g, -228, 268, 228, 268, "#33415c", 6);
        line(g, -228, 268, -228 + 456 * f, 268, this.reveal ? gold : mint, 6);
      }
      text(g, 0, 310, this.label, this.reveal ? gold : mint, 27);
      text(
        g,
        0,
        -302,
        mode === "Corners"
          ? "TRACK RED"
          : "ROUND " + (this.steps + 1) + " / " + this.c.rounds,
        "white",
        21,
      );
    }
  }
}
