import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  atan2,
  cos,
  disk,
  max,
  min,
  ring,
  sin,
} from "./system";

const bands = ["#42bffe", "#ff85bd", "#a573ff"];
const mint = "#43dfaf";

export class Notches extends System {
  hideBodies = true;
  period = this.c.duration / this.c.rounds;
  hold = min(0.19, this.period * 0.12);
  arrival = this.period * (0.55 + 0.12 * this.w.rng());
  spacing = 142 / max(1, this.balls.length - 1);
  bead = min(this.c.radius, this.spacing * 0.33);
  turns = this.balls.map(
    (b) => (b.id + 1) * ((b.id + this.c.seed) % 2 ? -1 : 1),
  );

  constructor(w: World) {
    super(w);
    this.step();
  }

  step() {
    // Count whole turns between holds so the phase stays continuous across rounds.
    const elapsed = this.t - this.arrival;
    const round = Math.floor(elapsed / this.period);
    const local = elapsed - round * this.period;
    const aligned = local < this.hold;
    const travel = this.period - this.hold;
    const phase = max(0, local - this.hold) / travel;
    for (const b of this.balls) {
      const radius = 281 - b.id * this.spacing;
      const rotation = T * this.turns[b.id];
      const angle = rotation * phase;
      const omega = aligned ? 0 : rotation / travel;
      b.x = radius * sin(angle);
      b.y = -radius * cos(angle);
      b.vx = -omega * b.y;
      b.vy = omega * b.x;
    }
    if (aligned && this.label !== "PERFECT") {
      if (this.finite && round === this.c.rounds - 1) this.w.finish("PERFECT");
      else this.cue(this.balls[0], 14);
    }
    this.label = aligned ? "PERFECT" : "PAUSE";
  }

  paint(g: Pen) {
    const color = this.label === "PERFECT" ? mint : "#ffbf39";
    const width = min(37, this.spacing * 0.56);
    g.fillStyle = "white";
    g.beginPath();
    g.moveTo(-16, -349);
    g.lineTo(16, -349);
    g.lineTo(0, -321);
    g.fill();
    disk(g, 0, 0, 32, color);
    for (const b of this.balls) {
      const radius = 281 - b.id * this.spacing;
      const angle = atan2(b.y, b.x);
      const gap = (width / 2 + this.bead + 6) / radius;
      ring(
        g,
        0,
        0,
        radius,
        bands[b.id % bands.length],
        width,
        angle + gap,
        angle + T - gap,
      );
      disk(g, b.x, b.y, this.bead, color);
      disk(
        g,
        b.x - this.bead * 0.3,
        b.y - this.bead * 0.36,
        this.bead * 0.3,
        "#ffffffa0",
      );
    }
  }
}
