import {
  System,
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
} from "./system";
import type { World } from "../core";
import { threadTeams, teamName } from "../variation";
import { orientation, endpoint, rebound, paintTeams } from "./threadArena";
const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
export class Challenge extends System {
  trackRadius(angle: number, lane: number) {
    const base = 150 + 124 * lane;
    if (this.c.race_track === "Diamond") {
      // Rounded diamond with a cusp at each axis and clearance between scaled lanes.
      return (
        (base * 1.12) /
        (abs(cos(angle)) ** 1.28 + abs(sin(angle)) ** 1.28) ** (1 / 1.28)
      );
    }
    return base + 23 * cos(angle * this.c.arms);
  }
  teams: string[] = [];
  anchors: number[][] = [];
  slots: number[] = [];
  laps: number[] = [];
  swaps: number[][] = [];
  marked: number;
  last = -1;
  lives: number[] = [];
  crossing = new Set<number>();
  constructor(w: World) {
    super(w);
    this.marked = floor(this.w.rng() * this.c.count);
    this.teams = threadTeams(this.c);
    this.hideBodies =
      this.teams.length > 0 ||
      (this.kind === "rhythm" && this.c.beat_shape === "Square") ||
      [
        "odd",
        "domino",
        "blink",
        "barcode",
        "breath",
        "shell_game",
        "alignment",
      ].includes(this.kind);
    this.slots = this.balls.map((b) => b.id);
    for (const b of this.balls) {
      b.vx = 0;
      b.vy = 0;
      b.lane = this.w.rng();
      this.lives.push(this.c.arms);
      if (this.teams.length) this.anchors.push(this.fan(b.id));
      if (this.kind === "thread") this.launch(b, this.finite ? 125 : 250);
    }
    for (let j = 0; j < this.c.rounds; j++) {
      const i = floor(this.w.rng() * this.c.count),
        other =
          (i + 1 + floor(this.w.rng() * (this.c.count - 1))) % this.c.count;
      this.swaps.push([i, other]);
    }
    if (this.kind === "odd") {
      // Keep the arrow location independent of the hidden body pool.
      const draw = this.arrowGrid
        ? (Math.imul(this.c.seed, 2654435761) >>> 0) / 4294967296
        : this.w.rng();
      this.marked = floor(draw * this.grid ** 2);
    }
    this.step();
  }
  get arrowGrid() {
    return this.c.odd_mode === "Arrows" || this.c.odd_mode === "Swing";
  }
  get oddRevealed() {
    return this.arrowGrid ? this.progress >= 0.8 : this.progress > 0.82;
  }
  get oddAnswer() {
    return (
      "ROW " +
      (floor(this.marked / this.grid) + 1) +
      "  COLUMN " +
      ((this.marked % this.grid) + 1)
    );
  }
  get grid() {
    if (this.arrowGrid || this.c.ring_rows) return this.c.rows;
    return this.c.odd_mode === "Dotted"
      ? 6
      : this.c.odd_mode === "Subtle"
        ? 5
        : this.c.tiles;
  }
  get lockPhase() {
    const delta = this.progress - 0.72 - this.variant * 0.17;
    return this.finite ? min(0, delta) : delta;
  }
  get fall() {
    return this.finite
      ? min(1, this.progress / 0.87) ** (1 / Math.sqrt(this.c.speed)) *
          (this.c.count + 1)
      : ((this.a * 0.23) % 1) * this.c.count;
  }
  get scan() {
    return this.finite
      ? min(0.99999, this.progress / 0.87) ** (1 / Math.sqrt(this.c.speed)) *
          this.c.count
      : this.a * 0.85 * this.c.count;
  }
  // The needle enters at the edge, half a bar before the first center.
  get readIndex() {
    return floor(this.scan - (this.c.bar_style === "Needle" ? 0.5 : 0));
  }
  get reveal() {
    return this.progress > 0.82 || this.progress < 0.13;
  }
  get phase() {
    return max(0, min(1, (this.progress - 0.13) / 0.69));
  }
  step() {
    const k = this.kind,
      c = this.c,
      n = c.count,
      a = this.a,
      q = this.progress;
    const cycles = this.phase * c.rounds,
      turn = min(c.rounds - 1, floor(cycles));
    const beat = floor(
      k === "barcode"
        ? this.readIndex
        : k === "domino"
          ? min(this.fall, n)
          : q * c.rounds,
    );
    if (this.last !== beat && this.w.tick) {
      this.last = beat;
      this.cue(
        this.balls[beat % n],
        floor(this.balls[beat % n].lane * 16),
        true,
      );
    }
    if (k === "shell_game") {
      this.slots = this.balls.map((b) => b.id);
      for (let j = 0; j < turn; j++) {
        const [x, y] = this.swaps[j];
        [this.slots[x], this.slots[y]] = [this.slots[y], this.slots[x]];
      }
    }
    for (const b of this.balls) {
      const i = b.id,
        f = (i + 0.5) / n,
        old = b.y;
      if (k === "orbit_race" || k === "lift" || k === "sprint") {
        const x = 535 * (f - 0.5),
          v =
            q * ((this.finite ? 1.08 : 0.92) + 0.36 * b.lane) +
            0.038 * (sin(q * c.speed * 12 + i) - sin(i));
        const progress = max(0, min(1, v));
        if (this.finite && k === "orbit_race") b.mark = String(i + 1);
        if (v >= 1 && this.w.winner === undefined) {
          this.w.winner = i;
          this.cue(b, 24, true);
        }
        if (k === "orbit_race") {
          this.laps[i] = max(this.laps[i] ?? 0, floor(3 * progress));
          const u = -PI / 2 + T * progress * 3,
            r = this.trackRadius(u, f);
          b.x = r * cos(u);
          b.y = r * sin(u);
        } else {
          b.x = x;
          b.y = (k === "sprint" ? 1 : -1) * 500 * (progress - 0.5);
          if (k === "sprint") b.y += sin(24 * a + i) * 3;
        }
        b.tint = i;
        if (this.w.winner !== undefined)
          this.label =
            "FIRST   " +
            (k === "sprint" && n === 12
              ? months[this.w.winner]
              : "#" + (1 + this.w.winner));
        else if (k === "orbit_race" && (n === 3 || n === 4))
          this.label =
            max(...this.laps) >= 2
              ? "FINAL LAP"
              : "LAP " + (1 + max(...this.laps)) + " / 3";
        else this.label = "FINISH   " + Math.round(q * 100) + "%";
      } else if (k === "thread") {
        if (b.hidden) continue;
        b.x += b.vx * dt * c.speed;
        b.y += b.vy * dt * c.speed;
        if (
          this.teams.length || c.arena_sides >= 3
            ? rebound(this, b)
            : this.contain(b)
        )
          this.cue(b);
      } else if (k === "domino") {
        const cols = Math.ceil(n / c.rows),
          row = floor(i / cols);
        b.x =
          540 *
          ((row % 2 ? cols - 1 - (i % cols) : i % cols) / max(1, cols - 1) -
            0.5);
        b.y =
          500 * (row / max(1, c.rows - 1) - 0.5) +
          this.variant * 17 * sin(i * 0.53);
        b.lane = min(1, max(0, (this.fall - i) * 0.65));
        this.label = min(n, floor(this.fall)) + " / " + n + " DOWN";
      } else if (k === "gold_star") {
        const u = T * f + cycles * (1.32 + this.variant * 0.49),
          r = 196 + 64 * sin(u * 3 + cycles);
        b.x = r * cos(u);
        b.y = r * sin(u);
        b.tint = this.reveal && i === this.marked ? 4 : 0;
        b.size = c.radius * (this.reveal && i === this.marked ? 1.8 : 1);
      } else if (k === "shell_game") {
        const [x, y] = this.swaps[turn],
          p = (1 - cos((cycles - turn) * PI)) * 0.5,
          sign = i === x ? 1 : i === y ? -1 : 0;
        const position =
          this.slots[i] + sign * (this.slots[y] - this.slots[x]) * p;
        b.x = 544 * ((position + 0.5) / n - 0.5);
        b.y = sign * 116 * sin(PI * p);
        this.label =
          q > 0.82
            ? (c.shell_style === "Cards" ? "QUEEN AT " : "CUP  ") +
              (1 +
                Math.round(
                  this.slots[
                    this.swaps[turn][0] === this.marked
                      ? y
                      : this.swaps[turn][1] === this.marked
                        ? x
                        : this.marked
                  ],
                ))
            : c.shell_style === "Cards"
              ? "TRACK THE QUEEN"
              : "TRACK THE GOLD";
      } else if (k === "rhythm") {
        b.x = 540 * (f - 0.5);
        b.y =
          157 -
          328 * abs(sin(a * 3 * (i === this.marked ? 1 + 0.14 * c.spread : 1)));
        if (b.y > 140 && old <= 140) this.cue(b, i * 3);
        b.tint = q > 0.82 && i === this.marked ? 3 : 0;
        this.label =
          q > 0.82 ? "LANE " + (this.marked + 1) : "WHICH BEAT DRIFTS?";
      } else if (k === "vault") {
        const u =
          -PI / 2 + T * this.lockPhase * c.rounds * (i + 1) * (i % 2 ? 1 : -1);
        const r = 80 + (205 * (i + 0.5)) / c.rings;
        b.hidden = i >= c.rings;
        b.x = min(305, r) * cos(u);
        b.y = min(305, r) * sin(u);
      } else {
        b.x = 233 * sin(T * (i + 1) * this.lockPhase * c.rounds);
        b.y = 490 * (f - 0.5);
        if (k === "alignment" && c.alignment_mode === "Signals") {
          const phase = (q - 0.38 - 0.06 * this.variant) * (c.rounds + i);
          b.x = 0;
          b.y = (f - 0.5) * 464;
          b.lane = cos(T * phase) > 0.52 ? 1 : 0;
          this.label = this.balls.every((p) => p.lane === 1)
            ? "PERFECT"
            : "CATCH " + n + " GREENS";
        } else if (k === "alignment" && c.alignment_mode === "Heart") {
          const phase = q - 0.78;
          b.x = 0;
          b.y = (i ? -1 : 1) * 139 * sin(T * phase * c.rounds);
          this.label = abs(b.y) < 9 ? "PERFECT" : "PAUSE";
        } else if (k === "alignment" && c.alignment_mode === "Bridge") {
          b.y = b.x * 0.78;
          b.x = 0;
          this.label = abs(b.y) < 10 ? "PERFECT" : "CONNECT THE TWO SIDES";
        } else if (k === "alignment" && c.alignment_mode === "Gold") {
          b.y = (f - 0.5) * 172;
          this.label = this.balls.every((p) => abs(p.x) < 30)
            ? "PERFECT"
            : "STOP AT CENTER";
        } else if (k === "alignment")
          this.label = this.balls.every((p) => abs(p.x) < 34)
            ? "LOCKED"
            : "PAUSE AT CENTER";
      }
    }
    if (k === "thread" && (!this.finite || this.w.tick)) this.cut();
    if (!this.finite || this.w.result) return;
    const w = this.w;
    if (k === "thread") {
      const survivors = this.balls.filter((b) => !b.hidden);
      const high = max(...survivors.map((b) => this.lives[b.id]));
      const best = survivors.filter((b) => this.lives[b.id] === high);
      if (survivors.length === 1 || w.closing) {
        if (best.length === 1) w.winner = best[0].id;
        w.finish(
          best.length === 1
            ? (this.teams.length
                ? teamName(this.teams[best[0].id]).toUpperCase()
                : "#" + (best[0].id + 1)) +
                " WINS  •  " +
                high +
                (high === 1 ? " THREAD" : " THREADS")
            : "DRAW  •  " + high + (high === 1 ? " THREAD" : " THREADS"),
        );
      }
    }
    if (w.winner !== undefined && k !== "thread") w.finish(this.label);
    if (k === "alignment" && c.alignment_mode === "Signals") {
      if (this.balls.every((b) => b.lane === 1)) w.finish("PERFECT");
      return;
    }
    if (k === "alignment" && c.alignment_mode === "Heart") {
      if (q >= 0.78) w.finish("PERFECT");
      return;
    }
    if (k === "vault" || k === "alignment") {
      if (
        k === "alignment" &&
        (c.alignment_mode === "Gold" || c.alignment_mode === "Bridge")
      ) {
        if (this.lockPhase === 0) w.finish("PERFECT");
        return;
      }
      this.label = "WAIT FOR THE LOCK";
      if (this.lockPhase === 0)
        w.finish(k === "vault" ? "VAULT OPEN" : "LOCKED");
    }
    if (k === "domino" && this.balls.at(-1)!.lane === 1)
      w.finish(n + " DOMINOES DOWN");
    if (k === "barcode") {
      this.label = "READING  " + (this.readIndex + 1) + " / " + n;
      if (this.scan >= n - 0.001)
        w.finish(n + (c.bar_style === "Needle" ? " NOTES" : " BARS READ"));
    }
    if (q > 0.82) {
      if (k === "rhythm" || k === "shell_game") w.finish(this.label);
      if (k === "gold_star")
        w.finish("GOLD LIGHT FOUND", true, this.balls[this.marked]);
    }
    if (k === "odd" && this.oddRevealed) w.finish(this.oddAnswer);
    if (k === "breath" || k === "blink") {
      this.label =
        (k === "blink" ? "COUNT BOTH EYES" : "BREATH") +
        "  " +
        min(c.rounds, 1 + floor(q * c.rounds)) +
        " / " +
        c.rounds;
      if (q >= 0.91) {
        let both = 0;
        for (let j = 0; j < c.rounds; j++) if (this.eye(j) === 2) both++;
        w.finish(
          k === "blink"
            ? both + " DOUBLE BLINKS"
            : c.rounds + " BREATHS COMPLETE",
        );
      }
    }
  }
  fan(id: number) {
    return Array.from(
      { length: this.c.arms },
      (_, j) => (T * id) / this.c.count + (j - (this.c.arms - 1) / 2) * 0.043,
    );
  }
  cut() {
    if (this.w.result) return;
    const alive = this.balls.filter((b) => !b.hidden);
    if (this.finite) for (const b of alive) b.mark = String(b.id + 1);
    this.label = alive.length + " REMAIN";
    if (alive.length <= 1) {
      if (!this.finite && this.w.tick % 360 === 0)
        this.balls.forEach((b) => {
          b.hidden = false;
          this.lives[b.id] = this.c.arms;
          if (this.teams.length) this.anchors[b.id] = this.fan(b.id);
          this.launch(b, 250);
        });
      return;
    }
    const next = new Set<number>();
    for (const b of alive) {
      const anchors = this.anchors[b.id] ?? [(T * b.id) / this.c.count];
      for (const o of alive) {
        if (b === o || (this.finite && o.hidden)) continue;
        const strand = anchors.findIndex((angle) => {
          const [ax, ay] = endpoint(
              this.c.arena_sides,
              angle,
              this.c.arena_turn,
            ),
            dx = ax - b.x,
            dy = ay - b.y;
          const f = max(
            0,
            min(
              1,
              ((o.x - b.x) * dx + (o.y - b.y) * dy) / (dx * dx + dy * dy || 1),
            ),
          );
          return hypot(o.x - b.x - f * dx, o.y - b.y - f * dy) <= this.c.radius;
        });
        if (strand < 0) continue;
        const id = b.id * 100 + o.id;
        next.add(id);
        if (this.crossing.has(id)) continue;
        if (this.teams.length) anchors.splice(strand, 1);
        this.cue(o, 10, true);
        if (--this.lives[b.id] <= 0) {
          b.hidden = true;
          break;
        }
      }
    }
    this.crossing = next;
  }
  eye(j: number) {
    return this.c.variation === "Dynamic"
      ? floor(this.balls[j % this.c.count].lane * 3)
      : (j * 7 + this.c.seed) % 3;
  }
  paint(g: Pen, p: string[]) {
    const c = this.c,
      k = this.kind,
      q = this.progress,
      n = c.count,
      a = this.a;
    if (this.teams.length)
      return paintTeams(g, this, this.teams, this.lives, this.anchors);
    if (k === "odd" && this.arrowGrid) {
      const swing = c.odd_mode === "Swing";
      const angle = swing ? -PI / 4 + 0.33 * sin(a * 1.75) : 0;
      const normal = swing ? "#48ff52" : "#fff34f";
      const accent = swing ? "#9472ff" : "#53eaff";
      const m = this.grid,
        s = 556 / m;
      for (let j = 0; j < m * m; j++) {
        const x = ((j % m) + 0.5 - m / 2) * s;
        const y = (floor(j / m) + 0.5 - m / 2) * s;
        const highlight = j === this.marked && this.oddRevealed;
        if (highlight) ring(g, x, y, s * 0.46, "white", 3);
        g.save();
        g.translate(x, y);
        const rotation =
          angle + (j === this.marked ? (swing ? PI / 4 : -PI / 4) : 0);
        if (rotation) g.rotate(rotation);
        g.fillStyle = highlight ? accent : normal;
        g.beginPath();
        g.moveTo(s * 0.32, 0);
        g.lineTo(-s * 0.25, s * 0.21);
        g.lineTo(-s * 0.25, -s * 0.21);
        g.closePath();
        g.fill();
        g.restore();
      }
      text(
        g,
        0,
        304,
        this.oddRevealed ? this.oddAnswer : "ONE IS TURNED",
        accent,
        22,
      );
      line(g, -278, 330, 278, 330, "#343b46", 4);
      line(g, -278, 330, -278 + 556 * min(1, q / 0.8), 330, normal, 4);
    } else if (k === "odd") {
      const m = this.grid,
        dotted = c.odd_mode === "Dotted",
        turned = c.odd_mode === "Turned",
        subtle = dotted || turned || c.odd_mode === "Subtle",
        s = 556 / m;
      for (let j = 0; j < m * m; j++) {
        if (dotted || (c.odd_mode === "Subtle" && c.center_dots))
          disk(
            g,
            ((j % m) + 0.5 - m / 2) * s,
            (floor(j / m) + 0.5 - m / 2) * s,
            5,
            "white",
          );
        const u = dotted
          ? -PI / 2 + (j === this.marked ? PI / 4 : 0)
          : c.odd_mode === "Subtle" || turned
            ? PI - (j === this.marked ? PI / 4 : 0)
            : 0.28 * sin(a) + this.variant * PI + (j === this.marked ? PI : 0);
        if (subtle && q > 0.82 && j === this.marked)
          ring(
            g,
            ((j % m) + 0.5 - m / 2) * s,
            (floor(j / m) + 0.5 - m / 2) * s,
            s * 0.47,
            turned ? "#ff66b6" : "white",
            4,
          );
        ring(
          g,
          ((j % m) + 0.5 - m / 2) * s,
          (floor(j / m) + 0.5 - m / 2) * s,
          s * 0.31,
          subtle
            ? q > 0.82 && j === this.marked
              ? dotted
                ? "#86ff52"
                : turned
                  ? "#ff66b6"
                  : "#ffe947"
              : dotted
                ? "#ff5278"
                : turned
                  ? "#4be1ef"
                  : "#eb58ee"
            : q > 0.82 && j === this.marked
              ? p[p.length - 1]
              : p[0],
          min(c.radius, s * 0.11),
          u + 0.47,
          u + T - 0.47,
        );
      }
      text(
        g,
        0,
        306,
        q > 0.82
          ? "ROW " +
              (floor(this.marked / m) + 1) +
              "    COLUMN " +
              ((this.marked % m) + 1)
          : subtle
            ? "ONE IS TURNED"
            : "FIND THE REVERSED RING",
      );
    } else if (k === "breath") {
      const cycle = (this.finite ? min(1, q / 0.91) : q) * T * c.rounds,
        phase = cycle + this.variant * 0.65 * (cos(cycle) - 1);
      const f = (1 - cos(phase)) * 0.5;
      for (let j = 0; j < c.arms; j++)
        ring(
          g,
          0,
          0,
          108 + f * 143 + 4 * j,
          p[j % p.length] + "82",
          c.radius / 2,
        );
      text(
        g,
        0,
        0,
        this.w.result ? "REST" : sin(phase) >= 0 ? "INHALE" : "EXHALE",
        p[0],
        32,
      );
    } else if (k === "blink") {
      const step = (this.finite ? min(1, q / 0.91) : q) * c.rounds,
        j = floor(step),
        f = step - j,
        side = this.w.result ? -1 : this.eye(j);
      disk(g, 0, 40, 191, p[4] ?? "#feeaca");
      for (const dir of [-1, 1]) {
        const on = side === 2 || side === (dir === 1 ? 1 : 0);
        const x = dir * 75;
        if (on && f > 0.78) line(g, x - 24, 28, x + 24, 28, "#191831", 13);
        else {
          disk(g, x, 28, 30, "#191831");
          disk(g, x - 7, 20, 9, "white");
        }
        line(g, x, -292, x, -174, p[1] + "60", 6);
        if (on) disk(g, x, -292 + f * 118, c.radius + 8, p[p.length - 1]);
      }
      ring(g, 0, 85, 49, "#191831", 10, 0.25, PI - 0.25);
      text(g, 0, 280, "BEAT  " + min(j + 1, c.rounds) + " / " + c.rounds);
    } else if (k === "thread") {
      if (c.arena_sides < 3) ring(g, 0, 0, 303, "#ffffff77");
      else
        for (let j = 0; j < c.arena_sides; j++) {
          const [x, y] = endpoint(
              c.arena_sides,
              (T * j) / c.arena_sides -
                orientation(c.arena_sides, c.arena_turn),
              c.arena_turn,
            ),
            [u, v] = endpoint(
              c.arena_sides,
              (T * (j + 1)) / c.arena_sides -
                orientation(c.arena_sides, c.arena_turn),
              c.arena_turn,
            );
          line(g, x, y, u, v, "#ffffff77", 3);
        }
    } else if (k === "orbit_race") {
      const lanes = n === 3 || n === 4;
      for (let i = 0; i < (lanes ? n : n + 1); i++) {
        g.beginPath();
        for (let j = 0; j <= 180; j++) {
          const u = (T * j) / 180,
            r = this.trackRadius(u, (lanes ? i + 0.5 : i) / n);
          g.lineTo(r * cos(u), r * sin(u));
        }
        if (lanes) {
          g.strokeStyle = p[i % p.length] + "24";
          g.lineWidth = 20;
          g.stroke();
        }
        g.strokeStyle = lanes ? p[i % p.length] + "9a" : "#ffffff44";
        g.lineWidth = lanes ? 3 : 1.5;
        g.stroke();
        if (lanes)
          for (let j = 0; j < 12; j++) {
            const u = (T * j) / 12 - PI / 2,
              r = this.trackRadius(u, (i + 0.5) / n);
            disk(
              g,
              r * cos(u),
              r * sin(u),
              j === 0 ? 6 : 4,
              j === 0 ? "white" : p[i % p.length],
            );
          }
      }
      line(g, 0, -115, 0, -304, "white", 5);
      if (lanes)
        for (let i = 0; i < n; i++) {
          const y = (i - (n - 1) / 2) * 34;
          text(g, -51, y, "#" + (i + 1), p[i % p.length], 20);
          for (let j = 0; j < 3; j++)
            disk(
              g,
              -8 + j * 29,
              y,
              9,
              j < this.laps[i] ? p[i % p.length] : "#344459",
            );
        }
    } else if (k === "sprint" || k === "lift") {
      const finish = k === "lift" ? -250 : 250;
      for (let j = 0; j < 40; j++)
        line(g, j * 14 - 280, finish, j * 14 - 274, finish, p[1], 6);
    }
    if (k === "vault") {
      for (let j = 0; j < c.rings; j++) {
        const u =
          -PI / 2 + T * this.lockPhase * c.rounds * (j + 1) * (j % 2 ? 1 : -1);
        ring(
          g,
          0,
          0,
          80 + (205 * (j + 0.5)) / c.rings,
          p[j % p.length],
          10,
          u + 0.15,
          u + T - 0.15,
        );
      }
      line(
        g,
        0,
        -303,
        0,
        -40,
        this.w.result ? "#ffdf75" : "white",
        this.w.result ? 9 : 2,
      );
    }
    if (k === "gold_star")
      text(g, 0, 301, q > 0.82 ? "THERE IT IS" : "FOLLOW THE GOLD LIGHT");
    for (const b of this.balls) {
      const { id: i, x, y } = b,
        col = p[i % p.length];
      if (k === "sprint" || k === "lift") {
        line(g, x, -249, x, 249, "#ffffff1c", min(32, 440 / n));
        if (n <= 15)
          text(
            g,
            x,
            y + (k === "lift" ? 29 : -26),
            k === "sprint" && n === 12 ? months[i] : String(i + 1),
            col,
            15,
          );
      } else if (k === "thread" && !b.hidden) {
        const u = (T * i) / n;
        for (let j = 0; j < this.lives[i]; j++)
          line(
            g,
            x,
            y,
            endpoint(c.arena_sides, u + j * 0.046, c.arena_turn)[0],
            endpoint(c.arena_sides, u + j * 0.046, c.arena_turn)[1],
            col,
            2,
          );
        disk(
          g,
          endpoint(c.arena_sides, u, c.arena_turn)[0],
          endpoint(c.arena_sides, u, c.arena_turn)[1],
          6,
          col,
        );
      } else if (k === "shell_game") {
        if (c.shell_style === "Cards") {
          const r = min(82, 232 / n);
          text(
            g,
            544 * ((i + 0.5) / n - 0.5),
            235,
            String(i + 1),
            "#ffcb53",
            29,
          );
          g.save();
          g.translate(x, y);
          g.beginPath();
          g.roundRect(-r, -1.42 * r, 2 * r, 2.84 * r, r * 0.14);
          g.fillStyle = this.reveal ? "#fff6de" : "#a274fb";
          g.fill();
          g.strokeStyle = "#fff6de";
          g.lineWidth = 7;
          g.stroke();
          if (this.reveal && i === this.marked) {
            text(g, -r * 0.66, -r, "Q", "#fa445d", r * 0.4);
            text(g, 0, 0, "♥", "#fa445d", r * 1.4);
          } else {
            g.rotate(this.reveal ? PI / 4 : 0.39);
            g.fillStyle = "#111328";
            g.fillRect(-r * 0.37, -r * 0.37, r * 0.74, r * 0.74);
            if (!this.reveal) {
              g.strokeStyle = "#ffcb53";
              g.strokeRect(-r * 0.37, -r * 0.37, r * 0.74, r * 0.74);
            }
          }
          g.restore();
          continue;
        }
        const r = min(50, 211 / n),
          lift = this.reveal ? 88 : 0;
        if (this.reveal && i === this.marked)
          disk(g, x, y, c.radius + 7, "#ffda6f");
        g.beginPath();
        g.moveTo(x - r, y + 30 - lift);
        g.lineTo(x - r * 0.65, y - 45 - lift);
        g.lineTo(x + r * 0.65, y - 45 - lift);
        g.lineTo(x + r, y + 30 - lift);
        g.closePath();
        g.fillStyle = p[1];
        g.fill();
        line(g, x - r, y + 30 - lift, x + r, y + 30 - lift, "white", 5);
      } else if (k === "domino") {
        const odd = floor(i / Math.ceil(n / c.rows)) % 2,
          angle = b.lane * 1.46;
        line(
          g,
          x,
          y + 17,
          x + (odd ? -1 : 1) * 37 * sin(angle),
          y + 17 - 41 * cos(angle),
          b.lane > 0.6 ? "#797a91" : col,
          c.radius * 1.5,
        );
      } else if (k === "alignment") {
        if (c.alignment_mode === "Signals") {
          const r = min(69, 200 / n);
          if (i === 0) {
            g.beginPath();
            g.roundRect(-r - 30, -252, 2 * r + 60, 504, r + 28);
            g.fillStyle = "#222e49";
            g.fill();
            g.strokeStyle = "#455875";
            g.lineWidth = 5;
            g.stroke();
          }
          disk(g, 0, y, r + 6, "#0b1220");
          disk(g, 0, y, r, b.lane ? "#19e891" : "#ff415c");
          disk(g, -r * 0.32, y - r * 0.38, r * 0.22, "#ffffff87");
          continue;
        }
        if (c.alignment_mode === "Heart") {
          if (i > 1) continue;
          g.save();
          g.translate(0, y);
          g.scale(i ? 1 : -1, 1);
          g.fillStyle = abs(y) < 9 ? "#68efbe" : i ? "#ff82bf" : "#ff3f62";
          g.beginPath();
          g.moveTo(0, -80);
          g.bezierCurveTo(93, -220, 242, -62, 113, 63);
          g.lineTo(0, 166);
          g.closePath();
          g.fill();
          g.restore();
          continue;
        }
        if (c.alignment_mode === "Bridge") {
          if (i) continue;
          for (const dx of [-300, 146]) {
            g.fillStyle = "#336f92";
            g.fillRect(dx, 0, 154, 235);
            g.fillStyle = "#fff6de";
            g.fillRect(dx, -13, 154, 26);
          }
          g.fillStyle = abs(y) < 10 ? "#45e29a" : "#ffbb32";
          g.fillRect(-146, y - 13, 292, 26);
          continue;
        }
        if (c.alignment_mode === "Gold") {
          const h = min(62, 132 / n);
          g.fillStyle = "#2e405f";
          g.fillRect(-273, y - h / 2, 546, h);
          g.fillStyle = "#23755c";
          g.fillRect(-30, y - h / 2, 60, h);
          line(g, 0, -172, 0, 172, "#fff6de", 3);
          const r = min(h * 0.4, c.radius + 10);
          disk(g, x, y, r, "#d6951a");
          ring(g, x, y, r, "#ffe584", 2);
          disk(g, x - r * 0.3, y - r * 0.38, r * 0.3, "#fff5ac");
          continue;
        }
        line(g, -270, y, 270, y, "#5d709466", min(38, 400 / n));
        line(g, 0, y - 14, 0, y + 14, p[0], 5);
        disk(g, x, y, c.radius + 3, abs(x) < 34 ? p[0] : p[p.length - 1]);
      } else if (k === "barcode") {
        const left = ((i + 0.5) / n - 0.5) * 552,
          active = this.readIndex % n === i;
        if (c.bar_style === "Needle") {
          const scan = this.scan % n,
            top = 132 - b.lane * 341,
            passed = i + 0.5 <= scan;
          line(
            g,
            left,
            194,
            left,
            top,
            passed ? "hsl(" + (42 + 104 * b.lane) + " 95% 65%)" : "#283147",
            min(22, 288 / n),
          );
          disk(g, left, top, min(10, 155 / n), passed ? "white" : "#8795a8");
          if (active) ring(g, left, top, min(22, 310 / n), "#ff58ae", 4);
          if (i === n - 1)
            line(
              g,
              (scan / n - 0.5) * 552,
              -240,
              (scan / n - 0.5) * 552,
              225,
              "white",
              4,
            );
          continue;
        }
        line(
          g,
          left,
          194,
          left,
          132 - b.lane * 341,
          active ? "white" : this.finite && i > this.scan ? "#485670" : col,
          min(38, 394 / n),
        );
        if (active) disk(g, left, 230, c.radius, p[0]);
      } else if (k === "rhythm") {
        const square = c.beat_shape === "Square";
        const tint = square
          ? this.progress > 0.82 && i === this.marked
            ? "#ff62cc"
            : "#60fbea"
          : col;
        line(g, x - 170 / n, 184, x + 170 / n, 184, tint, 6);
        if (square) {
          const size = min(c.radius * 1.5, 196 / n);
          g.strokeStyle = tint;
          g.lineWidth = 4;
          g.strokeRect(x - size, y - size, 2 * size, 2 * size);
          g.fillStyle = tint;
          g.fillRect(x - size * 0.55, y - size * 0.55, size * 1.1, size * 1.1);
          text(g, x, 235, String(i + 1), tint, 24);
        }
      }
    }
  }
}
