import type { World } from "../core";
import { System, type Pen, disk, sin, cos, T } from "./system";

const words = ["SOL", "LUNA", "MIRA", "PEARL", "ISLA", "DAWN", "KAI", "ROSE"];
const stepSize = 8;

export class SandName extends System {
  hideBodies = true;
  inscription = this.c.inscription.trim() || words[this.c.seed % words.length];
  erased = false;
  // Keep a high-water mark through the inscription so a retreating
  // ripple cannot uncover a stroke already smoothed by the water.
  washed = new Float32Array(81).fill(-500);
  shore = -260;
  drift = 0;
  radius = Math.min(25, 250 / this.c.count);
  grains = Array.from({ length: 440 }, () => ({
    x: 1200 * (this.w.rng() - 0.5),
    y: 1100 * this.w.rng() - 330,
    size: 0.6 + 2.2 * this.w.rng(),
  }));
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.x = 620 * ((b.id + 0.5) / this.c.count - 0.5);
      b.y = 212 + 18 * sin(b.id * 0.94 + this.variant);
      b.vx = b.vy = 0;
      b.hidden = false;
    }
    this.step();
  }
  edge(x: number) {
    return (
      this.shore +
      32 * sin(x * 0.019 + this.drift) +
      7 * sin(x * 0.042 - this.drift * 0.7)
    );
  }
  step() {
    const p = this.progress,
      t = p + 0.21 * Math.tanh(this.c.speed - 1) * p * (1 - p);
    this.drift = this.variant * 3 + this.a * 0.75;
    this.shore = 20 - 290 * cos(T * t);
    if (!this.erased) {
      let complete = true;
      for (let i = 0; i < this.washed.length; i++) {
        this.washed[i] = Math.max(
          this.washed[i],
          this.edge(-320 + i * stepSize),
        );
        if (this.washed[i] < 105) complete = false;
      }
      if (complete) {
        this.erased = true;
        this.cue(this.balls[0], 4, true);
      }
    }
    for (const b of this.balls) {
      const hidden = this.edge(b.x) > b.y + this.radius;
      if (hidden !== b.hidden) {
        b.hidden = hidden;
        this.cue(b, hidden ? 2 : 7);
      }
    }
    this.label = t < 0.5 ? "RISING TIDE" : "EBB TIDE";
    if (this.erased && t >= 0.87) this.w.finish("WASHED AWAY");
  }
  paint(g: Pen) {
    const sand = g.createLinearGradient(0, -300, 0, 540);
    sand.addColorStop(0, "#efb979");
    sand.addColorStop(1, "#ffe3a1");
    g.fillStyle = sand;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const grain of this.grains)
      disk(
        g,
        grain.x,
        grain.y,
        grain.size,
        grain.size > 2 ? "#a75a344a" : "#fff7ccab",
      );
    if (!this.erased) {
      g.save();
      g.beginPath();
      g.moveTo(-320, 155);
      this.washed.forEach((y, i) => g.lineTo(-320 + i * stepSize, y));
      g.lineTo(320, 155);
      g.closePath();
      g.clip();
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "900 98px sans-serif";
      for (const [color, y] of [
        ["#fff0b6", 41],
        ["#874326", 34],
        ["#ad6039", 38],
      ] as const) {
        g.fillStyle = color;
        g.fillText(this.inscription, 0, y, 580);
      }
      g.restore();
    }
    for (const b of this.balls) {
      g.save();
      g.translate(b.x, b.y);
      g.rotate(this.variant + b.id * 2.4);
      g.scale(this.radius / 25, this.radius / 25);
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * T) / 10,
          r = i % 2 ? 10 : 23;
        g.lineTo(r * cos(a), r * sin(a));
      }
      g.closePath();
      g.lineJoin = "round";
      g.lineWidth = 5;
      g.strokeStyle = "#e66e3d";
      g.stroke();
      g.fillStyle = "#fa8750";
      g.fill();
      disk(g, 0, 0, 3, "#ffd183");
      for (let i = 0; i < 5; i++) {
        g.rotate(T / 5);
        disk(g, 9, 0, 1.8, "#ffe4ac");
        disk(g, 15, 0, 1.3, "#ffe4ac");
      }
      g.restore();
    }
    const sea = g.createLinearGradient(0, -570, 0, this.shore);
    sea.addColorStop(0, "#204d7b");
    sea.addColorStop(1, "#267fa2");
    const layer = (offset: number, fill: string | CanvasGradient) => {
      g.beginPath();
      g.moveTo(-2000, -2000);
      for (let x = -2000; x <= 2000; x += stepSize) {
        g.lineTo(
          x,
          this.edge(x) -
            offset +
            Math.min(1, offset / 50) * 9 * sin(0.035 * x + this.drift),
        );
      }
      g.lineTo(2000, -2000);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    };
    layer(-12, "#ba763031");
    layer(0, "#fff8dc");
    layer(43, "#54dbd6");
    layer(105, sea);
    for (let i = 0; i < 80; i++) {
      const x = 12 * i - 480 + 9 * cos(1.6 * i + this.drift);
      disk(
        g,
        x,
        this.edge(x) - 57 - 24 * sin(i * 3.7 + this.drift),
        2 + 1.5 * cos(i),
        "#fffcedae",
      );
    }
  }
}
