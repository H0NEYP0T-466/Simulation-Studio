import type { World } from "../core";
import { System, type Pen, disk, line, sin, cos, max, min, T } from "./system";

function ease(t: number) {
  const f = max(0, min(1, t));
  return f * f * (3 - 2 * f);
}

export class Train extends System {
  hideBodies = true;
  readonly gap = 480;
  readonly pitch: number;
  readonly track = -20;
  readonly heights: number[];
  private phase = 0;
  private readonly breeze: number;
  constructor(w: World) {
    super(w);
    this.pitch = min(105, 300 / this.c.count);
    this.breeze = w.rng() * T;
    this.heights = Array(this.c.rows).fill(0);
    this.step();
  }
  step() {
    const t = this.finite ? min(1, this.progress) : this.progress % 1;
    const speed = 1 + 0.13 * (this.c.speed - 1.2);
    this.phase = min(1, (t * speed) / 0.86);
    const start = -this.gap / 2 - this.pitch * 0.5;
    const lead =
      start + (this.gap + this.pitch * (this.balls.length + 0.06)) * this.phase;
    for (const b of this.balls) {
      b.x = lead - this.pitch * b.id;
      b.y = this.track - this.pitch * 0.13;
    }
    const span = this.gap / this.c.rows;
    for (let j = 0; j < this.heights.length; j++) {
      const edge = -this.gap / 2 + j * span;
      const previous = this.heights[j];
      this.heights[j] = ease(
        (lead + this.pitch * 0.35 - edge) / max(100, span * 1.6) + 1,
      );
      if (previous < 1 && this.heights[j] === 1 && this.t > 0)
        this.cue(this.balls[0], j % 12);
    }
    this.label = "CAN THE TRAIN CROSS?";
    const last = this.balls[this.balls.length - 1];
    if (last.x - 0.46 * this.pitch >= this.gap / 2)
      this.w.finish("TRAIN ACROSS", true, last);
  }

  paint(g: Pen) {
    g.save();
    const sky = g.createLinearGradient(0, -330, 0, 195);
    sky.addColorStop(0, "#2eabc6");
    sky.addColorStop(1, "#fae3a1");
    g.fillStyle = sky;
    g.beginPath();
    g.roundRect(-350, -330, 700, 660, 25);
    g.clip();
    g.fillRect(-350, -330, 700, 660);
    const peak = (x: number, y: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 221, 206);
      g.lineTo(x + 221, 206);
      g.fill();
      const w = (221 * 71) / (206 - y);
      g.fillStyle = "#fff5dd";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - w, y + 71);
      g.lineTo(x - 15, y + 50);
      g.lineTo(x + 5, y + 74);
      g.lineTo(x + 18, y + 55);
      g.lineTo(x + w, y + 71);
      g.fill();
    };
    for (let i = -2; i <= 2; i++)
      peak(
        185 * i + 34,
        -145 + 20 * sin(i + this.breeze),
        i % 2 ? "#347292" : "#428e91",
      );
    g.fillStyle = "#41befe";
    g.beginPath();
    g.moveTo(-350, 330);
    for (let x = -350; x <= 350; x += 5)
      g.lineTo(x, 172 + 12 * sin(x / 31 + this.t * 1.7));
    g.lineTo(350, 330);
    g.fill();
    g.fillStyle = "#27395d";
    for (const x of [-350, 240]) g.fillRect(x, this.track, 110, 355);
    const span = this.gap / this.heights.length;
    for (const [i, lift] of this.heights.entries()) {
      const x = i * span - this.gap / 2;
      const y = this.track + 265 * (1 - lift);
      line(g, x + span - 5, y + 10, x + 4, y + 69, "#fe833c", 9);
      g.fillStyle = "#ffc449";
      g.fillRect(x, y, span + 0.5, 15);
      g.fillStyle = "#ffdd7d";
      g.fillRect(x, y, span, 3);
    }
    const engine = this.balls[0];
    for (let i = 0; i < 8; i++) {
      const age = (i + (this.a % 1)) / 8;
      disk(
        g,
        engine.x + this.pitch * 0.32 - age * 227,
        engine.y - this.pitch * 0.82 - 109 * age + 5 * cos(i + this.breeze),
        7 + age * 15,
        "#fff6e1",
      );
    }
    const size = this.pitch / 100;
    for (const b of this.balls) {
      g.save();
      g.translate(b.x, this.track);
      g.scale(size, size);
      if (b.id) line(g, 37, -17, 61, -17, "#111a35", 7);
      g.fillStyle = ["#fa4259", "#ffbb35", "#3ebaff"][b.id % 3];
      g.beginPath();
      g.roundRect(-46, -66, 92, 55, 9);
      g.fill();
      g.fillStyle = "#fff6dc";
      for (const x of [-36, 6]) {
        g.beginPath();
        g.roundRect(x, -57, 30, 25, 4);
        g.fill();
      }
      if (!b.id) {
        g.fillStyle = "#141b36";
        g.fillRect(25, -92, 13, 33);
        g.fillRect(21, -94, 21, 6);
      }
      for (const x of [-29, 29]) {
        disk(g, x, -13, 13, "#0b1633");
        disk(g, x, -13, 6, "#ffefcb");
      }
      g.restore();
    }
    g.restore();
  }
}
