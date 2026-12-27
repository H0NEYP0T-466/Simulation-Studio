import type { World } from "../core";
import { System, type Pen, disk, line, PI, min, max, sin, cos } from "./system";
const ease = (t: number) => {
  const u = min(1, max(0, t));
  return u * u * (3 - 2 * u);
};
export class ParallelParking extends System {
  hideBodies = true;
  readonly lane = -191 + this.w.rng() * 23;
  readonly approach = 145 + this.w.rng() * 27;
  readonly clearance = 7 + this.c.radius * 1.9;
  readonly length = 182;
  readonly width = 68;
  readonly straightening = 0.78 + 0.085 * Math.tanh((this.c.rounds - 4) / 4);
  angle = 0;
  parked = false;
  private reverse = false;
  get gap() {
    return this.length + this.clearance;
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.x = this.lane;
      b.y = b.id === 1 ? -this.gap : this.gap;
      b.vx = b.vy = 0;
    }
    this.step();
  }
  step() {
    const p = this.progress;
    const u = ease((p - 0.11) / (this.straightening - 0.11));
    const correction = ease(
      (p - this.straightening) / (0.91 - this.straightening),
    );
    const b = this.balls[0];
    b.x = this.lane + this.approach * (1 - u);
    b.y = 263 - 263 * u;
    this.angle = -0.61 * sin(PI * u);
    // Reverse in two arcs. Keep the nose away from the lower parked car until clear.
    b.x += 54 * sin(PI * u);
    b.y =
      max(
        -this.clearance * 0.24,
        b.y - 90 * sin(PI * u) - this.clearance * 0.24 * u,
      ) +
      this.clearance * 0.24 * correction;
    if (p >= 0.11 && !this.reverse) {
      this.cue(b, 2);
      this.reverse = true;
    }
    if (
      !this.parked &&
      correction >= 1 &&
      Math.abs(b.x - this.lane) < 1 &&
      Math.abs(b.y) < 1
    ) {
      this.parked = true;
      this.cue(b, 10, true);
      this.w.finish("PARKED");
    }
    this.label = this.parked ? "PARKED" : u < 1 ? "REVERSING" : "CENTERING";
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -640, 0, 640);
    sky.addColorStop(0, "#1c2442");
    sky.addColorStop(1, "#314666");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    g.save();
    g.scale(1, min(1, (g.canvas.height / g.canvas.width) * 0.8));
    line(g, this.lane - 75, -420, this.lane - 75, 420, "#ffd65d", 15);
    for (let i = -390; i <= 390; i += 80)
      line(g, 136, i, 136, i + 40, "#fafafa", 5);
    for (const b of [
      this.balls[0],
      { x: this.lane, y: -this.gap, id: 1 },
      { x: this.lane, y: this.gap, id: 2 },
    ]) {
      const active = b.id === 0;
      g.save();
      g.translate(b.x, b.y);
      if (active) g.rotate(this.angle);
      for (const x of [-34, 34])
        for (const y of [-51, 51]) {
          g.fillStyle = "#121829";
          g.fillRect(x - 6, y - 13, 12, 26);
        }
      g.fillStyle = active ? "#fc445d" : "#316086";
      g.beginPath();
      g.roundRect(
        -this.width / 2,
        -this.length / 2,
        this.width,
        this.length,
        [5, 5, 16, 16],
      );
      g.fill();
      g.fillStyle = "#0c1d38";
      g.fillRect(-29, -49, 58, 17);
      g.beginPath();
      g.moveTo(-28, 19);
      g.lineTo(28, 19);
      g.lineTo(28, 39);
      g.lineTo(0, 55);
      g.lineTo(-28, 39);
      g.closePath();
      g.fill();
      for (const x of [-19, 19]) disk(g, x, 77, 5, "#fff5c5");
      g.restore();
    }
    if (this.parked) {
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8;
        line(
          g,
          this.lane + 53 * cos(a),
          106 * sin(a),
          this.lane + 66 * cos(a),
          118 * sin(a),
          "#ffd65d",
          4,
        );
      }
    }
    g.restore();
  }
}
