import { extraRoutes } from "./extraRoutes";
import type { World } from "../core";
import { answers } from "../variation";
import { paintFlag, paths, options, fruitColor } from "./quiz";
import {
  System,
  type Pen,
  hue,
  sin,
  cos,
  PI,
  T,
  min,
  max,
  floor,
  disk,
  line,
  ring,
  text,
} from "./system";

const flags = [
  ["FRANCE", "#002395", "#ffffff", "#ed2939"],
  ["ITALY", "#009246", "#ffffff", "#ce2b37"],
  ["BELGIUM", "#111111", "#fdda24", "#ef3340"],
  ["IRELAND", "#169b62", "#ffffff", "#ff883e"],
  ["ROMANIA", "#002b7f", "#fcd116", "#ce1126"],
  ["MALI", "#14b53a", "#fcd116", "#ce1126"],
];
// Two odd vertices. Only the upper endpoint is among the three offered starts.
export const branchPath = [
  [1, 0],
  [2, 0],
  [2, 1],
  [2, 2],
  [1, 2],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 2],
  [-1, 3],
  [0, 3],
  [1, 3],
  [1, 2],
  [0, 2],
  [-1, 2],
].map(([x, y]) => [(x - 0.5) * 133, (y - 1.5) * 133]);
export const elbowPath = [
  [2, 3],
  [2, 2],
  [2, 1],
  [2, 0],
  [3, 0],
  [3, 1],
  [3, 2],
  [3, 3],
  [2, 3],
  [1, 3],
  [0, 3],
  [0, 2],
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
].map(([x, y]) => [(x - 1.5) * 133, (y - 1.5) * 133]);
// The two degree-three junctions are the start and end. The two
// alternative starts at indices 8 and 11 both have even degree.
export const ladderPath = [
  [2, 2],
  [1, 2],
  [0, 2],
  [0, 3],
  [1, 3],
  [1, 2],
  [1, 1],
  [1, 0],
  [0, 0],
  [0, 1],
  [1, 1],
  [2, 1],
  [2, 0],
  [3, 0],
  [3, 1],
  [3, 2],
  [2, 2],
  [2, 1],
  [3, 1],
].map(([x, y]) => [(x - 1.5) * 141, (y - 1.5) * 141]);
// Only the first of the three labeled vertices has odd degree.
export const hookPath = [
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 2],
  [0, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 3],
  [3, 2],
  [2, 2],
  [2, 1],
  [2, 0],
  [1, 0],
  [1, 1],
  [2, 1],
  [3, 1],
  [3, 0],
  [2, 0],
].map(([x, y]) => [(x - 1.5) * 154, (y - 1.5) * 154]);
// The square and lower rectangle meet through one bridge.
export const bridgePath = [
  [1, 1],
  [1, 0],
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 2],
  [0, 2],
  [0, 3],
  [1, 3],
  [1, 2],
  [2, 2],
  [3, 2],
  [3, 3],
  [2, 3],
  [1, 3],
].map(([x, y]) => [(x - 1.5) * 154, (y - 1.5) * 154]);
export const courtyardPath = [
  [0, 1],
  [0, 2],
  [1, 2],
  [2, 2],
  [2, 1],
  [2, 0],
  [3, 0],
  [3, 1],
  [3, 2],
  [3, 3],
  [2, 3],
  [1, 3],
  [1, 2],
  [1, 1],
  [1, 0],
  [0, 0],
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
].map(([x, y]) => [(x - 1.5) * 154, (y - 1.5) * 154]);
export const cornersPath = [
  [2, 0],
  [2, 1],
  [3, 1],
  [3, 0],
  [2, 0],
  [1, 0],
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 2],
  [1, 3],
  [0, 3],
  [0, 2],
].map(([x, y]) => [(x - 1.5) * 154, (y - 1.5) * 154]);
// Euler trail for the stepped outline. Only the left junction is offered
// as an odd-degree start; the other odd vertex is the top inside corner.
export const steppedPath = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 3],
  [3, 2],
  [2, 2],
  [2, 1],
  [2, 0],
  [1, 0],
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 0],
].map(([x, y]) => [(x - 1.5) * 154, (y - 1.5) * 154]);
const house = [
  [-173, 217],
  [173, -81],
  [-173, -81],
  [0, -235],
  [173, -81],
  [173, 217],
  [-173, 217],
  [-173, -81],
  [173, 217],
];
const pieces = [
  [0, 1, 2, 4],
  [0, 3, 4, 5],
  [0, 1, 4, 5],
];
// Four-column masks, distinct under all four quarter turns.
const octominoes = [
  [0, 1, 4, 5, 8, 9, 10, 11],
  [2, 3, 6, 9, 10, 12, 13, 14],
  [1, 2, 4, 5, 6, 8, 9, 10],
];
const nonominoes = [
  [1, 2, 5, 8, 9, 10, 13, 14, 15],
  [1, 5, 6, 8, 9, 10, 13, 14, 15],
  [1, 4, 5, 6, 7, 8, 9, 12, 13],
];
const decominoes = [
  [1, 2, 5, 6, 7, 8, 9, 10, 11, 12],
  [1, 6, 10, 11, 12, 15, 17, 20, 21, 22],
  [1, 6, 10, 11, 12, 13, 15, 16, 21, 22],
];
const undecinoes = [
  [1, 2, 3, 7, 8, 11, 12, 16, 17, 20, 21],
  [1, 2, 3, 7, 8, 12, 16, 17, 18, 21, 22],
  [1, 2, 3, 8, 11, 12, 13, 16, 17, 20, 21],
];
const fruits = ["APPLE", "ORANGE", "PEAR"];
const unit = (v: number) => min(1, max(0, v));
const ease = (v: number) => (1 - cos(PI * unit(v))) / 2;

