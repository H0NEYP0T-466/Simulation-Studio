import type { World } from "../core";
import {
  System,
  T,
  type Pen,
  cos,
  sin,
  min,
  max,
  floor,
  disk,
  line,
  type Marble,
  ring,
  dt,
} from "./system";

export class Harvest extends System {
  targets: { angle: number; radius: number }[] = [];
  seeker = { x: 0, y: 0 };
  constructor(w: World) {
    super(w);
    const lanes = min(this.c.rings, this.c.count);
    let left = this.c.count;
    for (let i = 0; i < lanes; i++) {
      const radius = 294 - (195 * i) / max(1, lanes - 1);
      const phase = T * w.rng();
      const direction = w.rng() < 0.5 ? 1 : -1;
      const n = max(
        1,
        min(
          left - (lanes - i - 1),
          Math.round(
            (left * radius) /
              ((radius + (lanes === 1 ? 294 : 99)) * 0.5 * (lanes - i)),
          ),
        ),
      );
      for (let j = 0; j < n; j++) {
        // Alternate between the two halves. This visits every bead once, including odd rings.
        const slot =
          this.c.orbit_shape === "Crosscourt"
            ? floor(j / 2) + (j % 2) * Math.ceil(n / 2)
            : j;
        this.targets.push({
          angle: phase + (direction * T * slot) / n,
          radius,
        });
      }
      left -= n;
    }
    if (this.c.orbit_shape !== "Ellipse") this.targets.reverse();
    this.step();
  }
  wave(angle: number, radius: number) {
    const u = angle + this.t * 0.29;
    const r =
      radius * (0.94 + 0.06 * cos(6 * u + this.variant * T - this.t * 1.9));
    return { x: r * cos(u), y: r * sin(u) * this.c.spread };
  }
  getPoint(i: number) {
    if (i < 0) return { x: 0, y: 0 };
    const { angle, radius } = this.targets[i];
    if (this.c.orbit_shape === "Wave") return this.wave(angle, radius);
    return { x: radius * cos(angle), y: radius * sin(angle) * this.c.spread };
  }
  step() {
    const { w, c } = this;
    if (w.score === c.count) {
      for (const b of this.balls) {
        if (b.hidden) continue;
        this.move(b, 130);
        if (Math.hypot(b.x, b.y) > 505) b.hidden = true;
      }
      return;
    }
    const q = min(c.count, (this.progress * c.count) / 0.865);
    const i = floor(q),
      a = this.getPoint(i - 1),
      b = this.getPoint(min(i, c.count - 1));
    this.seeker = {
      x: a.x + (q - i) * (b.x - a.x),
      y: a.y + (q - i) * (b.y - a.y),
    };
    while (w.score < i) {
      const orb = this.balls[w.score];
      this.cue(orb, 4 + (w.score % 13), true);
    }
    for (const orb of this.balls) {
      if (orb.id >= w.score) Object.assign(orb, this.getPoint(orb.id));
      else {
        const angle = this.a + orb.id * 2.4,
          r = 8 * Math.sqrt(orb.id);
        const blend = min(1, dt * 21);
        orb.x += blend * (r * cos(angle) - orb.x);
        orb.y += blend * (r * sin(angle) - orb.y);
        orb.size = c.radius * 0.6;
      }
    }
    this.label = c.count - w.score + " ORBS LEFT";
    if (w.score === c.count) {
      for (const orb of this.balls) this.launch(orb, 170 + w.rng() * 430);
      w.finish(w.score + " / " + c.count);
    }
  }
  paint(g: Pen) {
    if (this.w.score === this.c.count) return;
    for (const r of new Set(
      this.targets.slice(this.w.score).map((t) => t.radius),
    )) {
      g.beginPath();
      if (this.c.orbit_shape === "Wave") {
        for (let j = 0; j <= 108; j++) {
          const p = this.wave((T * j) / 108, r);
          g.lineTo(p.x, p.y);
        }
      } else g.ellipse(0, 0, r, r * this.c.spread, 0, 0, T);
      g.strokeStyle = "#97c3ea60";
      g.lineWidth = 3;
      g.stroke();
    }
    if (this.c.orbit_shape === "Crosscourt" && this.w.score > 0) {
      const last = this.getPoint(this.w.score - 1);
      line(g, last.x, last.y, this.seeker.x, this.seeker.y, "#ffe4aa98", 6);
      ring(g, last.x, last.y, 15, "#91eeffc9", 3);
    }
    disk(g, this.seeker.x, this.seeker.y, 14, "white");
    ring(g, this.seeker.x, this.seeker.y, 20, "#ffd794", 3);
  }
}

