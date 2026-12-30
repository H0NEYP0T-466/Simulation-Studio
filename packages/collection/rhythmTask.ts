import {
  System,
  type Pen,
  T,
  max,
  min,
  sin,
  cos,
  floor,
  disk,
  ring,
  line,
  text,
} from "./system";
import type { World } from "../core";
type Tone = {
  at: number;
  hz: number;
  gain: number;
  slot: number;
  sweep?: [number, number];
};
type Round = { tones: Tone[]; target: number; answer: string };
const gold = "#ffcf65",
  mint = "#55edc5",
  cyan = "#65cdff",
  rose = "#ff8699",
  violet = "#b49bff";
const prompts: Record<string, string> = {
  Pitch: "IS NOTE 2 HIGHER OR LOWER?",
  Softest: "WHICH NOTE IS QUIETEST?",
  Echo: "DO A AND B MATCH?",
  Bend: "TRACE THE PITCH",
  Bells: "COUNT ONLY HIGH NOTES",
  Thumbs: "COPY THE LIT SIDE",
  Freeze: "TAP ONLY ON CIRCLES",
  Missing: "KEEP THE BEAT",
  Reverse: "POINT THE OTHER WAY",
  Coincide: "COUNT DOT + BEEP",
};
export class RhythmTask extends System {
  hideBodies = true;
  task = this.c.rhythm_task;
  turns: Round[] = [];
  events: Tone[] = [];
  next = 0;
  total = 0;
  get quiz() {
    return ["Pitch", "Softest", "Echo", "Bend", "Reverse"].includes(this.task);
  }
  get span() {
    return this.c.duration - max(0.42, this.c.duration * 0.11);
  }
  get beat() {
    return min(0.999999, this.t / this.span) * this.turns.length;
  }
  get f() {
    return this.beat % 1;
  }
  get turn() {
    return this.turns[floor(this.beat)];
  }
  get over() {
    return this.t >= this.span;
  }
  constructor(w: World) {
    super(w);
    const pick = (n: number) => floor(w.rng() * n);
    const n = min(
      this.c.rounds,
      max(1, floor(this.span / (this.quiz ? 0.84 : 0.16))),
    );
    const shift = 2 ** (this.c.pitch / 12);
    const spread = this.c.spread;
    for (let j = 0; j < n; j++) {
      const tones: Tone[] = [];
      let answer = "",
        target = pick(2);
      const add = (
        f: number,
        hz: number,
        slot = 0,
        gain = 1,
        sweep?: [number, number],
      ) => {
        const e = {
          at: ((j + f) * this.span) / n,
          hz: hz * shift,
          slot,
          gain,
          sweep,
        };
        tones.push(e);
        this.events.push(e);
      };
      const hz = 350 + pick(9) * 22;
      switch (this.task) {
        case "Pitch":
          add(0.12, hz);
          add(0.44, hz * (1 + (target ? 1 : -1) * 0.5 * spread), 1);
          answer = target ? "HIGHER" : "LOWER";
          break;
        case "Softest":
          target = pick(3);
          for (let k = 0; k < 3; k++)
            add(0.09 + k * 0.228, hz, k, k === target ? 1 - 0.85 * spread : 1);
          answer = "NOTE " + (target + 1);
          break;
        case "Echo": {
          const ratio = 1 + spread * 0.35;
          for (let k = 0; k < 2; k++) {
            add(0.08 + 0.33 * k, hz, k);
            add(0.21 + 0.33 * k, hz * (k && target ? 1 / ratio : ratio), k);
          }
          answer = target ? "DIFFERENT" : "SAME";
          break;
        }
        case "Bend": {
          target = pick(4);
          const low = hz * (1 - 0.56 * spread),
            high = hz * (1 + 0.56 * spread);
          const [start, mid, end] = [
            [low, hz, high],
            [high, hz, low],
            [low, high, low],
            [high, low, high],
          ][target];
          add(0.22, start, 0, 1, [mid * shift, end * shift]);
          answer = ["RISING", "FALLING", "UP THEN DOWN", "DOWN THEN UP"][
            target
          ];
          break;
        }
        case "Reverse":
          target = pick(4);
          add(0.1, hz);
          answer = ["LEFT", "UP", "RIGHT", "DOWN"][target];
          break;
        case "Thumbs":
          target = pick(3);
          add(0.38, [360, 520, 760][target]);
          answer = ["LEFT", "RIGHT", "BOTH"][target];
          break;
        case "Freeze":
          target = Number(w.rng() < spread);
          this.total += target;
          add(0.38, target ? 770 : 200);
          answer = this.total + " TAPS";
          break;
        case "Missing":
          target = Number(
            n === 1 || (j + 0.5) / n < 0.34 || (j + 0.5) / n > 0.63,
          );
          if (target) add(0.5, 490);
          answer = "BACK IN TIME";
          break;
        case "Coincide":
          target = j === n - 1 && !this.events.length ? 3 : 1 + pick(3);
          if (target === 3) this.total++;
          if (target & 1) add(0.4, 660);
          answer = this.total + " MATCHES";
          break;
        default:
          this.total += target;
          add(0.4, target ? 690 + spread * 470 : 202);
          answer = this.total + " BELLS";
      }
      this.turns.push({ tones, target, answer });
    }
  }
  step() {
    while (this.events[this.next]?.at <= this.t) {
      const e = this.events[this.next++],
        k = this.w.events.length;
      this.cue(this.balls[0]);
      if (k < this.w.events.length)
        Object.assign(this.w.events[k], {
          hz: e.hz,
          gain: e.gain,
          ...(e.sweep ? { sweep: e.sweep } : {}),
        });
    }
    const { answer, target } = this.turn;
    this.label = this.over
      ? this.task === "Thumbs"
        ? "NICE WORK"
        : answer
      : this.quiz && this.f > 0.73
        ? answer
        : this.task === "Thumbs" && this.f > 0.38
          ? answer
          : this.task === "Missing" && !target
            ? "KEEP THE BEAT"
            : prompts[this.task];
    if (this.over) this.w.finish(this.label);
  }
  paint(g: Pen) {
    const { tones, target } = this.turn,
      task = this.task,
      f = this.f;
    const reveal = f > 0.73 || this.over,
      flash = f > 0.38 && f < 0.83 && !this.over;
    const col =
      task === "Softest" || task === "Missing"
        ? violet
        : task === "Bend"
          ? rose
          : task === "Echo" || task === "Reverse"
            ? mint
            : task === "Coincide" || task === "Bells"
              ? cyan
              : gold;
    const e = tones.filter((e) => e.at <= this.t).at(-1),
      pulse = e ? max(0, 1 - (this.t - e.at) / 0.29) : 0;
    if (task === "Thumbs") {
      for (let i = 0; i < 2; i++) {
        const active = flash && (target === 2 || target === i);
        g.fillStyle = active ? (i ? gold : cyan) : "#263343";
        g.beginPath();
        g.roundRect(i ? 16 : -275, -171, 259, 342, 31);
        g.fill();
        text(
          g,
          i ? 146 : -146,
          0,
          i ? "R" : "L",
          active ? "#131322" : "white",
          80,
        );
      }
    } else if (["Freeze", "Bells", "Coincide"].includes(task)) {
      for (let j = 0; j < 7; j++)
        ring(g, 0, 0, 112 + j * 22 + 16 * pulse, col + "59", 2);
      if (this.over) text(g, 0, 0, String(this.total), col, 68);
      else if (task === "Freeze" && flash) {
        if (target) ring(g, 0, 0, 110, gold, 11);
        else
          for (const d of [-1, 1])
            line(g, -100, 100 * d, 100, -100 * d, rose, 12);
      } else if (task === "Coincide" && flash && target & 2)
        disk(g, 0, 0, 56, col);
      else if (task === "Bells") text(g, 0, 0, "?", "white", 56);
    } else if (task === "Missing") {
      if (!target) text(g, 0, 0, "?", col, 86);
      else {
        for (const x of [-211, 211]) ring(g, x, 0, 47, gold, 5);
        disk(g, 211 * sin((this.beat * T) / 2), 0, 34, col);
      }
    } else if (task === "Reverse") {
      g.save();
      g.rotate((T * (target + (reveal ? 2 : 0))) / 4);
      const ink = reveal ? gold : mint;
      ring(g, 0, 0, 210, ink + "55", 5);
      line(g, -115, 0, 116, 0, ink, 20);
      for (const d of [-1, 1]) line(g, 110, 0, 18, d * 95, ink, 20);
      g.restore();
    } else {
      const n = task === "Softest" ? 3 : task === "Bend" ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 176,
          y =
            task === "Pitch" && reveal
              ? 68 * (target ? 1 : -1) * (i ? -1 : 1)
              : -40;
        const hot =
          !reveal && e?.slot === i
            ? pulse
            : reveal && target === i && task === "Softest"
              ? 1
              : 0;
        for (let j = 0; j < 5; j++) ring(g, x, y, 55 + 8 * j, col + "66", 2);
        disk(g, x, y, 51 + hot * 10, hot ? col : "#21283c");
        text(
          g,
          x,
          y,
          task === "Echo"
            ? i
              ? "B"
              : "A"
            : task === "Bend"
              ? "?"
              : String(i + 1),
          hot ? "#171529" : "white",
          36,
        );
      }
      if (reveal && task === "Bend") {
        const t = tones[0],
          a = [t.hz, ...t.sweep!],
          mid = (max(...a) + min(...a)) / 2;
        for (let j = 0; j < 2; j++)
          line(
            g,
            -240 + 240 * j,
            158 - (a[j] - mid) * 0.35,
            j * 240,
            158 - (a[j + 1] - mid) * 0.35,
            gold,
            7,
          );
      } else
        for (let j = 0; j < 43; j++) {
          const h =
            (0.4 + 0.6 * cos(j * 0.35 + this.t * 9) ** 2) * (20 + pulse * 50);
          line(g, -252 + 12 * j, 165 - h, -252 + 12 * j, 165 + h, col, 6);
        }
    }
    if (!this.c.hud) {
      if (task === "Reverse" || task === "Missing") {
        line(g, -216, 243, 216, 243, "#324154", 6);
        line(
          g,
          -216,
          243,
          -216 + 432 * min(1, this.t / this.span),
          243,
          col,
          6,
        );
      }
      text(g, 0, 302, this.label, col, 27);
      if (this.quiz)
        text(
          g,
          0,
          -279,
          "ROUND " + (floor(this.beat) + 1) + " / " + this.turns.length,
          "white",
          22,
        );
    }
  }
}
