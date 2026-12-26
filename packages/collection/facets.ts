import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  cos,
  sin,
  hypot,
  sqrt,
  min,
  max,
  line,
  ring,
  disk,
  hue,
} from "./system";

const a = 290,
  b = 169,
  focus = sqrt(a * a - b * b);
function mirror(angle: number, half: number) {
  const x = b * cos(angle),
    y = a * sin(angle);
  const d = hypot(-b * sin(angle), a * cos(angle));
  return { x, y, half, tx: (-b * sin(angle)) / d, ty: (a * cos(angle)) / d };
}
type Mirror = ReturnType<typeof mirror>;

// All rays on a facet see the SAME tangent, even away from its center.
export function facetRay(m: Mirror, offset: number, color: string) {
  const u = m.x + m.tx * offset,
    v = m.y + m.ty * offset;
  const length = hypot(u, v + focus);
  const dx = u / length,
    dy = (v + focus) / length;
  const tangent = dx * m.tx + dy * m.ty;
  return {
    u,
    v,
    length,
    dx,
    dy,
    rx: 2 * tangent * m.tx - dx,
    ry: 2 * tangent * m.ty - dy,
    x: 0,
    y: -focus,
    color,
    bounced: false,
    hit: false,
  };
}
const bounds = [0, 0.17, 0.35, 0.55, 0.73, 1];
export class FlatFocus extends System {
  hideBodies = true;
  tilt = 0.19 + 0.14 * this.variant;
  stage = -1;
  mirrors: Mirror[] = [];
  rays: ReturnType<typeof facetRay>[] = [];
  constructor(w: World) {
    super(w);
    this.step();
  }
  loadStage(stage: number) {
    this.w.score = 0;
    this.stage = stage;
    const n = [1, 1, 5, 5, this.c.count][stage];
    const per = [1, 3, 5, 1, 1][stage];
    const arc = 1.43 * this.c.spread;
    this.mirrors = Array.from({ length: n }, (_, i) => {
      const angle =
        (n === 1 ? 0 : i / (n - 1) - 0.5) * arc + 0.11 * this.variant;
      return mirror(angle, n === 1 ? 36 : min(33, (134 * arc) / (n - 1)));
    });
    this.rays = this.mirrors.flatMap((m, i) =>
      Array.from({ length: per }, (_, j) => {
        const shift = per === 1 ? 0 : ((2 * j) / (per - 1) - 1) * m.half * 0.85;
        return facetRay(
          m,
          shift,
          hue((285 * (i * per + j)) / max(1, n * per - 1)),
        );
      }),
    );
  }
  step() {
    const p = this.progress;
    const stage =
      p < bounds[1]
        ? 0
        : p < bounds[2]
          ? 1
          : p < bounds[3]
            ? 2
            : p < bounds[4]
              ? 3
              : 4;
    if (stage !== this.stage) this.loadStage(stage);
    const q = (p - bounds[stage]) / (bounds[stage + 1] - bounds[stage]);
    const distance = min(1, q / (0.81 + 0.035 * this.variant)) * 2 * a;
    for (const [i, r] of this.rays.entries()) {
      const body = this.balls[i % this.balls.length];
      const extra = distance - r.length;
      if (extra >= 0 && !r.bounced) {
        r.bounced = true;
        body.x = r.u;
        body.y = r.v;
        this.cue(body, 2 + (i % 12));
      }
      r.x = extra < 0 ? r.dx * distance : r.u + r.rx * extra;
      r.y = extra < 0 ? -focus + r.dy * distance : r.v + r.ry * extra;
      body.x = r.x;
      body.y = r.y;
      if (!r.hit && r.bounced && hypot(r.x, r.y - focus) < 1e-5) {
        r.hit = true;
        this.cue(body, 12, true);
      }
    }
    this.label = "HITS " + this.w.score + " / " + this.rays.length;
    if (stage === 4 && this.w.score === this.rays.length)
      this.w.finish(this.w.score + " / " + this.rays.length + " FOCUSED");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, b, a, 0, 0, T);
    g.strokeStyle = "#3dceda";
    g.lineWidth = 2;
    g.stroke();
    const dense = this.rays.length > 50;
    for (const r of this.rays) {
      g.globalAlpha = dense ? 0.28 : 0.82;
      const lw = dense ? 1.4 : 2;
      if (r.bounced) {
        line(g, 0, -focus, r.u, r.v, r.color, lw);
        line(g, r.u, r.v, r.x, r.y, r.color, lw);
      } else line(g, 0, -focus, r.x, r.y, r.color, lw);
      g.globalAlpha = 1;
      if (!r.hit) disk(g, r.x, r.y, dense ? 1.8 : 3, r.color);
    }
    for (const { x, y, tx, ty, half } of this.mirrors)
      line(
        g,
        x - tx * half,
        y - ty * half,
        x + tx * half,
        y + ty * half,
        "#fffbe6",
        dense ? 4 : 6,
      );
    for (const s of [-1, 1]) ring(g, 0, s * focus, 10, "#ffdb78", 3);
    if (this.w.score) disk(g, 0, focus, 6, "white");
    g.restore();
  }
}
