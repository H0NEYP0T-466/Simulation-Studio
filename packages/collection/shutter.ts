import { System, type Pen, disk, ring, line, hue, min, max } from "./system";

// Parallel rays have equal path length from a common wavefront to the
// focus. In dish coordinates the vertex is y=280 and the focus is y=130.
const vertex = 280,
  focal = 150,
  focus = vertex - focal,
  source = -290,
  mask = -190;
const distance = vertex - source + focal;
const dish = (x: number) => vertex - (x * x) / (4 * focal);

export class ShutterDish extends System {
  hideBodies = true;
  tilt = 0.105 + this.variant * 0.06;
  stages = [1, 21, 42, 122, this.c.count].map((count, i) => {
    const width = [1, 11, 11, 50, 100][i];
    const center = [-145, 145, 145, 145, 150][i];
    const openings = [center];
    if (i >= 2) openings.unshift(-center);
    const rays = Array.from({ length: count }, (_, j) => {
      const slot = j % openings.length;
      const n = Math.ceil((count - slot) / openings.length);
      const x =
        openings[slot] +
        width * ((2 * Math.floor(j / openings.length) + 1) / n - 1);
      return {
        x,
        y: dish(x),
        color: hue((x + 250) * 0.56, 55),
        width: (2 * width) / n + 0.3,
      };
    });
    return { width, openings, rays };
  });
  stage = -1;
  travel = 0;
  hits = 0;
  step() {
    const phase = min(0.999999, this.progress) * 5;
    const index = Math.floor(phase);
    if (index !== this.stage) {
      this.stage = index;
      this.travel = 0;
    }
    const { rays } = this.stages[index];
    const was = this.travel;
    this.travel =
      distance *
      min(
        1,
        ((phase - index) / 0.73) ** (1.4 / max(0.35, min(4, this.c.speed))),
      );
    const cos = Math.cos(this.tilt),
      sin = Math.sin(this.tilt);
    for (let j = 0; j < rays.length; j++) {
      const { x, y } = rays[j];
      const t = max(
        0,
        (this.travel - (y - source)) / (distance - (y - source)),
      );
      const u = x * (1 - t),
        v = t > 0 ? y + (focus - y) * t : source + this.travel;
      const b = this.balls[j % this.balls.length];
      b.x = u * cos - v * sin;
      b.y = u * sin + v * cos;
      if (
        was < distance &&
        this.travel >= distance &&
        Math.hypot(u, v - focus) < 1e-6
      ) {
        this.hits++;
        this.cue(b, 3 * index, true);
      }
    }
    this.label = "HITS  " + this.hits;
    if (this.hits === 186 + this.c.count) this.w.finish("ONE FOCUS");
  }
  paint(g: Pen) {
    const { width, openings, rays } = this.stages[max(0, this.stage)];
    g.save();
    g.rotate(this.tilt);
    g.lineCap = "butt";
    const spectrum = g.createLinearGradient(-250, 0, 250, 0);
    for (let i = 0; i <= 7; i++) spectrum.addColorStop(i / 7, hue(i * 40));
    g.globalAlpha = 0.08;
    g.fillStyle = spectrum;
    g.fillRect(-250, source, 500, min(mask - source, this.travel));
    for (const r of rays) {
      const { x, y, color } = r;
      const end = min(y, source + this.travel);
      g.globalAlpha = 0.45;
      line(g, x, source, x, end, color, r.width);
      if (end === y) {
        const remaining =
          1 - min(1, (this.travel - (y - source)) / (distance - (y - source)));
        g.beginPath();
        const left = x - r.width / 2,
          right = x + r.width / 2;
        g.moveTo(left, dish(left));
        g.lineTo(right, dish(right));
        g.lineTo(right * remaining, focus + (dish(right) - focus) * remaining);
        g.lineTo(left * remaining, focus + (dish(left) - focus) * remaining);
        g.closePath();
        g.fillStyle = color;
        g.fill();
      }
      g.globalAlpha = 1;
      if (end < y) disk(g, x, end, Math.min(4, r.width), color);
      else if (this.travel < distance) {
        const f = (distance - this.travel) / (distance - (y - source));
        disk(g, x * f, focus + (y - focus) * f, 2, color);
      }
    }
    const block = (a: number, b: number) =>
      line(
        g,
        a,
        mask,
        b,
        mask,
        this.travel < mask - source || this.stage === 0 ? "#667684" : "#ff3441",
        5,
      );
    let edge = -260;
    for (const x of openings) {
      block(edge, x - width);
      edge = x + width;
    }
    block(edge, 260);
    g.beginPath();
    g.moveTo(-265, dish(-265));
    g.quadraticCurveTo(0, 2 * vertex - dish(-265), 265, dish(265));
    g.lineWidth = 3;
    g.strokeStyle = "#50eeff";
    g.stroke();
    ring(g, 0, focus, 12, "#ffd153", 3);
    disk(g, 0, focus, this.travel === distance ? this.c.radius : 2, "#ffec9a");
    g.restore();
  }
}
