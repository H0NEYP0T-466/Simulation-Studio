import type { World } from "../core";
import { System, type Pen, T, disk, line, ring } from "./system";
export class VinylWeather extends System {
  hideBodies = true;
  strikes = 0;
  flash = 0;
  rain = this.balls.map(() => ({
    x: 380 * this.w.rng() - 190,
    phase: this.w.rng(),
    rate: 1 + 0.62 * this.w.rng(),
  }));
  constructor(w: World) {
    super(w);
    this.step();
  }
  get angle() {
    return this.a * 2.7;
  }
  strikeAt(i: number) {
    return 0.48 + (0.36 * i) / Math.max(1, this.c.rounds - 1);
  }
  step() {
    for (const b of this.balls) {
      const drop = this.rain[b.id],
        p = (this.a * drop.rate + drop.phase) % 1;
      b.x = drop.x - 69 * p;
      b.y = -182 + 307 * p;
      b.vx = -69 * this.c.speed * drop.rate;
      b.vy = 307 * this.c.speed * drop.rate;
    }
    while (
      this.strikes < this.c.rounds &&
      this.progress >= this.strikeAt(this.strikes)
    ) {
      this.cue(this.balls[0], -7, true);
      this.strikes++;
    }
    const width = Math.min(0.085, 0.29 / Math.max(1, this.c.rounds - 1));
    this.flash = this.strikes
      ? Math.max(
          0,
          1 - (this.progress - this.strikeAt(this.strikes - 1)) / width,
        )
      : 0;
    this.label = this.strikes + " / " + this.c.rounds + " FLASHES";
    if (this.strikes === this.c.rounds && this.flash === 0)
      this.w.finish("LIGHTNING COMPLETE");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -550, 0, 550);
    sky.addColorStop(0, "#543e86");
    sky.addColorStop(1, "#11142c");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    function box(
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      color: string,
    ) {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fill();
    }
    box(-306, -146, 612, 572, 20, "#744335");
    box(-306, -152, 612, 563, 20, "#b57952");
    g.save();
    g.translate(-30, 129);
    g.rotate(this.angle);
    disk(g, 0, 0, 258, "#0f1228");
    for (let r = 108; r < 254; r += 7) ring(g, 0, 0, r, "#252b48", 1.7);
    for (let i = 0; i < 4; i++) {
      const a = (T * i) / 4;
      ring(g, 0, 0, 216, "#607da452", 41, a, a + 0.25);
    }
    disk(g, 0, 0, 99, "#fe5265");
    ring(g, 0, 0, 86, "#ffaca5", 3, 0.22, 1.8);
    disk(g, 0, 0, 22, "#181933");
    disk(g, 0, 0, 8, "#c6d8e6");
    g.restore();
    disk(g, 248, -88, 42, "#16192b");
    line(g, 248, -88, 211, 117, "#fff2dc", 13);
    line(g, 211, 117, 129, 174, "#fff2dc", 13);
    box(95, 158, 58, 34, 5, "#ffc344");
    for (const b of this.balls)
      line(g, b.x, b.y, b.x - 8, b.y + 25, "#64ceff", 3);
    box(-197, -290, 394, 124, 56, "#2c3d61");
    disk(g, 0, -302, 107, "#2c3d61");
    disk(g, -119, -247, 81, "#2c3d61");
    disk(g, 119, -247, 81, "#2c3d61");
    if (this.flash > 0) {
      g.save();
      g.translate(this.variant * 24, 0);
      g.globalAlpha = Math.min(1, this.flash * 5);
      g.beginPath();
      for (const [x, y] of [
        [-19, -204],
        [71, -204],
        [6, -76],
        [93, -76],
        [-46, 103],
        [-12, -18],
        [-85, -7],
      ])
        g.lineTo(x, y);
      g.closePath();
      g.fillStyle = "#ffcb47";
      g.fill();
      g.restore();
    }
  }
}
