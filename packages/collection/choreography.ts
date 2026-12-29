import {
  System,
  type Pen,
  line,
  hue,
  disk,
  max,
  min,
  cos,
  sin,
  T,
  PI,
} from "./system";
export class OrbitDance extends System {
  hideBodies = true;
  get q() {
    return min(1, this.progress / 0.9);
  }
  get turns() {
    return this.q * PI * (0.4 + this.c.speed * 0.4);
  }
  step() {
    const paired = this.c.bead_layout === "Cyclone",
      n = this.balls.length;
    for (const b of this.balls) {
      const arm = paired ? b.id % 2 : b.id % this.c.rings,
        j = paired ? Math.floor(b.id / 2) : Math.floor(b.id / this.c.rings),
        levels = Math.ceil(n / (paired ? 2 : this.c.rings)),
        f = j / max(1, levels - 1);
      const winding =
        T * (arm / (paired ? 2 : this.c.rings) + f * 0.55) +
        this.turns +
        this.variant * 0.3;
      const phase = winding + T * (2 + j) * this.q;
      b.x =
        (paired ? 139 * cos(arm * PI + this.turns) : 0) +
        (paired ? 138 : 286) * f * cos(phase);
      b.y =
        (paired ? 139 * sin(arm * PI + this.turns) : 0) +
        (paired ? 138 : 286) * f * sin(phase);
      b.tint = paired ? 310 + 192 * f : 47 + 180 * f;
      if (!arm && Math.floor(this.q * (2 + j)) > b.lane) this.cue(b, j % 15);
      b.lane = Math.floor(this.q * (2 + j));
    }
    this.label = paired ? "FOLLOW BOTH CENTERS" : "FIND THE ARMS";
    if (this.q === 1 && !this.w.result) this.w.finish("REUNITED");
  }
  paint(g: Pen) {
    const paired = this.c.bead_layout === "Cyclone";
    for (const b of this.balls) {
      const col = hue(b.tint!);
      if (paired) {
        const len = Math.hypot(b.x, b.y);
        const a = Math.atan2(b.y, b.x);
        line(
          g,
          b.x,
          b.y,
          b.x + 18 * sin(a),
          b.y - 18 * cos(a),
          col,
          min(3, len),
        );
      } else if (b.id >= this.c.rings) {
        const p = this.balls[b.id - this.c.rings];
        line(g, b.x, b.y, p.x, p.y, hue(b.tint!, 33), 2);
      }
      disk(g, b.x, b.y, min(9, this.c.radius), col);
    }
  }
}
export class ChromaticHarp extends System {
  hideBodies = true;
  step() {
    const q = min(1, this.progress / 0.92);
    for (const b of this.balls) {
      const f = b.id / max(1, this.balls.length - 1),
        length = 485 - f * 229 * this.c.spread;
      const phase = PI * q * (Math.round(3 * this.c.speed) + b.id),
        angle = 0.085 * sin(phase);
      b.x = 547 * (f - 0.5) + length * sin(angle);
      b.y = -240 + length * cos(angle);
      if (Math.floor(phase / PI) > b.lane) this.cue(b, b.id % 18);
      b.lane = Math.floor(phase / PI);
    }
    this.label = "SOUND ON";
    if (q === 1 && !this.w.result) this.w.finish("IN SYNC");
  }
  paint(g: Pen) {
    line(g, -315, -240, 315, -240, "#5c9ebb", 6);
    for (const b of this.balls) {
      const f = b.id / max(1, this.balls.length - 1),
        col = hue(332 + 226 * f);
      line(g, 547 * (f - 0.5), -240, b.x, b.y, col, 3);
      disk(g, b.x, b.y, min(16, 248 / this.balls.length), col);
      disk(g, b.x - 3, b.y - 4, 3, "white");
    }
  }
}
