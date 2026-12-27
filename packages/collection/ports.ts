import { System, type Pen, T, sin, disk } from "./system";
export class Ports extends System {
  hideBodies = true;
  readonly phase = this.w.rng() * T;
  private aligned = false;
  angle = 0;
  step() {
    const f = Math.min(1, this.progress / 0.91);
    const a = this.phase * (1 - f) + T * (this.c.rounds + 1) * f;
    this.angle = 0.36 * sin(a * 2);
    const y = 136 * sin(a);
    this.balls.forEach((b, i) => {
      b.x = i ? 195 : -195;
      b.y = i ? -y : y;
      b.vx = b.vy = 0;
    });
    const hit = Math.abs(y) < this.c.radius && Math.abs(this.angle) < 0.08;
    if (hit && !this.aligned) this.cue(this.balls[0], 9);
    this.aligned = hit;
    this.label = hit ? "PERFECT" : "PAUSE";
    if (f === 1) this.w.finish("PERFECT");
  }
  paint(g: Pen) {
    for (const i of [0, 1]) {
      const b = this.balls[i] ?? { x: 195, y: -this.balls[0].y };
      g.save();
      g.translate(b.x, b.y);
      if (i) g.scale(-1, 1);
      g.fillStyle = this.aligned ? "#5cfad2" : i ? "#af83ff" : "#38baff";
      g.beginPath();
      g.roundRect(-87, -69, 174, 138, 26);
      g.fill();
      disk(g, 0, 0, this.c.radius * 2.2, "#111427");
      g.translate(76, 0);
      g.rotate(i ? -this.angle : this.angle);
      g.fillStyle = this.aligned ? "#50faca" : "#ffbc38";
      g.fillRect(0, -32, 100, 64);
      g.restore();
    }
  }
}
