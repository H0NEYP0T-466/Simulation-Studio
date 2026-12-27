import type { World } from "../core";
import { System, type Pen, PI, sin, line, text } from "./system";
export class NeonSign extends System {
  hideBodies = true;
  private stage = -1;
  readonly phase = this.w.rng() * PI * 2;
  readonly steamCount = Math.max(1, Math.min(8, this.c.arms));
  readonly title = this.c.inscription.trim().toUpperCase() || "NOODLES";
  get lightStage() {
    return Math.min(
      this.steamCount + 3,
      Math.floor((this.progress / 0.82) * (this.steamCount + 3)) + 1,
    );
  }
  step() {
    const stage = this.lightStage;
    if (stage !== this.stage) {
      this.stage = stage;
      if (this.w.tick)
        this.cue(this.balls[stage % this.balls.length], stage + 2, true);
    }
    if (stage === this.steamCount + 3) this.w.finish("OPEN");
  }
  paint(g: Pen) {
    g.fillStyle = "#1a243e";
    g.fillRect(-2000, -2000, 4000, 4000);
    for (let j = -11; j <= 11; j++)
      for (let i = -6; i <= 6; i++) {
        const x = i * 154 + (j % 2 ? 77 : 0),
          y = j * 45;
        g.fillStyle = (i + j) % 3 === 0 ? "#202941" : "#242f49";
        g.fillRect(x, y, 151, 42);
      }
    const glow = (color: string, lit: boolean, paint: () => void) => {
      g.save();
      g.shadowBlur = lit ? 20 : 0;
      g.shadowColor = color;
      g.strokeStyle = lit ? color : "#354158";
      g.fillStyle = lit ? color : "#354158";
      g.lineWidth = 8;
      paint();
      g.restore();
    };
    glow("#ff679f", true, () => {
      g.beginPath();
      g.moveTo(-218, 25);
      g.lineTo(218, 25);
      g.ellipse(0, 25, 218, 161, 0, 0, PI);
      g.closePath();
      g.stroke();
      line(g, -82, 217, 82, 217, "#ff679f", 8);
    });
    for (let j = 0; j < this.steamCount; j++) {
      const x =
          (j - (this.steamCount - 1) / 2) * Math.min(70, 270 / this.steamCount),
        lit = this.stage >= 2 + j;
      glow("#40d8fa", lit, () => {
        g.beginPath();
        for (let i = 0; i <= 50; i++) {
          const y = -10 - i * 3.4,
            px = x + 12 * sin(i * 0.26 - this.a * 2 + j + this.phase);
          if (i === 0) g.moveTo(px, y);
          else g.lineTo(px, y);
        }
        g.stroke();
      });
    }
    const titleLit = this.stage >= this.steamCount + 2;
    glow("#ff637d", titleLit, () =>
      text(g, 0, -292, this.title, titleLit ? "#ff637d" : "#354158", 62),
    );
    const open = this.stage >= this.steamCount + 3;
    glow("#65ffc6", open, () => {
      g.beginPath();
      g.roundRect(-142, 263, 284, 82, 16);
      g.stroke();
      text(g, 0, 304, "OPEN", open ? "#65ffc6" : "#354158", 38);
    });
  }
}
