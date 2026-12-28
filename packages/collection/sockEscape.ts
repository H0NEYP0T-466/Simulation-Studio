import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  PI,
  sin,
  cos,
  max,
  min,
  disk,
  ring,
  hue,
} from "./system";

function ease(v: number) {
  const x = min(1, max(0, v));
  return x * x * (3 - 2 * x);
}
export class SockEscape extends System {
  hideBodies = true;
  readonly phase = this.w.rng() * T;
  readonly spin = this.w.rng() < 0.5 ? -1 : 1;
  readonly unlock = 0.53 + 0.06 * this.w.rng();
  opened = false;
  get door() {
    return ease((this.progress - this.unlock) / 0.15);
  }
  get flight() {
    return ease((this.progress - this.unlock - 0.09) / 0.28);
  }
  get rotation() {
    return this.phase + this.spin * this.a * 1.6;
  }
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const b = this.balls[0],
      f = this.flight,
      r = 82 + 40 * this.c.spread;
    b.x = r * cos(this.rotation) * (1 - f) + f * 222;
    b.y =
      (48 + r * sin(this.rotation)) * (1 - f) - f * 245 - 145 * 4 * f * (1 - f);
    if (this.door > 0.05 && !this.opened) {
      this.opened = true;
      this.cue(b, 3);
    }
    this.label = this.opened ? "DOOR OPEN" : "SPIN CYCLE";
    if (f === 1) {
      this.label = "ESCAPED";
      if (!this.w.result) this.w.finish(this.label, true, b);
    }
  }
  paint(g: Pen) {
    function box(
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
    box(-295, -330, 590, 730, 46, "#fff2d9");
    box(-252, -283, 248, 84, 14, "#17213d");
    for (let i = 0; i < 3; i++)
      disk(g, 72 + i * 76, -241, 25, ["#ff8653", "#ffc33c", "#26dcb0"][i]);
    disk(g, 0, 48, 242, "#111938");
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(0, 48);
      g.rotate(this.rotation * 0.82 + (T * i) / 8);
      g.fillStyle = hue(45 * i, 58);
      g.beginPath();
      g.ellipse(0, -135, 47, 90, 0, 0, T);
      g.fill();
      g.restore();
    }
    const b = this.balls[0],
      f = this.flight;
    const sock = () => {
      g.save();
      g.translate(b.x, b.y);
      g.rotate((1 - f) * 0.21 * sin(this.rotation));
      box(-42, -88, 86, 161, 20, "#ff9f31");
      box(-42, 16, 145, 69, 32, "#ffac36");
      box(-49, -93, 100, 27, 9, "#ffcc55");
      for (const y of [-62, -44]) box(-42, y, 86, 10, 2, "#fa6348");
      for (const x of [-15, 15]) disk(g, x, -12, 6, "#20213a");
      ring(g, 0, 0, 10, "#20213a", 4, 0, PI);
      g.restore();
    };
    if (!f) sock();
    g.save();
    g.translate(-242, 48);
    g.scale(1 - 0.77 * this.door, 1);
    ring(g, 242, 0, 242, "#36bafa", 18);
    g.restore();
    if (f) sock();
  }
}
