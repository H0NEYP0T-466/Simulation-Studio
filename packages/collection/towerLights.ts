import type { World } from "../core";
import { System, type Pen, T, cos, sin, disk, line } from "./system";

const symbols = ["Heart", "Star", "Moon"] as const;
const colors = { Heart: "#ff4f6c", Star: "#7df5d8", Moon: "#c5afff" };

export class TowerLights extends System {
  hideBodies = true;
  symbol =
    this.c.tower_symbol === "Seeded"
      ? symbols[this.c.seed % 3]
      : (this.c.tower_symbol as (typeof symbols)[number]);
  cells = this.c.count * this.c.tiles;
  mask = Array.from({ length: this.cells }, (_, i) => this.contains(i));
  illuminated = 0;
  scanned = 0;
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.x = 432 * ((b.id + 0.5) / this.c.count - 0.5);
      b.y = -275;
      b.vx = b.vy = 0;
    }
    this.step();
  }
  private contains(i: number) {
    const x = (((i % this.c.count) + 0.5) / this.c.count - 0.5) * 2.6;
    const y =
      (0.45 - (Math.floor(i / this.c.count) + 0.5) / this.c.tiles) * 3.1;
    if (this.symbol === "Moon")
      return x * x + y * y < 1.09 && (x - 0.46) ** 2 + (y - 0.22) ** 2 > 0.83;
    if (this.symbol === "Star") {
      const a = Math.atan2(x, y);
      const angle = Math.abs(a - (Math.round((a * 5) / T) * T) / 5);
      const inner = 0.42;
      return (
        Math.hypot(x, y) * (inner * sin(T / 10 - angle) + sin(angle)) <=
        1.31 * inner * sin(T / 10)
      );
    }
    return (x * x + y * y - 1) ** 3 <= x * x * y ** 3;
  }
  step() {
    const p = this.progress;
    const phase = p + 0.33 * Math.tanh(this.c.speed - 1) * p * (1 - p);
    const first = Math.min(this.cells, Math.floor((this.cells * phase) / 0.54));
    const last = Math.max(
      0,
      Math.min(this.cells, Math.floor((this.cells * (phase - 0.56)) / 0.36)),
    );
    for (const b of this.balls) {
      b.y = -275 + (550 * (phase < 0.56 ? first : last)) / this.cells;
    }
    if (
      Math.floor(first / this.c.count) >
      Math.floor(this.illuminated / this.c.count)
    )
      this.cue(
        this.balls[(first - 1) % this.c.count],
        Math.floor(first / this.c.count) % 8,
      );
    if (
      Math.floor(last / this.c.count) > Math.floor(this.scanned / this.c.count)
    )
      this.cue(this.balls[(last - 1) % this.c.count], 10, true);
    this.illuminated = first;
    this.scanned = last;
    this.label = last ? "REVEALING" : "LIGHTS ON";
    if (last === this.cells)
      this.w.finish(this.symbol.toUpperCase() + " REVEALED");
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -640, 0, 460);
    sky.addColorStop(0, "#10112d");
    sky.addColorStop(1, "#253459");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (let i = 0; i < 60; i++) {
      disk(
        g,
        700 * sin(3.79 * i),
        -120 + 424 * cos(4.99 * i),
        1.9 + sin(i + this.a),
        "#fff5d4",
      );
    }
    for (let j = 0; j < 2; j++)
      for (let k = -21; k <= 21; k++) {
        const y = 230 + 98 * j + 126 * sin(k * 16 + j + this.variant);
        g.fillStyle = j ? "#17213e" : "#303e64";
        g.fillRect(k * 95 + j * 44, y, 88, 1800);
      }
    line(g, 0, -286, 0, -370, "#ffe6d6", 4);
    disk(g, 0, -370, 15 + 4 * sin(this.a * 4), "#ff4d6c44");
    disk(g, 0, -370, 8, "#ff526c");
    g.fillStyle = "#10132c";
    g.beginPath();
    g.roundRect(-237, -303, 474, 638, 15);
    g.fill();
    const dx = 432 / this.c.count,
      dy = 566 / this.c.tiles;
    for (let i = 0; i < this.cells; i++) {
      const x = -216 + (i % this.c.count) * dx,
        y = -283 + Math.floor(i / this.c.count) * dy;
      const symbol = i < this.scanned && this.mask[i];
      const on = i >= this.scanned && i < this.illuminated;
      g.fillStyle = symbol ? colors[this.symbol] : on ? "#ffbf41" : "#202847";
      g.fillRect(x + dx * 0.11, y + dy * 0.12, dx * 0.78, dy * 0.76);
      if (on || symbol) {
        g.fillStyle = "#ffffff44";
        g.fillRect(x + dx * 0.11, y + dy * 0.12, dx * 0.78, dy * 0.1);
      }
    }
  }
}
