import type { World } from "../core";
import { System, type Pen, PI, T, sin, cos, disk, ring } from "./system";
const clamp = (q: number) => Math.max(0, Math.min(1, q));
const ease = (q: number) => {
  const x = clamp(q);
  return x * x * (3 - 2 * x);
};
export class TeaWhale extends System {
  hideBodies = true;
  private waterCue = false;
  private breachCue = false;
  private readonly flip = this.c.seed % 2 ? 1 : -1;
  private readonly splash = Array.from(
    { length: Math.min(80, this.c.count) },
    () => ({
      angle: -PI * this.w.rng(),
      speed: 80 + 170 * this.w.rng(),
      r: 2 + this.w.rng() * 3,
    }),
  );
  get riseStart() {
    return 0.48 - 0.04 * (this.c.speed - 1);
  }
  get riseEnd() {
    return 0.84 - 0.035 * (this.c.speed - 1);
  }
  get jump() {
    return clamp(
      (this.progress - this.riseStart) / (this.riseEnd - this.riseStart),
    );
  }
  get water() {
    return ease((this.progress - 0.12) / 0.31);
  }
  step() {
    if (!this.waterCue && this.progress >= 0.25) {
      this.waterCue = true;
      this.cue(this.balls[0], 6);
    }
    if (!this.breachCue && this.progress >= this.riseStart) {
      this.breachCue = true;
      this.cue(this.balls[0], 10);
    }
    if (this.progress >= this.riseEnd && this.label !== "SPLASH") {
      this.label = "SPLASH";
      this.cue(this.balls[0], 15, true);
    }
    if (this.progress >= 0.94) this.w.finish("BACK IN THE TEA");
  }
  paint(g: Pen) {
    const gradient = g.createLinearGradient(0, -640, 0, 640);
    gradient.addColorStop(0, "#f6b47b");
    gradient.addColorStop(1, "#a94b48");
    g.fillStyle = gradient;
    g.fillRect(-2000, -2000, 4000, 4000);
    const ellipse = (
      x: number,
      y: number,
      rx: number,
      ry: number,
      color: string,
    ) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, T);
      g.fill();
    };
    ellipse(0, 220, 278, 68, "#85363880");
    g.strokeStyle = "#fff3d4";
    g.lineWidth = 25;
    g.beginPath();
    g.ellipse(210, 105, 76, 95, 0, 0, T);
    g.stroke();
    g.fillStyle = "#fff3d4";
    g.beginPath();
    g.roundRect(-215, -22, 430, 235, 77);
    g.fill();
    ellipse(0, -22, 215, 57, "#fff3d4");
    const f = this.water;
    ellipse(
      0,
      -22,
      201,
      47,
      "rgb(" +
        [93 + (55 - 93) * f, 38 + (189 - 38) * f, 31 + (237 - 31) * f]
          .map(Math.round)
          .join(",") +
        ")",
    );
    const steam = 1 - ease((this.progress - 0.4) / 0.18);
    g.globalAlpha = steam;
    g.lineWidth = 5;
    g.strokeStyle = "#fff2d5";
    for (const x of [-96, 0, 96]) {
      g.beginPath();
      for (let k = 0; k <= 28; k++) {
        const y = -90 - k * 5,
          u = x + 8 * sin(k * 0.36 - this.a * 3);
        if (k === 0) g.moveTo(u, y);
        else g.lineTo(u, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    const q = this.jump;
    if (q > 0 && q < 1) {
      const arc = sin(PI * q),
        x = this.flip * (q - 0.5) * 92;
      const y = -24 - (202 + 80 * this.c.spread) * arc;
      const z = (0.28 + 0.83 * arc) * (this.c.radius / 12);
      g.save();
      g.translate(x, y);
      g.scale(this.flip * z, z);
      g.rotate(0.09 * cos(PI * q));
      g.fillStyle = "#277da8";
      g.beginPath();
      g.moveTo(-50, 4);
      g.lineTo(-100, -33);
      g.lineTo(-92, 34);
      g.closePath();
      g.fill();
      ellipse(0, 0, 82, 51, "#2689bb");
      ellipse(11, 22, 54, 24, "#48c4ef");
      disk(g, 48, -13, 5, "#143a50");
      g.strokeStyle = "#5ccbf0";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-4, -50);
      g.quadraticCurveTo(-19, -86, -37, -74);
      g.moveTo(-4, -50);
      g.quadraticCurveTo(11, -90, 28, -72);
      g.stroke();
      g.restore();
    }
    if (this.progress >= this.riseEnd) {
      const a = clamp((this.progress - this.riseEnd) / 0.12);
      g.globalAlpha = 1 - a;
      for (const p of this.splash)
        disk(
          g,
          p.speed * a * cos(p.angle),
          -22 + p.speed * a * sin(p.angle) + 120 * a * a,
          p.r,
          "#d8faff",
        );
      ring(g, 0, -22, 12 + 115 * a, "#e2faff", 4);
      g.globalAlpha = 1;
    }
  }
}
