import {
  System,
  type Pen,
  PI,
  min,
  max,
  sin,
  cos,
  line,
  disk,
  hue,
  text,
} from "./system";

export class RainTracks extends System {
  hideBodies = true;
  readonly base = Math.max(1, Math.round(this.c.speed * 3 + this.variant));
  step() {
    const phase = min(1, this.progress / 0.94);
    for (const b of this.balls) {
      const turns = phase * (this.base + b.id);
      b.x = 600 * ((b.id + 0.5) / this.c.count - 0.5);
      b.y = 300 - 600 * this.c.spread * Math.abs(cos(PI * turns));
      if (Math.floor(turns + 0.5) > (b.lane ?? 0)) this.cue(b, b.id % 18);
      b.lane = Math.floor(turns + 0.5);
    }
    this.label = "WAIT FOR THE BOUNCE";
    if (phase === 1 && !this.w.result) this.w.finish("ALIGNED");
  }
  paint(g: Pen) {
    const r = min(this.c.radius, 240 / this.c.count);
    for (const b of this.balls) {
      const color = hue(160 + (215 * b.id) / this.c.count);
      line(g, b.x, -300, b.x, 300, "#364666", 1.5);
      line(g, b.x - 12, 304, b.x + 12, 304, color, 3);
      for (let j = 10; j > 0; j--) {
        const past = max(0, min(1, this.progress / 0.94) - j * 0.00042);
        disk(
          g,
          b.x,
          300 -
            600 * this.c.spread * Math.abs(cos(PI * past * (this.base + b.id))),
          r * (1 - j / 11),
          color,
        );
      }
      disk(g, b.x, b.y, r, color);
      disk(g, b.x - r * 0.3, b.y - r * 0.3, r * 0.28, "white");
    }
  }
}

export class HeartMeter extends System {
  hideBodies = true;
  readonly connect = 0.36 + 0.04 * this.variant;
  charge = 0;
  step() {
    const b = this.balls[0],
      t = this.progress;
    b.x = 0;
    b.y = 306 - 132 * min(1, t / this.connect);
    const u = max(0, min(1, (t - this.connect) / (0.9 - this.connect)));
    const next = u * u * (3 - 2 * u);
    if (
      Math.floor(next * this.c.rings) > Math.floor(this.charge * this.c.rings)
    )
      this.cue(b, Math.floor(next * 12), true);
    this.charge = next;
    this.label = Math.floor(next * 100) + "%";
    if (next === 1 && !this.w.result) this.w.finish("FULL POWER");
  }
  paint(g: Pen) {
    const b = this.balls[0],
      pulse = 1 + 0.035 * this.charge * sin(this.a * 6);
    g.save();
    g.scale(pulse, pulse);
    g.beginPath();
    g.moveTo(0, 145);
    g.bezierCurveTo(-480, -205, -165, -406, 0, -233);
    g.bezierCurveTo(165, -406, 480, -205, 0, 145);
    g.fillStyle =
      "rgb(" +
      Math.round(41 + 214 * this.charge) +
      " 60 " +
      Math.round(92 + 18 * this.charge) +
      ")";
    g.fill();
    g.restore();
    const width = 290 / this.c.rings;
    for (let i = 0; i < this.c.rings; i++) {
      g.fillStyle = i < this.charge * this.c.rings ? "#fff6cc" : "#151932";
      g.fillRect(-145 + width * i, -155, width - 5, 90);
    }
    text(g, 0, -211, this.label, "white", 32);
    line(g, 0, b.y, 0, 393, "#fff5c8", 22);
    for (const x of [-27, 27]) line(g, x, b.y - 54, x, b.y, "#ffd352", 13);
    g.fillStyle = "#fff5c8";
    g.beginPath();
    g.roundRect(-55, b.y - 18, 110, 76, 16);
    g.fill();
  }
}
