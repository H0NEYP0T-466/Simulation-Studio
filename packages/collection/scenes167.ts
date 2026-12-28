import {
  System,
  type Pen,
  disk,
  ring,
  line,
  sin,
  cos,
  min,
  max,
  T,
  hue,
} from "./system";
const unit = (x: number) => min(1, max(0, x));
function box(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c: string,
) {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function oval(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  a = 0,
) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, w, h, a, 0, T);
  g.fill();
}
export class SignalLock extends System {
  hideBodies = true;
  readonly grain = Array.from({ length: 160 }, () => this.w.rng());
  get signal() {
    return unit(
      (this.progress - 0.26 + 0.11 * Math.tanh(this.c.speed - 1)) * 2.35,
    );
  }
  step() {
    const b = this.balls[0];
    b.x = sin(this.a * 8) * 125 * (1 - this.signal);
    b.y = 0;
    const stage = Math.floor(this.signal * 5);
    if (stage > b.lane) this.cue(b, stage * 2);
    b.lane = stage;
    this.label = this.signal === 1 ? "CONNECTED" : "TUNING";
    if (this.progress >= 0.89 && !this.w.result) this.w.finish("SIGNAL LOCKED");
  }
  paint(g: Pen) {
    for (const sign of [-1, 1]) {
      line(g, 0, -157, sign * 137, -307, "#477997", 12);
      disk(g, sign * 137, -307, 14, "#64d2ff");
    }
    box(g, -309, -180, 618, 450, 54, "#fe8037");
    box(g, -276, -147, 474, 380, 40, "#10172d");
    for (const y of [-15, 108]) {
      disk(g, 251, y, 41, "#422032");
      ring(g, 251, y, 30, "#f6ab65", 6);
      const a = this.a * 4 * (1 - this.signal);
      line(g, 251, y, 251 + 32 * cos(a), y + 32 * sin(a), "white", 8);
    }
    g.save();
    g.beginPath();
    g.roundRect(-276, -147, 474, 380, 40);
    g.clip();
    g.globalAlpha = this.signal;
    const x = -39 + this.balls[0].x;
    oval(g, x, 8, 91, 77, "#3ceab1");
    for (const side of [-1, 1])
      oval(g, x + side * 35, 12, 23, 34, "#11162c", side * 0.56);
    g.fillStyle = "#47efb8";
    g.font = "bold 28px sans-serif";
    g.textAlign = "center";
    g.fillText(this.c.inscription || "HELLO EARTH", x, 167, 412);
    g.globalAlpha = 1;
    for (const [i, u] of this.grain.entries()) {
      const y = -147 + ((i * 29 + Math.floor(this.a * 24) * 17) % 380);
      if (u < this.signal) continue;
      const l = 20 + 200 * this.c.spread * u;
      line(
        g,
        -276 + l * sin(i + this.a * 9),
        y,
        198 - l * u,
        y,
        hue(219, 20 + u * 23),
        2 + (i % 6),
      );
    }
    g.restore();
  }
}
export class WaxPool extends System {
  hideBodies = true;
  readonly rates = this.balls.map(() => 0.8 + 0.2 * this.w.rng());
  melt(i: number) {
    return (
      unit(this.progress / 0.88) *
      (0.47 + 0.22 * Math.tanh(this.c.speed - 1)) *
      this.rates[i]
    );
  }
  step() {
    for (const b of this.balls) {
      b.x = 600 * ((b.id + 0.5) / this.c.count - 0.5);
      b.y = -164 + 364 * this.melt(b.id);
      const n = Math.floor(this.melt(b.id) * 14);
      if (n > b.lane) this.cue(b, b.id % 10);
      b.lane = n;
    }
    this.label = "MELTING";
    if (this.progress >= 0.89 && !this.w.result) this.w.finish("WAX POOLS");
  }
  paint(g: Pen) {
    const w = min(76, 510 / this.c.count);
    for (const b of this.balls) {
      const { x, y, id } = b,
        c = hue((354 + (330 * id) / this.c.count) % 360, 61),
        m = this.melt(id);
      oval(g, x, 210, w * (0.5 + this.c.spread * 1.75 * m), 10 + 86 * m, c);
      box(g, x - w / 2, y, w, 208 - y, 7, c);
      const f = (m * 14) % 1;
      disk(
        g,
        x + w * (id % 2 ? -0.5 : 0.5),
        y + (208 - y) * f * f,
        w * 0.14,
        c,
      );
      line(g, x, y, x, y - 28, "#463138", 4);
      oval(
        g,
        x,
        y - 54,
        Math.min(25, w * 0.38),
        36 + 6 * sin(this.a * 8 + id),
        "#ffad28",
        0.09 * sin(this.a * 6 + id),
      );
      oval(g, x, y - 44, Math.min(12, w * 0.22), 20, "#fff6bf");
    }
  }
}
export class LeafBoat extends System {
  hideBodies = true;
  get fall() {
    return unit(this.progress / (0.64 - 0.1 * Math.tanh(this.c.speed - 1)));
  }
  get water() {
    return 137 + this.c.stroke * 0.14 * sin(this.a);
  }
  landed = false;
  step() {
    const f = this.fall,
      b = this.balls[0];
    b.x =
      f < 1
        ? 120 * sin(f * T * 1.7 + this.variant) * (1 - f) + 130 * (1 - f)
        : 145 * (this.progress - 0.64);
    b.y = -285 + (this.water + 285) * f;
    if (f === 1 && !this.landed) {
      this.cue(b, 6, true);
      this.landed = true;
    }
    this.label = this.landed ? "AFLOAT" : "FALLING";
    if (this.progress >= 0.91 && !this.w.result) this.w.finish("SET SAIL");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -480, 0, 340);
    sky.addColorStop(0, "#a95752");
    sky.addColorStop(1, "#ffcb78");
    g.fillStyle = sky;
    g.fillRect(-1200, -1200, 2400, 2400);
    for (let i = 0; i < 7; i++) {
      const x = i * 97 - 340 - this.progress * 220;
      line(g, x, -750, x, 201, "#803c38", 22);
      line(g, x, -100, x + 90, -237, "#803c38", 11);
    }
    g.fillStyle = "#2a749b";
    g.beginPath();
    g.moveTo(-1000, 1000);
    for (let x = -1000; x <= 1000; x += 10)
      g.lineTo(x, 137 + this.c.stroke * 0.14 * sin(this.a + x * 0.018));
    g.lineTo(1000, 1000);
    g.fill();
    const b = this.balls[0];
    g.save();
    g.translate(b.x, b.y);
    g.rotate(this.landed ? 0.1 * cos(this.a) : 1.14 * sin(this.fall * T * 2));
    if (this.landed) {
      const f = unit((this.progress - 0.74) * 9);
      g.save();
      g.scale(1, 0.12);
      ring(g, 0, 36, 132 + 28 * sin(this.a), "#7be0ff", 6);
      g.restore();
      line(g, 0, 0, 0, -100 * f, "#803c38", 5);
      g.fillStyle = "#fff7df";
      g.beginPath();
      g.moveTo(4, -98 * f);
      g.lineTo(64, -15 * f);
      g.lineTo(4, -15 * f);
      g.fill();
    }
    oval(g, 0, 0, 88, 26, "#ff8538");
    line(g, -105, 8, 86, -6, "#ffcc52", 6);
    g.restore();
  }
}