export class Puzzle extends System {
  hideBodies = true;
  noise: number[] = [];
  dust: number[][] = [];
  beat = -1;
  constructor(w: World) {
    super(w);
    this.noise = Array.from({ length: Math.max(100, this.c.tiles ** 2) }, () =>
      w.rng(),
    );
    if (this.kind === "gasket" && !this.c.cut_levels) {
      let x = 0,
        y = 0;
      for (let i = 0; i < this.c.rings * 2000; i++) {
        const a = (floor(w.rng() * 3) * T) / 3;
        x = (x + 323 * sin(a)) / 2;
        y = (y - 323 * cos(a)) / 2;
        this.dust.push([x, y + 48]);
      }
    }
    this.step();
  }
  get join() {
    return this.finite ? ease((this.progress - 0.56) * 3) : 0;
  }
  get finalRound() {
    return this.cycle >= this.c.rounds - 1;
  }
  get transitX() {
    const phase = (min(0.999999, this.progress) * this.c.rounds) % 1;
    return -308 * (1 - ease(phase / 0.67)) + 61 * ease((phase - 0.78) / 0.2);
  }
  get coverage() {
    // Intersection of equal discs, expressed as a fraction of the solar area.
    const d = min(1, Math.abs(this.transitX) / 308);
    return Math.round((200 * (Math.acos(d) - d * Math.sqrt(1 - d * d))) / PI);
  }
  get regroupTiles() {
    return (
      this.kind === "tile_count" &&
      this.c.count_mode === "Compare" &&
      (this.c.tile_layout === "Wide left" ||
        this.c.tile_layout === "Columns" ||
        this.c.tile_layout === "Wide strip" ||
        this.c.tile_layout === "Right strip") &&
      !this.c.equal_groups
    );
  }
  get timedComparison() {
    return (
      this.regroupTiles ||
      (this.kind === "contrast" &&
        ["Pink stripes", "Coral stripes"].includes(this.c.contrast_mode)) ||
      (this.kind === "size_trick" && this.c.size_layout === "Stacked")
    );
  }
  get groups() {
    if (
      this.c.equal_groups &&
      this.c.tile_layout === "Equal squares" &&
      this.c.tie_rows
    )
      return [5 * this.c.tie_rows, 5 * this.c.tie_rows];
    if (this.c.equal_groups)
      return this.c.tile_layout === "Equal squares"
        ? [this.c.tiles, this.c.tiles]
        : [28, 28];
    const base = min(
      this.regroupTiles && this.c.left_columns && this.c.right_columns
        ? 23
        : 19,
      this.c.tiles + 1,
    );
    const leftWins = this.regroupTiles
      ? (this.c.seed + floor(this.cycle)) % 2 === 0
      : this.pick % 2 === 1;
    return leftWins ? [base + 1, base] : [base, base + 1];
  }
  get startLetter() {
    if (
      extraRoutes[this.c.stroke_layout] ||
      this.c.stroke_layout === "Courtyard" ||
      this.c.stroke_layout === "Hook" ||
      this.c.stroke_layout === "Bridge" ||
      this.c.stroke_layout === "Corners" ||
      this.c.stroke_layout === "Stepped"
    )
      return (this.c.seed + floor(this.cycle)) % 3;
    if (this.c.stroke_layout === "Ladder" && this.c.variation !== "Dynamic")
      return 1;
    return this.pick % 3;
  }
  get fit() {
    if (["Eight", "Nine", "Ten", "Eleven"].includes(this.c.fit_motion)) {
      const masks =
        this.c.fit_motion === "Eleven"
          ? undecinoes
          : this.c.fit_motion === "Ten"
            ? decominoes
            : this.c.fit_motion === "Nine"
              ? nonominoes
              : octominoes;
      const round = floor(this.cycle);
      const target = (floor(this.c.seed / 3) + round + 2) % 3;
      return {
        target,
        candidates: [0, 1, 2].map(
          (i) => masks[(this.c.seed + round + i - target + 3) % 3],
        ),
      };
    }
    if (this.c.fit_motion !== "Slide") {
      const pieces =
        this.c.fit_motion === "Seven"
          ? [
              [0, 1, 2, 3, 4, 5, 7],
              [0, 1, 2, 3, 5, 6, 8],
              [0, 1, 3, 4, 5, 7, 8],
              [0, 1, 2, 3, 4, 6, 7],
              [0, 1, 2, 4, 6, 7, 8],
            ]
          : [
              [1, 2, 3, 4, 5, 7],
              [0, 1, 3, 4, 5, 6],
              [0, 2, 3, 4, 5, 7],
              [0, 1, 2, 3, 6, 7],
              [0, 1, 2, 4, 7, 8],
            ];
      const target = this.pick % 3;
      const shape = (this.c.seed + floor(this.cycle)) % pieces.length;
      return {
        target,
        candidates: [0, 1, 2].map(
          (i) => pieces[(shape + ((i - target + 3) % 3)) % pieces.length],
        ),
      };
    }
    return this.cards.length
      ? options(this.cards[floor(this.cycle)], this.c.seed + floor(this.cycle))
      : { target: this.pick % 3, candidates: pieces };
  }
  lit(j: number) {
    return (
      this.noise[(j + floor(this.cycle) * 17) % this.c.tiles ** 2] <
      (this.kind === "memory" ? 0.5 : 0.24)
    );
  }
  get cutPhase() {
    return (
      this.c.cut_levels * min(1, this.progress / (0.89 + 0.025 * this.variant))
    );
  }
  get plotted() {
    return floor(this.dust.length * unit(0.02 + this.progress * this.c.speed));
  }
  resolve() {
    const c = this.c,
      k = this.kind,
      m = c.tiles,
      w = this.w;
    if (k === "gasket") {
      if (c.cut_levels) {
        const level = min(c.cut_levels, 1 + floor(this.cutPhase));
        if (this.label !== "LEVEL " + level) {
          this.label = "LEVEL " + level;
          this.cue(this.balls[0], level * 2, true);
        }
        if (this.cutPhase >= c.cut_levels)
          w.finish(3 ** c.cut_levels + " TRIANGLES");
        return;
      }
      if (this.plotted === this.dust.length) w.finish(this.plotted + " POINTS");
      return;
    }
    if (k === "orrery" || k === "pair") {
      if (this.join === 1)
        w.finish(k === "orrery" ? "PLANETS ALIGNED" : c.arms + " PAIRS UNITED");
      return;
    }
    if (!this.finalRound || this.phase < (this.timedComparison ? 0.8 : 0.92))
      return;
    const index = this.pick % (m * m);
    switch (k) {
      case "one_line":
        if (
          c.stroke_layout === "Ladder" ||
          c.stroke_layout === "Hook" ||
          c.stroke_layout === "Bridge" ||
          extraRoutes[c.stroke_layout] ||
          c.stroke_layout === "Courtyard" ||
          c.stroke_layout === "Corners" ||
          c.stroke_layout === "Stepped"
        ) {
          const path =
            extraRoutes[c.stroke_layout]?.path ??
            (c.stroke_layout === "Courtyard"
              ? courtyardPath
              : c.stroke_layout === "Corners"
                ? cornersPath
                : c.stroke_layout === "Stepped"
                  ? steppedPath
                  : c.stroke_layout === "Bridge"
                    ? bridgePath
                    : c.stroke_layout === "Hook"
                      ? hookPath
                      : ladderPath);
          w.finish(
            "ABC"[this.startLetter] + " / " + (path.length - 1) + " EDGES",
          );
          break;
        }
        w.finish(
          c.stroke_layout === "Branch" || c.stroke_layout === "Elbow"
            ? "ABC"[this.startLetter] +
                (c.stroke_layout === "Elbow" ? " / 15 EDGES" : " / 14 EDGES")
            : "PATH COMPLETE",
        );
        break;
      case "fit":
        w.finish("SLOT " + "ABC"[this.fit.target]);
        break;
      case "contrast":
        w.finish(
          ["Pink stripes", "Coral stripes"].includes(c.contrast_mode)
            ? "SAME COLOUR"
            : "SAME SHADE",
        );
        break;
      case "parallel":
        w.finish("PARALLEL LINES");
        break;
      case "size_trick":
        w.finish("SAME SIZE");
        break;
      case "memory":
        w.finish(
          "ROW " + (1 + floor(index / m)) + "  COLUMN " + (1 + (index % m)),
        );
        break;
      case "tile_count":
        if (c.equal_groups || c.count_mode === "Compare") {
          const [a, b] = this.groups;
          w.finish(
            a === b
              ? "A TIE  " + a + " / " + b
              : (a > b ? "A" : "B") + " WINS  " + a + " / " + b,
          );
          break;
        }
        w.finish(
          Array.from({ length: m * m }, (_, j) => this.lit(j)).filter(Boolean)
            .length + " LIGHTS",
        );
        break;
      case "flag":
        w.finish(answers(c).at(-1) ?? flags[this.pick % flags.length][0]);
        break;
      case "mosaic":
        w.finish(this.cards.at(-1) ?? "PICTURE REVEALED");
        break;
      case "landscape":
        w.finish("SCENE REVEALED");
        break;
      case "snow":
        w.finish(c.arms + " BRANCHES");
        break;
      case "eclipse":
        if (c.transit) {
          if (this.transitX > 0 && this.coverage === 75)
            w.finish("TRANSIT  75% COVERED");
        } else w.finish("TOTAL ECLIPSE");
        break;
    }
  }
  get phase() {
    // Keep the comparison reveals on the uncompressed round clock.
    if (this.timedComparison)
      return (min(this.progress, 0.999999) * this.c.rounds) % 1;
    return this.cycle % 1;
  }
  get pick() {
    return floor(this.noise[0] * 10000) + floor(this.cycle);
  }
  step() {
    if (this.finite && !this.w.result) this.resolve();
    const beat = floor(this.cycle * 8);
    const b = this.balls[0];
    b.x = -255 + 510 * this.phase;
    b.y = 275;
    if (beat !== this.beat) {
      this.beat = beat;
      if (this.w.tick)
        this.cue(b, [0, 4, 7, 12, 9, 7, 4, 12][beat % 8], beat % 8 === 7);
    }
  }
  paint(g: Pen, p: string[]) {
    const k = this.kind,
      f = this.phase,
      q = ease((f - 0.48) * 3),
      c = this.c,
      m = c.tiles,
      s = 520 / m,
      r = c.radius;
    this.label = "ROUND " + (1 + floor(this.cycle)) + " / " + c.rounds;
    if (k === "one_line") {
      const custom = extraRoutes[c.stroke_layout],
        courtyard = c.stroke_layout === "Courtyard",
        corners = c.stroke_layout === "Corners",
        stepped =
          !!custom || courtyard || corners || c.stroke_layout === "Stepped",
        hook = c.stroke_layout === "Hook",
        bridge = c.stroke_layout === "Bridge",
        ladder = c.stroke_layout === "Ladder",
        elbow = c.stroke_layout === "Elbow",
        branch =
          c.stroke_layout === "Branch" ||
          elbow ||
          ladder ||
          hook ||
          bridge ||
          stepped,
        path = custom
          ? custom.path
          : courtyard
            ? courtyardPath
            : corners
              ? cornersPath
              : stepped
                ? steppedPath
                : bridge
                  ? bridgePath
                  : hook
                    ? hookPath
                    : ladder
                      ? ladderPath
                      : elbow
                        ? elbowPath
                        : branch
                          ? branchPath
                          : (paths[this.cards[floor(this.cycle)]] ?? house),
        edges = path.length - 1,
        v =
          edges *
          (hook || ladder || bridge || stepped
            ? unit((f - 0.31) / 0.58)
            : unit((f - 0.2) / 0.68)),
        flip =
          bridge ||
          stepped ||
          hook ||
          (ladder && c.variation !== "Dynamic") ||
          this.pick % 2
            ? 1
            : -1;
      const ink = custom
        ? custom.ink
        : courtyard
          ? "#ffcd49"
          : corners
            ? "#ff5288"
            : stepped
              ? "#be75f7"
              : bridge
                ? "#51adff"
                : hook
                  ? "#52ffa2"
                  : ladder
                    ? "#c4ff48"
                    : branch
                      ? "#ff54cb"
                      : p[0];
      const marker = custom
        ? custom.marker
        : courtyard
          ? "#46efd4"
          : corners
            ? "#88ff42"
            : stepped
              ? "#ffdc5b"
              : bridge
                ? "#ff5288"
                : hook
                  ? "#be62ff"
                  : ladder
                    ? "#50b4ff"
                    : "#bdff46";
      const labels = custom
        ? custom.labels
        : courtyard
          ? [0, 6, 11]
          : corners
            ? [0, 1, 11]
            : stepped
              ? [0, 5, 4]
              : bridge
                ? [0, 12, 6]
                : hook
                  ? [0, 13, 1]
                  : ladder
                    ? [0, 8, 11]
                    : elbow
                      ? [0, 13, 10]
                      : [0, 2, 13];
      g.save();
      g.scale(flip, 1);
      for (let i = 0; i < edges; i++) {
        const [x, y] = path[i],
          [u, w] = path[i + 1],
          t = unit(v - i);
        line(g, x, y, u, w, "#526082", 6);
        if (t > 0) line(g, x, y, x + (u - x) * t, y + (w - y) * t, ink, 7);
        if (v >= i && v < i + 1)
          disk(
            g,
            x + (u - x) * t,
            y + (w - y) * t,
            r + 7,
            hook || ladder || bridge || stepped ? ink : "white",
          );
      }
      for (const [x, y] of path)
        disk(g, x, y, r, hook || ladder || bridge || stepped ? "white" : p[1]);
      if (branch)
        for (const [j, index] of labels.entries()) {
          const [x, y] = path[index];
          const active = !v || j === 0;
          disk(g, x, y, 30, active ? marker : "#3e4659");

          g.save();
          g.scale(flip, 1);
          text(
            g,
            x * flip,
            y,
            "ABC"[(this.startLetter + j) % 3],
            "#101320",
            26,
          );
          g.restore();
        }
      g.restore();
      text(
        g,
        0,
        -292,
        v === edges
          ? edges + " / " + edges + "   COMPLETE"
          : branch
            ? "START AT A, B OR C?"
            : "ONE LINE   •   NO RETRACING",
      );
    } else if (
      k === "fit" &&
      ["Eight", "Nine", "Ten", "Eleven"].includes(c.fit_motion)
    ) {
      const { target, candidates } = this.fit;
      const nine = c.fit_motion === "Nine",
        ten = c.fit_motion === "Ten",
        eleven = c.fit_motion === "Eleven";
      const cols = ten || eleven ? 5 : 4,
        cellSize = ten || eleven ? 30 : 36;
      const pieceColor = eleven
          ? "#ff5765"
          : ten
            ? "#e64aff"
            : nine
              ? "#5276ff"
              : "#49ffce",
        accent = eleven
          ? "#64ee92"
          : ten
            ? "#e8ff4b"
            : nine
              ? "#ff6565"
              : "#ef6aff";
      const drawPiece = (cells: number[], color: string) => {
        const xs = cells.map((cell) => cell % cols),
          ys = cells.map((cell) => floor(cell / cols));
        const cx = (1 + min(...xs) + max(...xs)) / 2;
        const cy = (1 + min(...ys) + max(...ys)) / 2;
        g.fillStyle = color;
        for (const cell of cells)
          g.fillRect(
            ((cell % cols) - cx) * cellSize + 1,
            (floor(cell / cols) - cy) * cellSize + 1,
            cellSize - 2,
            cellSize - 2,
          );
      };
      const drop = ease((f - 0.68) / 0.2);
      candidates.forEach((cells, i) => {
        g.save();
        g.translate((i - 1) * 198, 135);
        drawPiece(cells, "#314156");
        text(g, 0, 105, "ABC"[i], accent, 32);
        g.restore();
      });
      const turns = unit(f / 0.66) * 5;
      const angle =
        ((floor(turns) + ease(((turns % 1) - 0.54) / 0.46) - 1) * PI) / 2;
      g.save();
      g.translate((target - 1) * 198 * drop, -108 + 243 * drop);
      g.rotate(angle);
      const scale = 1.44 - 0.44 * drop;
      g.scale(scale, scale);
      drawPiece(candidates[target], pieceColor);
      g.restore();
      text(
        g,
        0,
        -280,
        drop === 1 ? "EXACT FIT" : "WHICH SLOT FITS?",
        drop === 1 ? accent : "white",
        32,
      );
      line(g, -270, 291, 270, 291, "#314156", 5);
      line(g, -270, 291, -270 + 540 * unit(f / 0.88), 291, pieceColor, 5);
    } else if (k === "fit") {
      const { target, candidates } = this.fit;
      const piece = (i: number, x: number, y: number, col: string) => {
        for (const cell of candidates[i]) {
          g.fillStyle = col;
          g.fillRect(
            x + 40 * (cell % 3) - 58,
            y + 40 * floor(cell / 3) - (this.cards.length ? 58 : 38),
            36,
            36,
          );
        }
      };
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 188;
        g.fillStyle = p[1] + "5c";
        g.fillRect(x - 80, 73, 160, 137);
        piece(i, x, 140, c.background);
        text(g, x, 248, "ABC"[i]);
      }
      g.save();
      g.translate(
        (target - 1) * 188 * ease((f - 0.51) * 4),
        -155 + 295 * ease((f - 0.65) * 4),
      );
      if (c.fit_motion !== "Slide") {
        const quarter = unit(f / 0.58) * 4;
        g.rotate(((floor(quarter) + ease((quarter % 1) * 2)) * PI) / 2);
        const scale = 1.4 - 0.4 * ease((f - 0.58) * 4);
        g.scale(scale, scale);
      }
      piece(
        target,
        0,
        0,
        c.fit_motion === "Seven"
          ? "#adff49"
          : c.fit_motion === "Turn"
            ? "#ffb449"
            : p[0],
      );
      g.restore();
      text(g, 0, -263, f > 0.9 ? "FIT   " + "ABC"[target] : "WHICH SLOT?");
    } else if (
      k === "contrast" &&
      (c.contrast_mode === "Stripes" ||
        ["Pink stripes", "Coral stripes"].includes(c.contrast_mode))
    ) {
      const pink = ["Pink stripes", "Coral stripes"].includes(c.contrast_mode);
      const color =
        c.contrast_mode === "Coral stripes"
          ? "#ff754d"
          : c.cyan_panels
            ? "#44f3f5"
            : pink
              ? "#ff50cc"
              : hue(105 + this.variant * 64, 60);
      const merge = pink ? ease((f - 0.64) / 0.11) : q;
      const stripes = pink ? 14 : 12;
      const width = 504 / stripes;
      const frequency = pink ? 2 + this.variant * 0.2 : 4;
      const slide = sin(f * frequency * T) * c.stroke * 0.7 * (1 - merge);
      for (const side of [-1, 1]) {
        const y = side * 154;
        for (let j = 0; j < stripes; j++) {
          const v = side < 0 ? (j % 2 ? 247 : 215) : j % 2 ? 48 : 12;
          const value = Math.round(v + (146 - v) * merge);
          g.fillStyle = "rgb(" + [value, value, value + 5].join(",") + ")";
          g.fillRect(-252 + j * width, y - 139, width + 1, 278);
        }
      }
      g.fillStyle = color;
      for (const side of [-1, 1])
        g.fillRect(
          slide - 67,
          side * (154 + (c.separate_panels ? 80 : -154) * merge) - 67,
          134,
          134,
        );
      text(g, 0, -326, merge === 1 ? "RGB MATCH" : "WHICH IS DARKER?");
    } else if (
      k === "tile_count" &&
      (c.count_mode === "Compare" || c.equal_groups)
    ) {
      const numbers = this.groups;
      const equalSquares = c.equal_groups && c.tile_layout === "Equal squares";
      const timed = this.regroupTiles || equalSquares;
      const columns = timed && c.tile_layout === "Columns";
      const regroup = timed ? ease((f - 0.34) / 0.26) : q;
      const strip = c.tile_layout === "Wide strip" && timed;
      const rightStrip = c.tile_layout === "Right strip" && timed;
      const colors = rightStrip
        ? ["#ff8866", "#46f096"]
        : strip
          ? ["#ff66ce", "#dbfc46"]
          : equalSquares
            ? ["#625aff", "#ff814f"]
            : columns
              ? ["#4affec", "#ff59e2"]
              : timed
                ? ["#69ff4b", "#6660ff"]
                : c.equal_groups
                  ? ["#ffdc54", "#48f4f2"]
                  : ["#ff5b86", "#9afa50"];
      const showCounts = timed ? f >= 0.8 : q === 1;
      for (const [side, n] of numbers.entries()) {
        const x = side ? 151 : -151;
        const col = colors[side];
        const square = Math.ceil(Math.sqrt(n));
        let cols, pitch;
        if (equalSquares) {
          cols = side ? c.tie_rows || 4 : 5;
          pitch = c.tie_rows ? min(43, 253 / cols) : side ? 51 : 40;
        } else if (rightStrip) {
          cols = side ? 7 : 5;
          pitch = side ? 34 : 47;
        } else if (strip) {
          cols = side ? 3 : 7;
          pitch = side ? 56 : 34;
        } else if (columns) {
          cols = side ? 2 : 3;
          pitch = min(70, 294 / Math.ceil(n / cols));
        } else if (timed) {
          cols = side ? 5 : square;
          pitch = 240 / cols;
        } else if (c.equal_groups) {
          cols = side ? 7 : 4;
          pitch = side ? 33 : 41;
        } else {
          cols = side ? square : 5;
          pitch = side ? 226 / cols : 42;
        }
        const override = side ? c.right_columns : c.left_columns;
        if (timed && override) {
          cols = override;
          pitch = min(252 / cols, 300 / Math.ceil(n / cols));
        }
        const centerRow = timed
          ? (Math.ceil(n / 5) - 1) / 2
          : c.equal_groups
            ? 2.5
            : 1;
        const size =
          (pitch - (timed ? 3 : 5)) * (1 - regroup) +
          (timed ? 40 : 37) * regroup;
        g.fillStyle = col;
        for (let j = 0; j < n; j++) {
          const u = x + ((j % cols) - (cols - 1) / 2) * pitch;
          const v = (floor(j / cols) - (Math.ceil(n / cols) - 1) / 2) * pitch;
          const endX = x + ((j % 5) - 2) * 43;
          const endY = (floor(j / 5) - centerRow) * 43;
          g.fillRect(
            u +
              (endX - u) * regroup -
              size / 2 +
              (equalSquares && side
                ? 13 * sin(PI * regroup) * sin(j * 2.3)
                : 0),
            v +
              (endY - v) * regroup -
              size / 2 +
              (equalSquares && side ? 9 * sin(PI * regroup) * cos(j * 1.7) : 0),
            size,
            size,
          );
        }
        text(g, x, -190, "AB"[side], col, 34);
        text(g, x, 210, showCounts ? String(n) : "?", col, 39);
      }
      text(g, 0, -268, "WHICH HAS MORE?");
    } else if (k === "size_trick" && c.size_layout === "Stacked") {
      const portrait = c.height / c.width >= 1.5;
      if (!c.caption)
        text(
          g,
          0,
          portrait ? -410 : -314,
          "WHICH IS BIGGER?",
          "white",
          portrait ? 34 : 23,
        );
      const orbit = portrait ? 128 : 103;
      const radius = portrait ? 57 : 46;
      const reveal = ease((f - 0.64) / 0.11);
      const angle = this.variant * PI + this.t * (0.44 + 0.12 * this.variant);
      for (const sign of [-1, 1]) {
        const y = portrait ? sign * 175 - 35 : sign * 150;
        // Limit the larger neighbors to half a chord to avoid overlap.
        const neighbor =
          sign < 0
            ? min(orbit * 0.375, orbit * sin(PI / c.arms) - 1)
            : orbit * 0.133;
        if (reveal < 1) {
          for (let i = 0; i < c.arms; i++) {
            const theta = (T * i) / c.arms + sign * angle;
            disk(
              g,
              orbit * sin(theta),
              y + orbit * cos(theta),
              neighbor * (1 - reveal),
              "#9caab2",
            );
          }
        }
        disk(g, 0, y, radius, "#6751ff");
        if (reveal > 0) ring(g, 0, y, radius, "white", 4 * reveal);
      }
      if (reveal > 0.75)
        text(g, 0, portrait ? 305 : 260, "RADIUS = " + radius, "#ff995e", 25);
      const bar = portrait ? 343 : 300;
      line(g, -270, bar, 270, bar, "#34354b", 4);
      line(g, -270, bar, -270 + 540 * unit(f / 0.8), bar, "#6751ff", 5);
      this.label = f >= 0.8 ? "SAME SIZE" : "COMPARE THE CENTERS";
      return;
    } else if (k === "contrast" || k === "size_trick") {
      const shade = k === "contrast";
      const radius = 39 + this.variant * 10;
      for (const sign of [-1, 1]) {
        const x = sign * 151;
        if (shade) {
          g.fillStyle =
            sign * (this.variant < 0 ? -1 : 1) < 0 ? "#070707" : "#fafafa";
          g.fillRect(x - 150, -150 + sign * q * c.stroke * 1.35, 300, 300);
        } else
          for (let i = 0; i < c.arms; i++) {
            const u = (T * i) / c.arms + this.t * 0.2 + this.variant * PI;
            disk(
              g,
              x + 108 * sin(u),
              108 * cos(u),
              max(1, (1 - q) * (sign > 0 ? min(41, 265 / c.arms) : 13)),
              p[1],
            );
          }
        disk(g, x, 0, radius, shade ? "#888888" : p[0]);
      }
      if (q > 0) {
        if (shade) line(g, -151, 0, -151 + 302 * q, 0, "#888888", 56);
        else
          for (const y of [-radius, radius])
            line(g, -218, y, -218 + 436 * q, y, "white", 2);
      }
      text(
        g,
        0,
        -265,
        q > 0.98
          ? "IDENTICAL"
          : shade
            ? "WHICH IS LIGHTER?"
            : "WHICH IS BIGGER?",
      );
    } else if (k === "parallel" && c.radial_gauge) {
      g.save();
      g.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        const angle = (PI * i) / 5,
          x = 295 * cos(angle),
          y = 295 * sin(angle);
        line(g, -x, -y, x, y, "rgba(216,239,245," + 0.7 * (1 - q) + ")", 3);
      }
      for (const y of [-84, 84]) line(g, -252, y, 252, y, "#4fe9ef", 10);
      if (q > 0) {
        const x = 235 * (2 * q - 1);
        line(g, x, -84, x, 84, "#f353be", 9);
        text(g, 0, 279, "FIXED DISTANCE", "#f353be", 24);
      }
      text(g, 0, -306, "DO THE LINES BEND?");
      g.restore();
    } else if (k === "parallel") {
      g.save();
      g.beginPath();
      g.rect(-280, -216, 560, 432);
      g.clip();
      const d = 432 / c.rows;
      for (let j = 0; j < c.rows; j++)
        for (let i = -1; i <= Math.ceil(560 / d); i++) {
          g.fillStyle = (i + j) % 2 ? "#111627" : "#fafafa";
          g.fillRect(
            -280 + i * d + (j % 2) * d * (0.5 + 0.24 * this.variant) * (1 - q),
            j * d - 216,
            d + 0.5,
            d,
          );
        }
      for (let j = 1; j < c.rows; j++)
        line(
          g,
          -280,
          j * d - 216,
          280,
          j * d - 216,
          q > 0.95 ? p[0] : "#888888",
          3,
        );
      g.restore();
      text(g, 0, -260, q > 0.95 ? "ALL PARALLEL" : "ARE THE LINES TILTED?");
    } else if (k === "tile_count" || k === "memory") {
      const memory = k === "memory",
        index = this.pick % (m * m);
      let total = 0;
      for (let j = 0; j < m * m; j++) {
        const x = ((j % m) + 0.5) * s - 260,
          y = (floor(j / m) + 0.5) * s - 260,
          lit = this.lit(j);
        const on = memory && f > 0.42 && j === index ? !lit : lit;
        if (on) total++;
        g.fillStyle =
          memory && f > 0.31 && f <= 0.42 ? "#34405a" : on ? p[0] : "#26304a";
        g.fillRect(x - 0.42 * s, y - 0.42 * s, 0.84 * s, 0.84 * s);
        if (!memory && on && q > j / (m * m))
          text(g, x, y, String(total), c.background, s * 0.34);
        if (memory && j === index && f > 0.82)
          ring(g, x, y, s * 0.62, "#ffb051", 4);
      }
      text(
        g,
        0,
        -293,
        memory
          ? f < 0.32
            ? "REMEMBER"
            : "WHAT CHANGED?"
          : q === 1
            ? total + " LIGHTS"
            : "COUNT THE LIGHTS",
      );
    } else if (k === "flag" && this.cards.length) {
      paintFlag(g, c, this.cards[floor(this.cycle)], floor(this.cycle), f);
    } else if (k === "flag") {
      const flag = flags[this.pick % flags.length];
      for (let j = 0; j < 3; j++) {
        g.fillStyle = flag[j + 1];
        g.fillRect(-264 + 176 * j, -176, 176, 352);
      }
      for (let i = 0; i < m; i++) {
        const height = 352 * (1 - ease((f - 0.52 * this.noise[i]) / 0.31));
        g.fillStyle = i % 2 ? "#253456" : "#334267";
        g.fillRect(
          -264 + (i * 528) / m,
          i % 2 ? -176 : 176 - height,
          528 / m + 0.2,
          height,
        );
      }
      text(g, 0, 230, q === 1 ? flag[0] : "NAME THE FLAG", "white", 30);
    } else if (k === "landscape" || k === "mosaic") {
      this.picture(g, p);
    } else if (k === "pair") {
      for (let j = 0; j < c.arms; j++) {
        const a = (T * j) / c.arms + this.t * (0.3 + 0.55 * this.variant),
          age = this.join * 0.65 + (1 - this.join) * ((f + j / c.arms) % 1),
          col = p[j % p.length];
        g.save();
        g.rotate(a);
        g.translate(185, 0);
        const d = 100 * (1 - ease(age / 0.65));
        if (age < 0.65)
          for (const sign of [-1, 1]) {
            line(
              g,
              d * sign,
              d * 0.55 * sign,
              1.25 * d * sign,
              d * 0.55 * sign,
              col + "66",
              r,
            );
            disk(g, d * sign, d * 0.55 * sign, r + 2, col);
          }
        else {
          const t = (age - 0.65) / 0.35;
          disk(g, 0, 0, 2 * r * (1 - t), "white");
          for (let i = 0; i < 10; i++)
            disk(
              g,
              68 * t * cos((i * T) / 10),
              68 * t * sin((i * T) / 10),
              4 * (1 - t),
              col,
            );
        }
        g.restore();
      }
    } else if (k === "gasket" && c.cut_levels) {
      const phase = this.cutPhase;
      function draw(x: number, y: number, h: number, depth: number) {
        const width = h / Math.sqrt(3);
        if (depth === 0) {
          g.moveTo(x, y);
          g.lineTo(x + width, y + h);
          g.lineTo(x - width, y + h);
          g.closePath();
        }
        if (depth >= phase) return;
        const ratio = ease(min(1, (phase - depth) * (1 + c.speed * 0.3)));
        const cy = y + (h * 2) / 3;
        g.moveTo(x - (width * ratio) / 2, cy - (h * ratio) / 6);
        g.lineTo(x + (width * ratio) / 2, cy - (h * ratio) / 6);
        g.lineTo(x, cy + (h * ratio) / 3);
        g.closePath();
        if (depth + 1 < phase) {
          draw(x, y, h / 2, depth + 1);
          draw(x - width / 2, y + h / 2, h / 2, depth + 1);
          draw(x + width / 2, y + h / 2, h / 2, depth + 1);
        }
      }
      g.beginPath();
      draw(0, -279, 540, 0);
      g.fillStyle = hue(184 + (162 * phase) / c.cut_levels);
      g.fill("evenodd");
    } else if (k === "gasket") {
      const n = this.plotted;
      this.label = n + " POINTS";
      g.rotate(0.12 * sin(this.a));
      for (let i = 0; i < n; i++) {
        const [x, y] = this.dust[i];
        g.fillStyle = y < -28 ? p[0] : x < 0 ? p[1] : p[2];
        g.fillRect(x, y, 2.4, 2.4);
      }
    } else if (k === "orrery") {
      this.label = c.arms + " ORBITS";
      disk(g, 0, 0, 28, "#ffce58");
      ring(g, 0, 0, 35, "#ffcb7466", 5);
      for (let i = 0; i < c.arms; i++) {
        const raw = (this.a * 4) / (i + 1) ** 1.3 + T * this.noise[i],
          target =
            T *
            Math.ceil(
              ((this.c.duration * 0.9 * c.speed * 4) / (i + 1) ** 1.3 +
                T * this.noise[i]) /
                T,
            ),
          a = raw + (target - raw) * this.join,
          d = 56 + (225 * (i + 1)) / c.arms;
        g.save();
        g.rotate(-0.37);
        g.strokeStyle = "#ffffff33";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(0, 0, d, d * 0.63, 0, 0, T);
        g.stroke();
        const x = d * cos(a),
          y = 0.63 * d * sin(a);
        disk(g, x, y, r + 2, p[i % p.length]);
        disk(
          g,
          x + 2 * r * cos(this.a * 5 + i),
          y + 2 * r * sin(this.a * 5 + i),
          r * 0.34,
          "white",
        );
        g.restore();
      }
    } else if (k === "eclipse") {
      const total = this.finite && this.finalRound;
      const x = c.transit
          ? this.transitX
          : 520 *
            cos((total ? 0.5 * ease(f / 0.92) : f) * PI) *
            (this.variant < 0 ? -1 : 1),
        corona = Math.exp(-0.0007 * x * x);
      for (let j = 0; j < 120; j++) {
        const a = (T * j) / 120 + this.t * 0.1,
          d = 162 + (18 + 102 * corona) * (0.55 + 0.45 * sin(a * c.arms));
        line(
          g,
          145 * cos(a),
          145 * sin(a),
          d * cos(a),
          d * sin(a),
          "#ffb248aa",
          4,
        );
      }
      disk(g, 0, 0, 154, "#ffdf76");
      ring(g, 0, 0, 154, "white", 4);
      disk(
        g,
        x,
        c.transit ? 0 : 45 * this.variant * (total ? 1 - ease(f / 0.92) : 1),
        c.transit ? 154 : total ? 155 : 151,
        c.background,
      );
      if (c.transit) {
        if (corona > 0.01) {
          disk(g, 154, 0, 25 * corona, "#ffb45580");
          disk(g, 154, 0, 10 * corona, "white");
        }
        text(
          g,
          0,
          306,
          x === 0 ? "TOTALITY" : this.coverage + "% COVERED",
          "#fff4d9",
          27,
        );
      }
    } else if (k === "snow" && c.crystal_style === "Stellar") {
      this.stellar(g);
      return;
    } else if (k === "snow") {
      g.save();
      g.rotate((0.17 + 0.32 * this.variant) * this.t);
      for (let j = 0; j < c.arms; j++) {
        g.rotate(T / c.arms);
        const length = 295 * ease(f * 1.14);
        line(g, 0, 0, 0, length, "white", 5);
        for (let h = 1; h <= c.rings; h++) {
          const y = (249 * h) / (c.rings + 1),
            branch = min(94 * (1 - y / 315), max(0, (length - y) * 0.81));
          if (!branch) continue;
          for (const sign of [-1, 1]) {
            line(g, 0, y, sign * branch, y + branch, p[h % p.length], 4);
            disk(g, sign * branch, y + branch, 4, "white");
          }
        }
      }
      g.restore();
    }
    line(g, -255, 275, 255, 275, "#ffffff22", 3);
    disk(g, this.balls[0].x, 275, 5, p[0]);
  }
  private stellar(g: Pen) {
    const { arms, rings } = this.c;
    const ice = "#54bcff",
      ivory = "#fff4d9";
    const sky = g.createLinearGradient(0, -640, 0, 640);
    sky.addColorStop(0, "#11122e");
    sky.addColorStop(1, "#20375a");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    function star(x: number, y: number, r: number, color: string) {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const d = i % 2 ? r * 0.34 : r;
        g.lineTo(x + d * cos((T * i) / 8), y + d * sin((T * i) / 8));
      }
      g.closePath();
      g.fillStyle = color;
      g.fill();
    }
    for (let i = 0; i < 48; i++) {
      const x = 900 * (this.noise[2 * i] - 0.5),
        y = 1260 * (this.noise[2 * i + 1] - 0.5);
      star(x, y, 3 + 2 * sin(i + 2 * this.t), ivory);
    }
    g.save();
    g.rotate((0.075 + 0.035 * this.variant) * this.t);
    const reach = 32 + 270 * ease((this.phase - 0.045) / 0.8);
    for (let arm = 0; arm < arms; arm++) {
      g.rotate(T / arms);
      line(g, 0, 0, 0, -reach, ice, 11);
      for (let j = 0; j < rings; j++) {
        const y = 38 + (214 * j) / max(1, rings - 1);
        if (reach <= y) break;
        // Each tier only forks after the spine reaches it. The last
        // few tiers taper so the star tips stay inside the outline.
        const span =
          min(102, 40 + y * 0.53, 303 - y) * (1 + 0.07 * this.variant);
        const grown = ease((reach - y) / min(84, 300 - y));
        for (const side of [-1, 1]) {
          const dx = side * span,
            dy = -span * 0.53;
          line(g, 0, -y, dx * grown, -y + dy * grown, ivory, 6);
          for (const fraction of [0.36, 0.66]) {
            const bud = unit((grown - fraction) * 3);
            if (!bud) continue;
            const x = dx * fraction,
              h = -y + dy * fraction;
            line(g, x, h, x, h - 22 * bud, ice, 4);
            line(g, x, h, x + side * 17 * bud, h + 9 * bud, ice, 4);
          }
          if (grown > 0.72)
            star(
              dx * grown,
              -y + dy * grown,
              14 * ease((grown - 0.72) / 0.28),
              ice,
            );
        }
      }
    }
    g.beginPath();
    for (let i = 0; i < 6; i++)
      g.lineTo(40 * sin((T * i) / 6), 40 * cos((T * i) / 6));
    g.closePath();
    g.fillStyle = ivory;
    g.fill();
    g.restore();
  }
  picture(g: Pen, p: string[]) {
    const f = this.phase,
      m = this.c.tiles,
      s = 500 / m,
      fruit = this.pick % 3;
    g.save();
    g.beginPath();
    if (this.kind === "landscape") {
      for (let j = 0; j < this.c.count; j++) {
        const x = 432 * (this.noise[j] - 0.5),
          y = 404 * (this.noise[(j + 37) % 100] - 0.5),
          r = unit((f - (0.5 * j) / this.c.count) * 2.8) * 130;
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, T);
      }
      g.clip();
      const sky = g.createLinearGradient(0, -240, 0, 220);
      sky.addColorStop(0, "#6558bf");
      sky.addColorStop(0.6, "#ff9880");
      sky.addColorStop(1, "#242c64");
      g.fillStyle = sky;
      g.fillRect(-280, -240, 560, 480);
      const sun = 63 + 120 * this.variant;
      disk(g, sun, -78, 84 - 21 * this.variant, "#fff3ab");
      for (let j = 0; j < 3; j++) {
        g.fillStyle = ["#b45787", "#6d467f", "#19254e"][j];
        g.beginPath();
        g.moveTo(-280, 72);
        for (let x = -280; x <= 280; x += 5)
          g.lineTo(
            x,
            -44 +
              j * 40 +
              35 * sin((0.018 + this.variant * 0.012) * x + j * 2) +
              14 * cos(0.045 * x + 3 * j),
          );
        g.lineTo(280, 72);
        g.fill();
      }
      for (let i = 0; i < 22; i++) {
        const x = sun + 23 * cos(this.t * 3 + i),
          d = 54 - 2 * i;
        line(g, x - d, 78 + i * 6, x + d, 78 + i * 6, "#ffe3acaa", 3);
      }
    } else {
      for (let j = 0; j < m * m; j++) {
        const x = ((j % m) + 0.5) * s - 250,
          y = (floor(j / m) + 0.5) * s - 250;
        const u = ease((f - this.noise[j] * 0.55) * 3.6);
        if (!u) continue;
        const body =
          fruit === 0
            ? ((Math.abs(x) - 52) / 127) ** 2 + ((y - 30) / 159) ** 2 < 1
            : fruit === 1
              ? x * x + (y - 25) ** 2 < 172 ** 2
              : (x / (128 + y * 0.32)) ** 2 + ((y - 20) / 185) ** 2 < 1;
        const leaf =
          ((x - 66) / 70) ** 2 + ((y + 173 + x * 0.25) / 33) ** 2 < 1;
        g.fillStyle = this.cards.length
          ? fruitColor(this.cards[floor(this.cycle)], x, y)
          : leaf
            ? "#50daa0"
            : body
              ? x < -40 && y < 0
                ? "#ffffffaa"
                : ["#ff4965", "#ffab34", "#bdea6e"][fruit]
              : "#22314b";
        g.fillRect(
          x - s * 0.46 + (1 - u) * (j % 2 ? 46 : -46),
          y - s * 0.46,
          s * 0.92 * u,
          s * 0.92 * u,
        );
      }
      text(
        g,
        0,
        -280,
        f > 0.88
          ? (this.cards[floor(this.cycle)] ?? fruits[fruit])
          : "GUESS THE FRUIT",
        p[0],
        27,
      );
    }
    g.restore();
  }
}
