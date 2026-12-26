import type { World } from "../core";
import { System, type Pen, T, min, line, disk, sin } from "./system";

export class Storm extends System {
  hideBodies = true;
  lightning = false;
  waterline = 173;
  private readonly drops: { phase: number; x: number; speed: number }[];
  private readonly drift: number;
  private growth = 0;

  constructor(w: World) {
    super(w);
    this.drift = w.rng() * T;
    this.drops = this.balls.map(() => ({
      phase: w.rng(),
      x: 2 * w.rng() - 1,
      speed: 0.52 + 0.33 * w.rng(),
    }));
    this.step();
  }

  step() {
    const cycle = this.progress * this.c.rounds;
    const f = this.finite && cycle >= this.c.rounds ? 1 : cycle % 1;
    const u = min(1, f / 0.9);
    this.growth = u * u * (3 - 2 * u);
    this.waterline = 173 + 91 * this.growth;
    const base = -181 + 41 * this.growth;
    for (const b of this.balls) {
      const drop = this.drops[b.id];
      const v = (drop.phase + this.t * drop.speed) % 1;
      b.x = drop.x * (172 - v * 70) + 7 * sin(this.drift + v * T);
      b.y = this.waterline + (base - this.waterline) * v;
    }
    const strike = f >= 0.84;
    if (strike && !this.lightning) this.cue(this.balls[0], 0);
    this.lightning = strike;
    this.label = strike ? "LIGHTNING" : "WRONG WAY UP";
    if (strike && cycle >= this.c.rounds - 1) this.w.finish("LIGHTNING");
  }

  paint(g: Pen) {
    g.save();
    const sky = g.createLinearGradient(0, -330, 0, 250);
    sky.addColorStop(0, "#3586bc");
    sky.addColorStop(1, "#8ad0d2");
    g.fillStyle = sky;
    g.beginPath();
    g.roundRect(-350, -330, 700, 660, 24);
    g.clip();
    g.fillRect(-350, -330, 700, 660);
    for (const x of [-297, 0, 297]) {
      g.fillStyle = "#2b6990";
      g.beginPath();
      g.moveTo(x, -7);
      g.lineTo(x - 250, 330);
      g.lineTo(x + 250, 330);
      g.fill();
      g.fillStyle = "#fff4dc";
      g.beginPath();
      g.moveTo(x, -7);
      g.lineTo(x - 89, 113);
      g.lineTo(x - 36, 80);
      g.lineTo(x + 27, 126);
      g.lineTo(x + 54, 78);
      g.lineTo(x + 88, 112);
      g.fill();
    }
    g.fillStyle = "#3ebdfa";
    g.beginPath();
    g.moveTo(-350, 330);
    for (let x = -350; x <= 350; x += 5)
      g.lineTo(x, this.waterline + 14 * sin(x / 52 + this.t * 2 + this.drift));
    g.lineTo(350, 330);
    g.fill();
    for (const b of this.balls) {
      const length = 30 + 50 * this.drops[b.id].phase;
      line(
        g,
        b.x,
        b.y,
        b.x + 3,
        b.y - length,
        b.id % 3 ? "#54d3ff" : "#fff5d9",
        5,
      );
    }
    g.save();
    g.translate(0, -193 + 52 * this.growth);
    g.scale(1 + 1.05 * this.growth, 1 + 0.8 * this.growth);
    const f = this.growth;
    const cloud =
      "rgb(" + [255 - 206 * f, 245 - 182 * f, 221 - 125 * f].join(",") + ")";
    g.fillStyle = cloud;
    g.fillRect(-64, -28, 128, 60);
    disk(g, -64, -10, 42, cloud);
    disk(g, 64, -10, 42, cloud);
    disk(g, 0, -39, 59, cloud);
    g.restore();
    if (this.lightning) {
      g.fillStyle = "#ffc42e";
      g.beginPath();
      g.moveTo(19, -156);
      g.lineTo(-55, -25);
      g.lineTo(-3, -36);
      g.lineTo(-34, 58);
      g.lineTo(67, -79);
      g.lineTo(23, -66);
      g.fill();
    }
    g.restore();
  }
}
