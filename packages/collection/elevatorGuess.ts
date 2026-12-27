import type { World } from "../core";
import { System, type Pen, PI, disk, line, text } from "./system";

// Each displayed number advances at its own fixed pace. Only the first
// zero is allowed to open; all other clocks stop at that event.
export class ElevatorGuess extends System {
  hideBodies = true;
  readonly doors = Math.max(2, Math.min(6, this.c.arms));
  readonly winningDoor = Math.floor(this.w.rng() * this.doors);
  readonly durationToOpen =
    this.c.duration * (0.73 - 0.12 * Math.tanh(this.c.speed - 1));
  readonly starts = Array.from({ length: this.doors }, (_, i) =>
    Math.max(2, this.c.rounds - 2 * (this.doors - 1 - i)),
  );
  readonly arrival = this.starts.map(
    (_, i) =>
      this.durationToOpen *
      (i === this.winningDoor ? 1 : 1.13 + 0.25 * this.w.rng()),
  );
  readonly numbers = [...this.starts];
  private revealed = false;
  private lastClick = -1;
  constructor(w: World) {
    super(w);
    this.step();
  }
  get open() {
    return Math.max(
      0,
      Math.min(1, (this.t - this.durationToOpen) / (this.c.duration * 0.16)),
    );
  }
  step() {
    const t = Math.min(this.t, this.durationToOpen);
    let changed = false;
    for (let i = 0; i < this.doors; i++) {
      const number = Math.max(
        i === this.winningDoor ? 0 : 1,
        Math.ceil(this.starts[i] * (1 - t / this.arrival[i])),
      );
      changed ||= number !== this.numbers[i];
      this.numbers[i] = number;
    }
    if (
      changed &&
      this.t < this.durationToOpen &&
      this.t - this.lastClick > 0.14
    ) {
      this.lastClick = this.t;
      this.cue(this.balls[0], 4);
    }
    if (!this.revealed && this.t >= this.durationToOpen) {
      this.revealed = true;
      this.numbers[this.winningDoor] = 0;
      this.cue(this.balls[0], 15, true);
    }
    if (this.open >= 1)
      this.w.finish(
        "ELEVATOR " + String.fromCharCode(65 + this.winningDoor) + " OPENS",
      );
  }
  paint(g: Pen) {
    const width = 560 / this.doors - 12,
      height = 330,
      top = -175;
    const bg = g.createLinearGradient(0, -580, 0, 580);
    bg.addColorStop(0, "#11152e");
    bg.addColorStop(1, "#203c58");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (let i = 0; i < this.doors; i++) {
      const x = ((i - (this.doors - 1) / 2) * 560) / this.doors;
      const q = i === this.winningDoor ? this.open : 0;
      const r = Math.min(width * 0.3, 4.15 * this.c.radius);
      text(g, x, top - 46, String(this.numbers[i]), "#f5cc75", 36);
      g.fillStyle = "#0b1930";
      g.fillRect(x - width / 2, top, width, height);
      if (q > 0) {
        disk(g, x, top + height * 0.59, r, "#39dcb8");
        disk(g, x - r * 0.28, top + height * 0.56, r * 0.1, "#103d52");
        disk(g, x + r * 0.28, top + height * 0.56, r * 0.1, "#103d52");
        g.strokeStyle = "#103d52";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, top + height * 0.61, r * 0.24, 0, PI);
        g.stroke();
        g.fillStyle = "#ffdc63";
        g.beginPath();
        g.moveTo(x - r * 0.65, top + height * 0.45);
        g.lineTo(x, top + height * 0.24);
        g.lineTo(x + r * 0.65, top + height * 0.45);
        g.closePath();
        g.fill();
      }
      const panel = (width / 2) * (1 - q);
      g.fillStyle = "#263e5b";
      g.fillRect(x - width / 2, top, panel, height);
      g.fillRect(x + width / 2 - panel, top, panel, height);
      if (!q) line(g, x, top + 6, x, top + height - 6, "#375675", 2);
      g.strokeStyle = "#4898b5";
      g.lineWidth = 5;
      g.strokeRect(x - width / 2, top, width, height);
      text(g, x, top + height + 44, String.fromCharCode(65 + i), "#e8e9ec", 30);
    }
  }
}
