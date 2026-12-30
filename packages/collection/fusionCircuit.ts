import type { World } from "../core";
import {
  System,
  type Pen,
  PI,
  T,
  max,
  min,
  floor,
  cos,
  sin,
  disk,
  ring,
  line,
  text,
} from "./system";

const inks: Record<string, string> = {
  Mint: "#50e6c9",
  Pink: "#ff78b5",
  Sky: "#84c9ff",
  Peach: "#ffb679",
  Coral: "#ff8774",
  Gold: "#ffcf70",
  Aqua: "#74ceff",
  Lilac: "#d896ff",
  Lime: "#c5fa70",
  Ice: "#a5bfff",
  Rose: "#ff849a",
  Violet: "#b488ff",
  Cyan: "#65f1ff",
};
type Tally = { first: number; total: number };
const ease = (x: number) => (1 - cos(PI * min(1, max(0, x)))) / 2;

export class FusionCircuit extends System {
  hideBodies = true;
  teams = this.c.circuit_teams.toUpperCase().split(" ");
  colors = this.c.circuit_teams.split(" ").map((name) => inks[name]);
  layers: Tally[][] = [];
  stage = 0;
  offset: number;
  direction: number;
  constructor(w: World) {
    super(w);
    const { count, team_margin } = this.c;
    this.offset = w.rng() * T;
    this.direction = w.rng() < 0.5 ? 1 : -1;
    const extra = team_margin || 1 + floor(w.rng() * max(1, count / 5));
    const leaders = min(max(1, count - 1), floor(count / 2) + extra);
    const first = w.rng() < 0.5 ? leaders : count - leaders;
    let row = this.balls.map((b) => ({
      first: Number(b.id < first),
      total: 1,
    }));
    for (let i = row.length - 1; i > 0; i--) {
      const j = floor(w.rng() * (i + 1));
      [row[i], row[j]] = [row[j], row[i]];
    }
    this.layers.push(row);
    // Pair adjacent nodes, carrying a lone node into the next round.
    while (row.length > 1) {
      const next: Tally[] = [];
      for (let i = 0; i < row.length; i += 2) {
        const a = row[i],
          b = row[i + 1];
        next.push({
          first: a.first + (b?.first ?? 0),
          total: a.total + (b?.total ?? 0),
        });
      }
      this.layers.push(next);
      row = next;
    }
    this.step();
  }
  get beat() {
    return (
      min(1, max(0, (this.progress - 0.09) / 0.7)) * (this.layers.length - 1)
    );
  }
  get final() {
    return this.layers.at(-1)![0];
  }
  get winner() {
    return this.final.first * 2 > this.final.total ? 0 : 1;
  }
  step() {
    const stage = floor(this.beat),
      row = this.layers[stage],
      n = row.length;
    const phase = this.beat - stage;
    const f = ease((phase - 0.17) / 0.83);
    const path = this.c.circuit_path;
    const rotation =
      this.offset +
      this.direction * (this.beat * (path === "Orbit" ? 2.5 : 1.45));
    const next = Math.ceil(n / 2);
    const orbit = (size: number) =>
      size === 1 ? 0 : min(247, 135 + size * 14);
    for (const b of this.balls) {
      const i = b.id;
      b.vx = b.vy = 0;
      b.hidden = i >= n;
      if (b.hidden) {
        b.x = b.y = 0;
        continue;
      }
      const a = (T * i) / n;
      const turn = (T * floor(i / 2)) / next;
      const arc = a + (turn - a) * f + rotation;
      const pulse = sin(PI * phase);
      const lobe =
        path === "Knot" ? 2 : path === "Rush" ? 3 : path === "Wave" ? 4 : 0;
      const warp = lobe
        ? -0.2 * cos(lobe * arc + stage)
        : path === "Braid"
          ? 0.12 * (i % 2 ? 1 : -1)
          : -0.09;
      const r = (orbit(n) * (1 - f) + orbit(next) * f) * (1 + warp * pulse);
      b.x = r * cos(arc);
      b.y = r * sin(arc);
    }
    if (stage !== this.stage) {
      this.stage = stage;
      this.cue(this.balls[0], stage * 2, true);
    }
    this.label = "WHICH COLOR HAS MORE?";
    if (this.progress >= 0.81) {
      this.label =
        this.final.first * 2 === this.final.total
          ? "DRAW"
          : this.teams[this.winner] + " WINS";
      this.w.finish(this.label, true, this.balls[0]);
    }
  }
  pie(g: Pen, x: number, y: number, d: Tally, r: number, width: number) {
    const a = -PI / 2,
      end = a + (T * d.first) / d.total;
    if (d.first) ring(g, x, y, r, this.colors[0], width, a, end);
    if (d.total > d.first) ring(g, x, y, r, this.colors[1], width, end, a + T);
  }
  paint(g: Pen) {
    const [first, second] = this.colors;
    const row = this.layers[this.stage],
      n = row.length;
    const scale = this.c.radius / 10;
    text(g, 0, -319, this.teams.join("  VS  "), "#efefff", 21);
    if (this.progress >= 0.8) {
      const f = ease((this.progress - 0.8) / 0.065);
      const r = 58 + 117 * f;
      this.pie(g, 0, 0, this.final, r, 20 + 35 * f);
      for (let i = 0; i < this.final.total; i++) {
        const a = (T * i) / this.final.total - PI / 2;
        line(
          g,
          215 * cos(a),
          215 * sin(a),
          230 * cos(a),
          230 * sin(a),
          i < this.final.first ? first : second,
          2,
        );
      }
      if (f > 0.6) {
        text(g, 0, -35, this.teams[0] + " " + this.final.first, first, 28);
        text(
          g,
          0,
          35,
          this.teams[1] + " " + (this.final.total - this.final.first),
          second,
          28,
        );
      }
    } else {
      for (const r of [105, 176, 247]) ring(g, 0, 0, r, "#ffffff2b", 1.6);
      if (n > 1) text(g, 0, 0, n + " LEFT", "#fff", 20);
      for (let i = 0; i + 1 < n; i += 2) {
        const a = this.balls[i],
          b = this.balls[i + 1];
        line(g, a.x, a.y, b.x, b.y, "#ffffff58", 1.5);
      }
      for (let i = 0; i < n; i++) {
        const { x, y } = this.balls[i],
          d = row[i];
        if (d.total === 1) {
          const r = min(max(10, 25 * scale), 640 / n);
          disk(g, x, y, r, d.first ? first : second);
          disk(g, x - r * 0.2, y - r * 0.2, r * 0.16, "#fff");
        } else {
          const r = min(600 / n, max(16, (23 + 5 * this.stage) * scale));
          disk(g, x, y, r, "#0c1325");
          this.pie(g, x, y, d, r, r * 0.44);
          if (r >= 14)
            text(g, x, y, d.first + "/" + d.total, "#fff", min(17, r * 0.48));
        }
      }
    }
    if (!this.c.hud) text(g, 0, 319, this.label, "#ffdb74", 22);
  }
}
