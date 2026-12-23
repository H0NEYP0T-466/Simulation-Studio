import type { World } from "../core";
import { Cascade } from "./orbits";
import {
  type Marble,
  type Pen,
  T,
  abs,
  cos,
  sin,
  hypot,
  min,
  max,
  dt,
  ring,
  line,
  disk,
  text,
} from "./system";

export const prismColors = [
  "#59eaff",
  "#ff4162",
  "#ffe76c",
  "#50ed9c",
  "#b776ff",
];

// Project a ray into the interior and reflect only approaching contacts.
function reflect(b: Marble, nx: number, ny: number) {
  const normal = (b.vx * nx + b.vy * ny) / (nx * nx + ny * ny);
  if (normal >= 0) return false;
  b.vx -= 2 * normal * nx;
  b.vy -= 2 * normal * ny;
  return true;
}

export class PrismRain extends Cascade {
  strikes = 0;
  halfWidth = 232;
  top = -320;
  floor = 325;
  focal = 92;
  slots: { x: number; y: number }[] = [];
  get shower() {
    return this.c.prism_exit === "Shower";
  }
  get goal() {
    return this.shower ? max(1, this.c.count - 1) : this.c.strike_goal;
  }
  get radius() {
    return min(this.c.radius, Math.sqrt(64000 / this.c.count));
  }
  get flying() {
    return min(this.c.count, 128);
  }
  get velocity() {
    // At high loads each additional hit banks a twin along the rim.
    const trips =
      Math.log2(min(this.flying, this.goal + 1)) +
      max(0, this.goal + 1 - this.flying) / this.flying;
    return min(
      3400,
      (max(0.5, trips - 0.45) * 1210 * (0.85 + this.c.speed * 0.1)) /
        (this.c.duration * 0.6),
    );
  }
  bowl(x: number) {
    return this.floor - (x * x) / (4 * this.focal);
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.hidden = b.id !== 0;
      b.size = this.radius;
      b.x = 0;
      b.y = this.floor - this.focal;
    }
    this.launchDown(this.balls[0]);
    if (this.c.count > this.flying) {
      // Staggered rows with outermost sites occupied first. This keeps the
      // crowd bounded without a quadratic solver for hundreds of marbles.
      const r = this.radius,
        slots = [];
      for (
        let j = 0, y = this.top + r;
        y <= this.floor - r;
        j++, y += r * Math.sqrt(3)
      ) {
        for (
          let x = -this.halfWidth + r + (j % 2) * r;
          x <= this.halfWidth - r;
          x += 2 * r
        ) {
          const clearance = min(
            this.halfWidth - abs(x),
            y - this.top,
            this.bowl(x) - y,
          );
          if (clearance >= r - 0.001)
            slots.push({ x, y, rank: clearance + w.rng() * r * 1.6 });
        }
      }
      this.slots = slots.sort((a, b) => a.rank - b.rank);
    }
  }
  launchDown(b: Marble) {
    const angle = (this.w.rng() - 0.5) * 1.16;
    b.vx = this.velocity * sin(angle);
    b.vy = this.velocity * cos(angle);
  }
  strike(b: Marble) {
    this.strikes++;
    const tone = min(4, Math.floor((b.x / this.halfWidth + 1) * 2.5));
    b.tint = tone;
    this.launchDown(b);
    if (this.active < this.c.count) {
      const child = this.balls[this.active++];
      child.hidden = false;
      child.trail = [];
      child.tint = tone;
      const parked = this.slots[child.id - this.flying];
      if (parked) {
        child.x = parked.x;
        child.y = parked.y;
        child.vx = child.vy = 0;
        child.lane = 1;
      } else {
        child.x = b.x;
        child.y = b.y;
        this.launchDown(child);
      }
      this.w.emit("split", b);
    } else this.cue(b, 7);
  }
  step() {
    if (this.released !== undefined) {
      if (this.shower) return this.scatter();
      for (const b of this.balls) {
        if (b.hidden) continue;
        const d = dt / max(0.1, this.c.duration - this.released);
        b.vy -= 1620 * d;
        b.x += b.vx * d;
        b.y += b.vy * d;
        if (abs(b.x) > this.halfWidth) {
          b.x = Math.sign(b.x) * this.halfWidth;
          b.vx *= -0.82;
        }
        if (b.y < -510) {
          b.y = -510;
          b.hidden = true;
        }
      }
      return;
    }
    const n = min(this.active, this.flying),
      r = this.radius;
    for (let i = 0; i < n; i++) {
      const b = this.balls[i];
      b.x += dt * b.vx;
      b.y += dt * b.vy;
      if (abs(b.x) > this.halfWidth - r) {
        b.x = Math.sign(b.x) * (this.halfWidth - r);
        reflect(b, -Math.sign(b.x), 0);
      }
      if (b.y > this.bowl(b.x) - r) {
        b.y = this.bowl(b.x) - r;
        if (reflect(b, -b.x / (2 * this.focal), -1)) {
          this.cue(b, 2);
          // A small upward bias avoids indefinitely grazing the bowl.
          if (b.vy > -0.45 * this.velocity) {
            b.vy = -0.6 * this.velocity;
            b.vx = Math.sign(b.vx) * 0.8 * this.velocity;
          }
        }
      }
      if (b.y <= this.top + r && b.vy < 0) {
        b.y = this.top + r;
        this.strike(b);
        if (this.strikes >= this.goal) break;
      }
    }
    this.label =
      "STRIKES " + this.strikes + "  •  " + this.active + " / " + this.c.count;
    if (this.strikes >= this.goal) {
      this.release(this.label);
      if (!this.shower)
        for (const b of this.balls) {
          b.vx *= 0.48;
          b.vy = -180 - this.w.rng() * 530;
        }
    }
  }
  paint(g: Pen) {
    const w = this.halfWidth,
      top = this.top;
    if (this.released !== undefined && this.shower) return;
    for (const side of [-w, w])
      line(g, side, top, side, this.bowl(side), "#ccecff", 5);
    if (this.released !== undefined) {
      const f = (this.t - this.released) * 2.8;
      if (f < 1)
        for (let i = 0; i < 66; i++) {
          const y = top - 112 * f * Math.sin(i * 3.4);
          line(
            g,
            -w + 7 * i,
            y,
            -w + 7 * i + 3,
            y + 10 * f,
            prismColors[i % 5],
            3,
          );
        }
      return;
    }
    for (let x = -w; x < w; x += 4)
      line(g, x, this.bowl(x), x + 4, this.bowl(x + 4), "#9edaf3", 4);
    for (let i = 0; i < 5; i++) {
      const x = -w + (2 * w * i) / 5;
      g.fillStyle = prismColors[i];
      g.fillRect(x, top - 10, (2 * w) / 5, 12);
      if (!this.shower) {
        line(g, x, top - 11, x + w / 5, top - 33, "#a1d8f4", 3);
        line(g, x + w / 5, top - 33, x + (2 * w) / 5, top - 11, "#a1d8f4", 3);
      }
    }
    if (!this.shower) {
      ring(g, 0, this.floor - this.focal, 13, "#ffd364");
      text(g, 21, this.floor - this.focal, "F", "#ffd364", 15);
    }
  }
}

