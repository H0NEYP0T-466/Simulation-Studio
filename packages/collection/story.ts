import { System, type Pen, min, max, T } from "./system";
export const unit = (x: number) => min(1, max(0, x));
export function ease(x: number) {
  const u = unit(x);
  return u * u * (3 - 2 * u);
}
export function box(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  r = 0,
) {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
export function oval(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  a = 0,
) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, w, h, a, 0, T);
  g.fill();
}
export function poly(g: Pen, c: string, ...points: number[]) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  g.fill();
}
export function sky(g: Pen, top: string, bottom: string) {
  const grad = g.createLinearGradient(0, -540, 0, 420);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(-1600, -1600, 3200, 3200);
}
export abstract class Story extends System {
  hideBodies = true;
  stage = 0;
  abstract ending: string;
  abstract beats: number[];
  get q() {
    return unit(this.progress / (0.9 - 0.055 * Math.tanh(this.c.speed - 1)));
  }
  step() {
    const q = this.q;
    while (this.stage < this.beats.length && q >= this.beats[this.stage]) {
      this.cue(
        this.balls[this.stage % this.balls.length],
        (this.stage * 3) % 15,
      );
      this.stage++;
    }
    if (q === 1 && !this.w.result) this.w.finish(this.ending);
  }
  abstract paint(g: Pen, p: string[]): void;
}
