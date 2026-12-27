import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  sin,
  cos,
  ring,
  disk,
  line,
  text,
} from "./system";

const colors = ["#ff5065", "#a878ff", "#42dfae"];
const ease = (p: number) =>
  (1 - cos(Math.PI * Math.max(0, Math.min(1, p)))) / 2;

export class Keys extends System {
  hideBodies = true;
  profiles: number[][] = [];
  lock: number[] = [];
  order: number[] = [];
  round = -1;
  tried = 0;
  unlocked = false;
  lift = 0;
  clock = 0;
  constructor(w: World) {
    super(w);
    this.step();
  }
  private reset(round: number) {
    this.round = round;
    const teeth = [32, 60, 88];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(this.w.rng() * (i + 1));
      [teeth[i], teeth[j]] = [teeth[j], teeth[i]];
    }
    this.profiles = teeth.map((_, i) => [
      ...teeth.slice(i),
      ...teeth.slice(0, i),
    ]);
    this.lock = [...this.profiles[(this.c.seed + round + 2) % 3]];
    this.order = [0, 1, 2].sort(
      (a, b) => Number(this.fits(a)) - Number(this.fits(b)),
    );
    this.tried = 0;
    this.unlocked = false;
  }
  fits(i: number) {
    return this.lock.every((height, j) => this.profiles[i][j] === height);
  }
  get active() {
    return this.order[Math.min(2, Math.floor(this.clock))];
  }
  step() {
    const q = Math.min(0.999999, this.progress) * this.c.rounds;
    if (Math.floor(q) !== this.round) this.reset(Math.floor(q));
    this.clock = (q - this.round) * 3.1;
    const i = this.active,
      p = this.clock - Math.min(2, Math.floor(this.clock));
    this.lift =
      ease((p - 0.07) / 0.43) *
      (this.fits(i) ? 1 : 1 - ease((p - 0.58) / 0.38));
    const b = this.balls[0];
    b.x = (i - 1) * 210 * (1 - this.lift);
    b.y = 166 - 244 * this.lift;
    b.vx = b.vy = 0;
    if (this.clock >= this.tried + 0.5 && this.tried < 3) {
      const id = this.order[this.tried++];
      this.unlocked = this.fits(id);
      this.cue(b, this.unlocked ? 12 : -4, this.unlocked);
      if (this.unlocked && this.round === this.c.rounds - 1)
        this.w.finish("KEY " + (id + 1) + " FITS");
    }
    this.label = this.unlocked ? "UNLOCKED" : "TRY KEY " + (i + 1);
  }
  paint(g: Pen) {
    const sky = g.createLinearGradient(0, -580, 0, 580);
    sky.addColorStop(0, "#10112c");
    sky.addColorStop(1, "#1f3557");
    g.fillStyle = sky;
    g.fillRect(-2000, -2000, 4000, 4000);
    function rect(
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      color: string,
    ) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = color;
      g.fill();
    }
    function teeth(profile: number[], color: string, pad = 0) {
      for (const [i, h] of profile.entries())
        rect(
          (i - 1) * 53 - 22 - pad,
          -h / 2 - pad,
          44 + 2 * pad,
          h + 2 * pad,
          5,
          color,
        );
    }
    const open = ease((this.clock - 2.5) / 0.17);
    g.save();
    g.translate(-99, -173);
    g.rotate(-0.36 * open);
    line(g, 0, 20, 0, -8, "#5482aa", 30);
    ring(g, 99, -8, 99, "#5482aa", 30, Math.PI, T);
    line(g, 198, -8, 198, 22, "#5482aa", 30);
    g.restore();
    rect(-167, -192, 334, 216, 28, "#d88424");
    rect(-167, -192, 334, 203, 28, "#ffc441");
    line(g, -136, -177, 136, -177, "#ffdf79", 7);
    g.save();
    g.translate(0, -78);
    teeth(this.lock, "#131630", 5);
    g.restore();
    for (const [i, profile] of this.profiles.entries()) {
      const color = colors[i];
      g.save();
      if (i === this.active) g.translate(this.balls[0].x, this.balls[0].y);
      else g.translate((i - 1) * 210, 166);
      line(g, 0, 12, 0, 84, color, 19);
      ring(g, 0, 117, 35, color, 14);
      teeth(profile, color);
      text(g, 0, 118, String(i + 1), "#fff9e9", 26);
      g.restore();
    }
    if (open > 0) {
      const f = Math.min(1, (this.clock - 2.5) / 0.51);
      for (let i = 0; i < 30; i++) {
        const a = i * 2.4;
        disk(
          g,
          cos(a) * (66 + 135 * f),
          -78 + sin(a) * (58 + 128 * f) + 90 * f * f,
          5 * (1 - f),
          "#fff8cb",
        );
      }
    }
  }
}
