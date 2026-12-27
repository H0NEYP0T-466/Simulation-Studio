import type { World } from "../core";
import { System, type Pen, PI, sin, cos, line, disk } from "./system";

const lampX = -175,
  lampY = -161;
const gold = "#ffcf55";
export class BeaconSweep extends System {
  hideBodies = true;
  detected = 0;
  angle = -PI / 2;
  bearing = 0;
  tracking = false;
  stars = Array.from({ length: 58 }, () => [
    this.w.rng() * 800 - 400,
    this.w.rng() * 660 - 540,
    this.w.rng() * 2 + 1,
  ]);
  constructor(w: World) {
    super(w);
    this.step();
  }
  wave(x: number) {
    return (
      140 + 15 * sin(x * 0.009 * this.c.arms + this.t * 2.25 + this.variant)
    );
  }
  step() {
    const b = this.balls[0];
    b.x = 180 + 52 * cos(this.t * 1.4 + this.variant * PI);
    b.y = this.wave(b.x);
    b.vx = b.vy = 0;
    const q = Math.min(0.999999, this.progress) * this.c.rounds;
    const f = q - Math.floor(q);
    // Target the middle of the mainsail. Ease into tracking the moving hull.
    this.bearing = Math.atan2(b.y - 40 - lampY, b.x - lampX);
    const sweep = (1 - cos(PI * Math.min(1, f / 0.78))) / 2;
    this.angle = -PI / 2 + (this.bearing + PI / 2) * sweep;
    this.tracking = Math.abs(this.angle - this.bearing) < 0.14;
    if (this.tracking && this.detected === Math.floor(q)) {
      this.detected++;
      this.cue(b, 6, true);
    }
    this.label = this.tracking ? "SAIL IN SIGHT" : "SEARCHING";
    if (this.tracking && this.detected === this.c.rounds && f >= 0.79)
      this.w.finish("SAIL IN SIGHT");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -520, 0, 225);
    sky.addColorStop(0, "#10112c");
    sky.addColorStop(1, "#223766");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const [x, y, r] of this.stars)
      disk(g, x, y, r + 0.8 * sin(x + this.t * 2), "#fff7db");
    function polygon(color: string, ...points: [number, number][]) {
      g.beginPath();
      for (const [x, y] of points) g.lineTo(x, y);
      g.closePath();
      g.fillStyle = color;
      g.fill();
    }
    const water = (dy: number, phase: number, color: string) => {
      g.beginPath();
      g.moveTo(-2000, 2000);
      for (let x = -2000; x <= 2000; x += 6)
        g.lineTo(x, dy + this.wave(x + phase));
      g.lineTo(2000, 2000);
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    water(0, 0, "#34749a");
    const theta = this.angle;
    polygon(
      "#ffdc73c9",
      [lampX, lampY],
      [lampX + 2200 * cos(theta - 0.18), lampY + 2200 * sin(theta - 0.18)],
      [lampX + 2200 * cos(theta + 0.18), lampY + 2200 * sin(theta + 0.18)],
    );
    g.save();
    g.translate(lampX, 0);
    for (let i = 0; i < 7; i++) {
      const y = -122 + 54 * i,
        w = 55 + i * 10;
      polygon(
        i % 2 ? "#fa5061" : "#fff4d6",
        [-w, y],
        [w, y],
        [w + 10, y + 55],
        [-w - 10, y + 55],
      );
    }
    g.fillStyle = gold;
    g.fillRect(-49, -203, 98, 77);
    for (const side of [-1, 1])
      line(g, side * 49, -203, side * 49, -126, "#131936", 8);
    line(g, -59, -125, 59, -125, "#15213f", 10);
    polygon("#fb495a", [-86, -203], [0, -278], [86, -203]);
    disk(g, 0, lampY, 22, "#fff3b1");
    g.restore();
    const b = this.balls[0];
    g.save();
    g.translate(b.x, b.y);
    g.rotate(Math.atan2(this.wave(b.x + 29) - this.wave(b.x - 29), 58) * 0.32);
    polygon("#fa8339", [-64, -1], [64, -1], [40, 30], [-40, 30]);
    line(g, 0, -95, 0, -1, "#181930", 6);
    polygon(
      this.tracking ? "#fffce7" : "#fbe7ce",
      [-6, -89],
      [-6, -9],
      [-57, -9],
    );
    polygon(this.tracking ? gold : "#ffae39", [7, -70], [7, -9], [53, -9]);
    g.restore();
    water(87, 66, "#43bcf8");
    water(127, 66, "#26658d");
  }
}
