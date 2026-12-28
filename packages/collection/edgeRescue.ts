import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  sin,
  cos,
  line,
  disk,
  ring,
  dt,
  min,
  max,
} from "./system";
export class ClockHands extends System {
  hideBodies = true;
  angles = [0, 0];
  lock = false;
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    const q = min(1, this.progress / 0.91);
    const phase = T * (q - 1) * (this.c.rounds + 0.13 * this.variant);
    this.angles = [phase, phase * 0.5];
    const aligned = this.angles.every((a) => cos(a) > 0.997);
    if (aligned && !this.lock) this.cue(this.balls[0], 7, true);
    this.lock = aligned;
    this.label = aligned ? "PERFECT" : "PAUSE";
    if (q === 1 && !this.w.result) this.w.finish("MIDNIGHT");
  }
  paint(g: Pen) {
    ring(g, 0, 0, 295, "#324166", 5);
    for (let i = 0; i < 12; i++)
      disk(
        g,
        269 * sin((T * i) / 12),
        -269 * cos((T * i) / 12),
        9,
        i ? "#faf3dc" : "#5ceec7",
      );
    this.angles.forEach((a, i) =>
      line(
        g,
        0,
        0,
        (245 - 47 * i) * sin(a),
        -(245 - 47 * i) * cos(a),
        this.lock ? "#5ceec7" : i ? "#57caff" : "#ffcb51",
        this.c.radius * 1.65,
      ),
    );
    disk(g, 0, 0, 28, "#fff6dc");
  }
}
export class EdgeRescue extends System {
  hideBodies = true;
  state: "push" | "catch" | "fall" = "push";
  paw = -50;
  caught = 0;
  readonly delay = 0.57 + 0.025 * this.variant;
  constructor(w: World) {
    super(w);
    const b = this.balls[0];
    b.x = 18;
    b.y = 80;
    b.vx = b.vy = 0;
  }
  step() {
    if (this.w.result) return;
    const b = this.balls[0],
      q = this.progress;
    if (this.state === "push") {
      b.vx = (317 * this.c.speed) / this.c.duration;
      b.x += dt * b.vx;
      this.paw = min(b.x - 55, 320 * this.c.spread - 70);
      if (b.x > 218) {
        this.state = "fall";
        this.cue(b, 2);
      } else if (q >= this.delay) {
        if (b.x <= 320 * this.c.spread - 32) {
          this.state = "catch";
          this.caught = b.x;
          this.cue(b, 8);
        } else this.state = "fall";
      }
    }
    if (this.state === "catch") {
      const u = min(1, (q - this.delay) / 0.24);
      b.x = this.caught - 62 * u * u * (3 - 2 * u);
      this.paw = b.x - 55 + 116 * min(1, u * 4);
      b.vx = 0;
      if (q >= 0.91) this.w.finish("SAVED", true, b);
    } else if (this.state === "fall") {
      if (b.x <= 218) b.x += dt * b.vx;
      else {
        b.vy += dt * this.c.gravity;
        b.y += dt * b.vy;
        b.x += dt * b.vx;
      }
      if (b.y > 440 || q >= 0.92)
        this.w.finish(b.x > 218 ? "DROPPED" : "OUT OF REACH", true, b);
    }
    this.label =
      this.state === "push"
        ? "ONE MORE NUDGE"
        : this.state === "catch"
          ? "GOT IT"
          : "TOO FAR";
  }
  paint(g: Pen) {
    const b = this.balls[0],
      sky = g.createLinearGradient(0, -480, 0, 480);
    sky.addColorStop(0, "#524388");
    sky.addColorStop(1, "#fc9372");
    g.fillStyle = sky;
    g.fillRect(-1200, -1200, 2400, 2400);
    g.fillStyle = "#57293b";
    g.fillRect(-360, 140, 578, 47);
    g.fillRect(149, 185, 39, 310);
    for (const x of [-250, -95]) {
      g.fillStyle = "#ff933d";
      g.beginPath();
      g.moveTo(x - 54, -96);
      g.lineTo(x, -194);
      g.lineTo(x + 54, -96);
      g.fill();
    }
    disk(g, -172, -55, 123, "#ffc444");
    for (const x of [-218, -126]) {
      disk(g, x, -74, 37, "#fff5d9");
      disk(g, x + 10, -70, 21, "#21182d");
      disk(g, x + 14, -79, 7, "white");
    }
    g.beginPath();
    g.arc(-172, -28, 35, 0.15, Math.PI - 0.15);
    g.strokeStyle = "#341931";
    g.lineWidth = 6;
    g.stroke();
    const heart = (x: number, y: number, r: number) => {
      g.fillStyle = "#ff4963";
      disk(g, x - r, y, r * 1.2, g.fillStyle);
      disk(g, x + r, y, r * 1.2, g.fillStyle);
      g.beginPath();
      g.moveTo(x - 2 * r, y + 0.6 * r);
      g.lineTo(x, y + 2.7 * r);
      g.lineTo(x + 2 * r, y + 0.6 * r);
      g.fill();
    };
    g.save();
    g.translate(b.x, b.y);
    g.rotate(min(1.7, max(0, b.y - 80) * 0.006));
    ring(g, 57, 0, 35, "#fff6e3", 16);
    g.fillStyle = "#fff6e3";
    g.beginPath();
    g.roundRect(-55, -60, 110, 120, 20);
    g.fill();
    heart(0, -12, 13);
    g.restore();
    line(g, -115, 60, this.paw, 83, "#ffae34", 51);
    disk(g, this.paw, 83, 31, "#ffcd54");
    if (this.state === "catch" && this.progress > 0.78)
      heart(-155, -220 - 120 * (this.progress - 0.78), 18);
  }
}
