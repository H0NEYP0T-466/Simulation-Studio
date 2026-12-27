import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  cos,
  sin,
  line,
  hue,
  max,
  min,
  floor,
} from "./system";

export class PinwheelPulse extends System {
  hideBodies = true;
  label = "PINWHEEL PULSE";
  private arms = min(this.c.arms, this.balls.length);
  private layers = Math.ceil(this.balls.length / this.arms);
  private offset = (this.variant * T) / this.arms;
  private phase = 0;
  private pulse = 0;
  private radii = this.balls.map(
    (b) => 48 + (248 * floor(b.id / this.arms)) / max(1, this.layers - 1),
  );
  private beadSize = min(this.c.radius, 115 / max(1, this.layers - 1));

  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.tint = 311 + (218 * (this.radii[b.id] - 48)) / 248;
    }
    this.step();
  }

  step() {
    // Adjacent layers gain one turn over the clip. At each arm interval
    // they share the same spokes but their connecting chords change sides.
    this.phase = this.progress * T;
    const rate = T / this.c.duration;
    for (const b of this.balls) {
      const layer = floor(b.id / this.arms);
      const turns = 2 * this.c.speed + layer;
      const angle =
        this.offset + (T * (b.id % this.arms)) / this.arms + turns * this.phase;
      const r = this.radii[b.id];
      b.x = r * cos(angle);
      b.y = r * sin(angle);
      b.vx = -b.y * rate * turns;
      b.vy = b.x * rate * turns;
    }
    const pulse = floor(this.progress * this.arms);
    if (pulse > this.pulse) {
      this.pulse = pulse;
      this.cue(this.balls.at(-1)!, 7 + pulse);
    }
    if (this.finite && this.pulse >= max(1, this.arms - 1))
      this.w.finish(this.arms + " ARMS ALIGNED");
  }

  paint(g: Pen) {
    for (const b of this.balls) {
      if (b.id < this.arms) continue;
      const prev = this.balls[b.id - this.arms];
      line(g, prev.x, prev.y, b.x, b.y, "#477ea5be", 4);
    }
    const r = this.beadSize;
    for (const b of this.balls) {
      if (this.c.trails) {
        const angle = Math.atan2(b.y, b.x);
        const radius = this.radii[b.id];
        const arc = min(
          1.2,
          0.065 * (2 * this.c.speed + floor(b.id / this.arms)),
        );
        g.strokeStyle = hue(b.tint!, 47);
        for (let j = 0; j < 6; j++) {
          g.globalAlpha = 0.65 - 0.09 * j;
          g.lineWidth = r * (1.32 - 0.2 * j);
          g.beginPath();
          g.arc(
            0,
            0,
            radius,
            angle - (arc * (j + 1)) / 6,
            angle - (arc * j) / 6,
          );
          g.stroke();
        }
        g.globalAlpha = 1;
      }
      const shine = g.createRadialGradient(
        b.x - r * 0.36,
        b.y - r * 0.46,
        0,
        b.x,
        b.y,
        r,
      );
      shine.addColorStop(0, "white");
      shine.addColorStop(0.35, hue(b.tint!, 58));
      shine.addColorStop(1, hue(b.tint!, 27));
      g.fillStyle = shine;
      g.beginPath();
      g.arc(b.x, b.y, r, 0, T);
      g.fill();
    }
  }
}
