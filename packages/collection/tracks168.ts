import { System, type Pen, disk, line, sin, min, max, T, hue } from "./system";
export class SquareTracks extends System {
  hideBodies = true;
  phase(i: number) {
    return (
      (min(1, this.progress / 0.91) - 1) * (Math.round(3 * this.c.speed) + i) +
      this.variant * 0.03 * (1 - min(1, this.progress / 0.91))
    );
  }
  point(i: number, f: number) {
    const s = 274 - (224 * this.c.spread * i) / max(1, this.balls.length - 1),
      t = 4 * (f - Math.floor(f));
    return {
      x: s * (1 - 2 * min(1, max(0, t - 1)) + 2 * max(0, t - 3)),
      y: s * (-1 + 2 * min(1, t) - 2 * min(1, max(0, t - 2))),
    };
  }
  step() {
    for (const b of this.balls) {
      const f = this.phase(b.id),
        corner = Math.floor(f * 4);
      if (corner > b.lane) this.cue(b, b.id % 12);
      b.lane = corner;
      Object.assign(b, this.point(b.id, f));
    }
    this.label = "WATCH THE CORNERS";
    if (this.progress >= 0.91 && !this.w.result) this.w.finish("ALIGNED");
  }
  paint(g: Pen) {
    for (const b of this.balls) {
      const s = this.point(b.id, 0).x,
        c = hue(48 - (218 * b.id) / this.balls.length);
      g.strokeStyle = "#34324c";
      g.lineWidth = 2;
      g.strokeRect(-s, -s, 2 * s, 2 * s);
      let prev: { x: number; y: number } = b;
      g.save();
      for (let j = 1; j <= 20; j++) {
        const p = this.point(b.id, this.phase(b.id) - j * 0.007);
        g.globalAlpha = 1 - j / 21;
        line(g, prev.x, prev.y, p.x, p.y, c, 7);
        prev = p;
      }
      g.restore();
      disk(g, b.x, b.y, min(this.c.radius, 10), c);
    }
  }
}
export class MovingGates extends System {
  hideBodies = true;
  center = 0;
  lock = false;
  step() {
    const a =
        T *
        (min(1, this.progress / 0.91) - 1) *
        (this.c.rounds + 0.12 * this.variant),
      b = this.balls[0];
    this.center = 92 * sin(0.5 * a);
    b.x = 246 * sin(a);
    b.y = 90 * sin(a * 1.5);
    const lock = Math.abs(b.x - this.center) + this.c.radius < 57;
    if (lock && !this.lock) this.cue(b, 6, true);
    this.lock = lock;
    this.label = lock ? "PERFECT" : "PAUSE";
    if (this.progress >= 0.91 && !this.w.result) this.w.finish("PERFECT");
  }
  paint(g: Pen) {
    for (const x of [this.center - 57, this.center + 57])
      line(g, x, -218, x, 218, "#3de3ac", 17);
    const b = this.balls[0];
    disk(g, b.x, b.y, this.c.radius, this.lock ? "#31dcb1" : "#ffc637");
    disk(g, b.x - 4, b.y - 5, 4, "white");
  }
}