// A guided pressure tube. Return strokes run in the tube, spilled bodies
// follow ballistic arcs into side racks. The dome opens under load.
export class PressureColumn extends System {
  initial = min(7, this.c.count);
  active = this.initial;
  vent?: number;
  sides = [0, 0];
  dome(b: Marble) {
    if (b.y >= -80) return;
    const r = Math.hypot(b.x, b.y + 80);
    const limit = 277 - (b.size ?? this.c.radius);
    if (r <= limit) return;
    const nx = b.x / r,
      ny = (b.y + 80) / r;
    b.x = limit * nx;
    b.y = -80 + limit * ny;
    this.bounce(b, -nx, -ny);
  }
  get open() {
    return this.active >= this.c.count / 2;
  }
  constructor(w: World) {
    super(w);
    for (const b of this.balls) {
      b.hidden = b.id >= this.initial;
      b.x = w.rng() * 156 - 78;
      b.y = w.rng() * 268;
      b.vx = w.rng() * 98 - 49;
      b.vy = -350 - w.rng() * 155;
      b.ready = this.c.duration * w.rng() * 0.08;
    }
  }
  step() {
    const { w, c } = this;
    if (this.vent !== undefined) {
      const f = (this.t - this.vent) / max(dt, c.duration - this.vent);
      for (const b of this.balls) {
        this.move(b, c.gravity);
        this.box(b, 275, 350);
        this.dome(b);
      }
      if (f >= 0.52) w.finish(c.count + " VENTED");
      return;
    }
    const total = this.active;
    for (let i = 0; i < total; i++) {
      const b = this.balls[i];
      if (b.lane === 2) continue;
      if (b.lane === 1) {
        this.move(b, c.gravity + 625);
        this.dome(b);
        if (Math.abs(b.x) > 260) {
          b.x = Math.sign(b.x) * 260;
          b.vx *= -0.75;
        }
        const s = b.x > 0 ? 1 : 0;
        const y = 328 - 31 * floor(this.sides[s] / 5);
        if (b.y > y) {
          b.x = (s ? 1 : -1) * (127 + 31 * (this.sides[s]++ % 5));
          b.y = y;
          b.lane = 2;
          b.size = 15;
        }
        continue;
      }
      this.move(b, -(c.gravity + 200) * c.speed);
      if (Math.abs(b.x) > 95) {
        b.x = Math.sign(b.x) * 95;
        b.vx *= -1;
      }
      const ceiling = this.open ? -310 : -79;
      if (b.y > 318) {
        b.y = 318;
        b.vy = -Math.abs(b.vy);
      }
      if (b.y > ceiling) continue;
      b.y = ceiling;
      b.vy = 316 + 178 * w.rng();
      if (this.t < b.ready! || this.active === c.count) continue;
      b.ready = this.t + c.duration * 0.065;
      const orb = this.balls[this.active++];
      orb.x = b.x;
      orb.y = b.y;
      orb.trail = [];
      orb.hidden = false;
      orb.vx = w.rng() * 260 - 130;
      orb.vy = 250 + 210 * w.rng();
      orb.ready = b.ready;
      if (orb.id % 3 !== 0) {
        orb.lane = 1;
        orb.vx = (orb.id % 2 ? 1 : -1) * (244 + 70 * w.rng());
        orb.vy = -120 * w.rng();
      }
      w.emit("split", b);
    }
    this.label =
      this.active +
      " / " +
      c.count +
      (this.open ? "  •  DOME OPEN" : "  •  CHARGING");
    if (this.active === c.count) {
      this.vent = this.t;
      for (const b of this.balls) {
        b.vx = Math.sign(b.x) * 320;
        b.vy = -100 - w.rng() * 320;
      }
      w.emit("burst", this.balls[0]);
    }
  }
  paint(g: Pen, p: string[]) {
    const edge = "#c7dded";
    g.fillStyle = "#c1efff16";
    g.fillRect(-100, -76, 200, 396);
    for (const side of [-1, 1]) {
      const x = side * 277;
      line(g, x, -80, x, 350, edge, 8);
      line(g, x, 350, 0, 350, edge, 9);
      line(g, x, -80, this.open ? side * 102 : 0, -80, edge, 6);
      if (this.vent === undefined)
        line(g, side * 104, -80, side * 104, 325, "#97eaff77", 6);
    }
    ring(g, 0, -80, 277, edge, 6, T / 2, T);
    ring(
      g,
      0,
      -80,
      277,
      p[0],
      7,
      T / 2,
      T / 2 + ((T / 2) * this.active) / this.c.count,
    );
    if (this.vent === undefined) {
      for (let i = 0; i < 3; i++) {
        const y = 286 - i * 135;
        line(g, -115, y, 115, y, "#2d485f", 17);
        line(g, -107, y - 4, 107, y - 4, p[1], 4);
      }
      line(g, -90, 322, 90, 322, "white", 10);
    }
  }
}
