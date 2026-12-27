import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  sin,
  cos,
  min,
  max,
  disk,
  hue,
  ring,
} from "./system";

function ease(t: number) {
  const x = max(0, min(1, t));
  return x * x * (3 - 2 * x);
}

export class CloudFish extends System {
  hideBodies = true;
  readonly side: number;
  readonly phase: number;
  readonly cloudX: number;
  hiddenByCloud = false;
  private facing = 1;
  private tilt = 0;
  private turnCue = false;

  constructor(w: World) {
    super(w);
    this.side = w.rng() < 0.5 ? -1 : 1;
    this.phase = w.rng() * T;
    this.cloudX = 90 + 28 * this.c.spread;
    this.step();
  }

  step() {
    const b = this.balls[0];
    const span = 90 + 54 * this.c.spread;
    // Keep a full crossing within the clip even at the slowest swim speed.
    const t = min(1, this.progress * (0.97 + 0.035 * this.c.speed));
    const turn = ease((t - 0.21) / 0.06);
    if (!this.turnCue && turn >= 1) {
      this.turnCue = true;
      this.cue(b, 4);
    }
    const rise = ease((t - 0.23) / 0.38);
    const fly = ease((t - 0.6) / 0.4);
    const x =
      span * (2 * ease(t / 0.24) - 1) - 2 * span * rise + (span + 279) * fly;
    const bob = sin(4 * this.a + this.phase);
    b.x = this.side * x;
    b.y =
      140 -
      53 * ease(t / 0.24) -
      359 * rise +
      22 * ease((t - 0.58) / 0.13) +
      6 * bob;
    this.facing = 1 - 2 * turn + 2 * ease((t - 0.56) / 0.08);
    this.tilt = -0.14 - 0.56 * sin(Math.PI * rise) + 0.08 * bob;
    this.hiddenByCloud = t > 0.6 && Math.abs(x - this.cloudX) < 45;
    this.label = "WHERE DID THE FISH GO?";
    if (t > 0.6 && x - this.cloudX > 67)
      this.w.finish("OUT OF THE CLOUD", true, b);
  }

  paint(g: Pen) {
    g.save();
    g.scale(this.side, 1);
    const water = g.createLinearGradient(0, -64, 0, 335);
    water.addColorStop(0, "#46ceff80");
    water.addColorStop(1, "#2157c480");
    const angle = Math.asin(110 / 216);
    g.beginPath();
    g.arc(0, 128, 216, -Math.PI / 2 + angle, 1.5 * Math.PI - angle);
    g.fillStyle = water;
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = "#fff4d9";
    g.stroke();
    g.beginPath();
    g.ellipse(0, -58, 110, 17, 0, 0, T);
    g.fillStyle = "#46caff";
    g.fill();
    g.stroke();
    for (let i = -7; i <= 7; i++) {
      const a = i * 0.099;
      disk(g, 201 * sin(a), 128 + 201 * cos(a), 13, hue(25 * i + 200));
    }
    for (let i = 0; i < 17; i++) {
      const f =
        (i * 0.618 + this.phase / T + this.t * (0.15 + 0.017 * (i % 4))) % 1;
      const x = 92 * sin(5 * i) + 8 * sin(10 * f + i);
      ring(g, x, 261 - 288 * f, 4 + (i % 6), "#a6efff99", 2);
    }
    const b = this.balls[0];
    g.save();
    g.translate(this.side * b.x, b.y);
    g.scale(this.facing, 1);
    g.rotate(this.tilt);
    const flick = sin(this.a * 8 + this.phase);
    g.beginPath();
    g.moveTo(-29, 0);
    g.lineTo(-67 + 5 * flick, -25);
    g.quadraticCurveTo(-57, 0, -67 + 5 * flick, 25);
    g.closePath();
    g.fillStyle = "#ff7737";
    g.fill();
    g.beginPath();
    g.ellipse(0, 0, 48, 32, 0, 0, T);
    g.fillStyle = "#ffc438";
    g.fill();
    g.beginPath();
    g.ellipse(-13, 7, 18, 10, -0.3 + 0.22 * flick, 0, T);
    g.fillStyle = "#ff8530";
    g.fill();
    disk(g, 24, -6, 12, "#fff8dc");
    disk(g, 27, -6, 7, "#1e1938");
    disk(g, 29, -9, 2.4, "white");
    g.restore();

    // Opaque foreground lobes hide the fish naturally as it passes.
    const x = this.cloudX;
    g.fillStyle = "#fff5dc";
    g.fillRect(x - 77, -253, 154, 51);
    disk(g, x - 77, -253, 51, "#fff5dc");
    disk(g, x + 77, -253, 51, "#fff5dc");
    disk(g, x, -269, 70, "#fff5dc");
    g.restore();
  }
}
