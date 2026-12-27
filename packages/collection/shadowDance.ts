import type { World } from "../core";
import { System, type Pen, PI, T, sin, cos, disk, line } from "./system";

type Pose = {
  bend: number;
  lean: number;
  left: number;
  right: number;
  leg: number;
};
export class ShadowDance extends System {
  hideBodies = true;
  private beat = -1;
  readonly phase = this.w.rng() * T;
  readonly delay = 0.07 + 0.15 * this.c.spread;
  pose(time: number): Pose {
    const a =
      (T * Math.max(0, time) * this.c.rounds * this.c.speed) / this.c.duration +
      this.phase;
    return {
      bend: 24 * (1 + sin(2 * a)),
      lean: 25 * sin(a),
      left: -0.65 + 1.2 * sin(a),
      right: 0.65 + 1.2 * cos(a),
      leg: 22 + 28 * (1 + cos(2 * a)),
    };
  }
  step() {
    const beat = Math.floor(this.progress * this.c.rounds * this.c.speed * 4);
    if (beat !== this.beat) {
      this.beat = beat;
      if (this.w.tick) this.cue(this.balls[0]);
    }
    if (this.progress >= 0.86) this.w.finish("DANCE COMPLETE");
  }
  paint(g: Pen) {
    const bg = g.createLinearGradient(0, -640, 0, 640);
    bg.addColorStop(0, "#ffb17d");
    bg.addColorStop(1, "#b74677");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    const floor = 251;
    line(g, -320, floor, 320, floor, "#2a1530", 5);
    const actor = (x: number, p: Pose, color: string, face: boolean) => {
      const hipY = floor - 145 + p.bend,
        shoulderX = x + p.lean,
        shoulderY = hipY - 145,
        headY = shoulderY - 57,
        width = 18;
      const limb = (x1: number, y1: number, x2: number, y2: number) =>
        line(g, x1, y1, x2, y2, color, width);
      limb(x, hipY, shoulderX, shoulderY);
      for (const side of [-1, 1]) {
        const kneeX = x + side * (44 + p.leg * 0.55),
          kneeY = hipY + 66 - p.bend * 0.15;
        limb(x, hipY, kneeX, kneeY);
        limb(kneeX, kneeY, x + side * 64, floor);
        const angle = side < 0 ? p.left : p.right,
          elbowX = shoulderX + side * 62 * cos(angle),
          elbowY = shoulderY + 62 * sin(angle);
        const handX = elbowX + side * 70 * cos(angle - 0.62 * side),
          handY = elbowY + 70 * sin(angle - 0.62 * side);
        limb(shoulderX, shoulderY, elbowX, elbowY);
        limb(elbowX, elbowY, handX, handY);
      }
      const r = this.c.radius * 3.6;
      disk(g, shoulderX, headY, r, color);
      if (face) {
        for (const side of [-1, 1])
          disk(
            g,
            shoulderX + side * r * 0.28,
            headY - r * 0.12,
            4.5,
            "#493324",
          );
      }
    };
    actor(-144, this.pose(this.t), "#ffdc53", true);
    actor(
      142,
      this.pose(this.t - this.delay * this.c.duration),
      "#172439",
      false,
    );
  }
}
