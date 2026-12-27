import type { World } from "../core";
import { System, type Pen, T, cos, sin, disk, ring, text } from "./system";

export class MidnightSnack extends System {
  hideBodies = true;
  bites = 0;
  stars = Array.from({ length: 85 }, () => [
    this.w.rng() * 1050 - 525,
    this.w.rng() * 1320 - 660,
    this.w.rng() * 3 + 1,
  ]);
  constructor(w: World) {
    super(w);
    // A spiral keeps adjacent chips separated even at high chip counts.
    for (const b of this.balls) {
      const r = 94 * Math.sqrt((b.id + 0.5) / this.c.count),
        a = 2.39996 * b.id + this.variant * T;
      b.x = 177 + r * cos(a);
      b.y = r * sin(a);
      b.vx = b.vy = 0;
    }
    this.step();
  }
  get beat() {
    return (this.progress * this.c.rounds) / 0.72;
  }
  get cut() {
    return 177 - 261 + (225 * this.bites) / this.c.rounds;
  }
  step() {
    while (this.bites < this.c.rounds && this.beat >= this.bites + 0.88) {
      this.bites++;
      for (const b of this.balls)
        b.hidden = Math.hypot(b.x - this.cut, b.y) < 150;
      this.cue(this.balls[0], this.bites % 2 ? 2 : 5, true);
    }
    this.label = this.bites + " / " + this.c.rounds + " BITES";
    if (this.bites === this.c.rounds && this.progress >= 0.78)
      this.w.finish("COOKIE GONE");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -600, 0, 610);
    sky.addColorStop(0, "#11112e");
    sky.addColorStop(1, "#203659");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const [x, y, r] of this.stars) {
      const d = r * (0.85 + 0.28 * sin(this.a + x));
      disk(g, x, y, d, "#fff6d4");
      if (r > 3.5) {
        g.fillStyle = "#fff6d4";
        g.fillRect(x - d * 2, y - 1, 4 * d, 2);
        g.fillRect(x - 1, y - d * 2, 2, 4 * d);
      }
    }
    const chew = Math.max(0, 1 - Math.abs((this.beat % 1) - 0.88) * 6);
    g.save();
    g.translate(-139, 7 * cos(this.a));
    g.rotate(0.07 * sin(this.a) + 0.065 * chew);
    // A tilted crescent with two tapered horns.
    g.beginPath();
    g.moveTo(97, -127);
    g.bezierCurveTo(-120, -238, -271, 69, -55, 154);
    g.bezierCurveTo(17, 182, 107, 142, 134, 90);
    g.bezierCurveTo(-3, 125, -79, -51, 97, -127);
    const gold = g.createLinearGradient(-100, -155, 48, 141);
    gold.addColorStop(0, "#ffe58e");
    gold.addColorStop(1, "#ffac39");
    g.fillStyle = gold;
    g.fill();
    ring(g, -69, -34, 27, "#4c2834", 7, 0.48, Math.PI - 0.48);
    disk(g, -103, 12, 16, "#f59156");
    g.beginPath();
    g.ellipse(-39, 28, 8, 5 + 9 * chew, 0, 0, T);
    g.fillStyle = "#733b39";
    g.fill();
    for (let i = 0; i < 3; i++)
      text(
        g,
        4 + 52 * i,
        -185 - 45 * i + 7 * sin(this.a + i),
        "Z",
        "#fff2d1",
        25 + 8 * i,
      );
    g.restore();
    if (this.bites < this.c.rounds) {
      g.save();
      g.beginPath();
      g.arc(177, 0, 110, 0, T);
      g.clip();
      // Intersect the cookie with the complement of the circular bite.
      g.beginPath();
      g.rect(60, -120, 240, 240);
      g.moveTo(this.cut + 150, 0);
      g.arc(this.cut, 0, 150, 0, T);
      g.clip("evenodd");
      disk(g, 177, 0, 110, "#ad5f37");
      disk(g, 177, -6, 108, "#e49b5c");
      const size = Math.min(11, 49 / Math.sqrt(this.c.count));
      for (const b of this.balls) {
        disk(g, b.x, b.y, size, "#68301e");
        disk(g, b.x - 2, b.y - 2, size * 0.57, "#844629");
      }
      g.restore();
    }
    if (this.bites) {
      const f = Math.min(1, (this.beat - this.bites + 0.12) * 2);
      if (f < 1)
        for (let i = 0; i < 9; i++) {
          disk(
            g,
            (this.cut + 116 + 17 * sin(i * 4)) * (1 - f) - 178 * f,
            45 * cos(i * 2.4) * (1 - f) + 28 * f + 150 * f * (1 - f),
            6 * (1 - f),
            "#ffbd74",
          );
        }
    }
  }
}