export class Hourglass extends Cascade {
  height = 324;
  get shower() {
    return false;
  }
  width(y: number) {
    return hypot(this.c.gap, 0.61 * y);
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.hidden = b.id > 0;
      b.size = this.c.radius;
      b.x = b.y = 0;
    }
    const v = this.speed,
      a = 0.55 * (w.rng() - 0.5);
    this.balls[0].vx = v * cos(a);
    this.balls[0].vy = v * sin(a);
  }
  get speed() {
    return min(
      1600,
      (max(1, Math.log2(this.c.count)) * 320 * (0.84 + 0.1 * this.c.speed)) /
        (0.75 * this.c.duration),
    );
  }
  turn(b: Marble, sign: number) {
    const angle = Math.atan2(b.vy, b.vx) + sign * (0.25 + 0.73 * this.w.rng());
    b.vx = this.speed * cos(angle);
    b.vy = this.speed * sin(angle);
  }
  wall(b: Marble) {
    const width = this.width(b.y),
      side = Math.sign(b.x),
      r = b.size!;
    if (abs(b.x) <= width - r) return;
    const slope = (0.61 ** 2 * b.y) / width;
    b.x = side * (width - r);
    if (this.released !== undefined) {
      // Guide the draining load along the converging side. It keeps its
      // downward momentum as it enters the diverging half of the channel.
      b.vx = side * min(0, slope) * b.vy;
      return;
    }
    if (!reflect(b, -side, slope)) return;
    if (this.active >= this.c.count) return;
    const child = this.balls[this.active++];
    child.hidden = false;
    child.trail = [];
    child.x = b.x;
    child.y = b.y;
    child.vx = b.vx;
    child.vy = b.vy;
    this.turn(b, 1);
    this.turn(child, -1);
    for (const ball of [b, child]) {
      reflect(ball, -side, slope);
      // Break tangent orbits, preserving speed.
      if (abs(ball.vx) < this.speed * 0.25) {
        ball.vx = -side * 0.5 * this.speed;
        ball.vy = Math.sign(ball.vy) * Math.sqrt(0.75) * this.speed;
      }
    }
    this.w.emit("split", b);
  }
  step() {
    const n = this.active;
    for (let i = 0; i < n; i++) {
      const b = this.balls[i];
      if (b.hidden) continue;
      if (this.released !== undefined) {
        const d = dt / max(0.1, this.c.duration - this.released);
        b.vy += d * 2060;
        b.x += d * b.vx;
        b.y += d * b.vy;
        if (b.y > 490) {
          b.y = 490;
          b.hidden = true;
          continue;
        }
        if (b.y < this.height) this.wall(b);
        continue;
      }
      b.x += dt * b.vx;
      b.y += dt * b.vy;
      if (abs(b.y) > this.height - this.c.radius) {
        b.y = Math.sign(b.y) * (this.height - this.c.radius);
        reflect(b, 0, -Math.sign(b.y));
        this.cue(b, 3);
      }
      this.wall(b);
    }
    this.label =
      "SPLITS " + this.w.score + "  •  " + this.active + " / " + this.c.count;
    if (this.active === this.c.count && this.released === undefined) {
      this.release(this.label);
      for (const b of this.balls) {
        b.vy = 110 + this.w.rng() * 320;
        b.vx *= 0.2;
      }
    }
  }
  paint(g: Pen, p: string[]) {
    if (this.released !== undefined) {
      const age = (this.t - this.released) * 2;
      if (age < 1)
        for (let i = 0; i < 28; i++) {
          const a = (i * T) / 28;
          line(
            g,
            360 * age * cos(a),
            360 * age * sin(a),
            470 * age * cos(a),
            470 * age * sin(a),
            "#b6e8ff7f",
            3,
          );
        }
    } else
      for (const side of [-1, 1]) {
        line(
          g,
          -side * 0.61 * this.height,
          -this.height,
          side * 0.61 * this.height,
          this.height,
          "#ffce7544",
          2,
        );
        line(
          g,
          -this.width(this.height),
          side * this.height,
          this.width(this.height),
          side * this.height,
          "#ffce7522",
          2,
        );
      }
    for (const side of [-1, 1])
      for (let y = -this.height; y < this.height; y += 6)
        line(
          g,
          side * this.width(y),
          y,
          side * this.width(y + 6),
          y + 6,
          p[0],
          4,
        );
    disk(g, 0, 0, 4, "#ffcf80");
    ring(g, 0, 0, 11, p[1]);
  }
}
