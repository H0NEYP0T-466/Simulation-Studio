import type { World } from "../core";
import {
  System,
  type Pen,
  type Marble,
  T,
  dt,
  cos,
  sin,
  abs,
  min,
  max,
  hypot,
  line,
  ring,
  disk,
  text,
} from "./system";

// The bed, impeller pockets and return pipes are separate collision groups.
export class HydroLoop extends System {
  active = 0;
  exits = 0;
  angle = 0;
  nextPickup = 0;
  get load() {
    return this.active / this.c.count;
  }
  get angularSpeed() {
    // Gear the shaft for the installed capacity. Each passing pocket can
    // lift at most one marble, even if a crowd has reached the intake.
    const gear =
      (T * max(5, (this.c.count - 16) / 4)) / (this.c.arms * this.c.duration);
    return gear * Math.sqrt(this.c.speed / 1.63) * (1.01 + 1.36 * this.load);
  }
  constructor(w: World) {
    super(w);
    this.reset();
  }
  reset() {
    this.active = this.exits = this.angle = this.nextPickup = 0;
    for (const b of this.balls) b.hidden = true;
    this.feed(min(16, this.c.count), true);
  }
  feed(n: number, initial = false) {
    for (let i = 0; i < n && this.active < this.c.count; i++) {
      const b = this.balls[this.active++];
      Object.assign(b, {
        x: this.w.rng() * 402 - 201,
        y: initial ? this.w.rng() * 310 + 60 : 358 - this.w.rng() * 35,
        vx: this.w.rng() * 150 - 75,
        vy: -150 - this.w.rng() * 230,
        hidden: false,
        lane: 0,
        tint: this.exits % 3,
        trail: [],
      });
      this.w.dispatch("spawn", b.id);
    }
  }
  pipe(side: number, q: number) {
    const f = min(1, q * 3);
    return {
      x: side * (295 - 295 * (1 - f) ** 3 - 82 * q ** 7),
      y: -357 + 711 * q ** 1.55,
    };
  }
  bed(b: Marble) {
    const r = this.c.radius;
    this.move(b, -this.c.gravity);
    if (abs(b.x) > 237 - r) {
      b.x = Math.sign(b.x) * (237 - r);
      b.vx *= -0.76;
    }
    if (b.y > 398 - r) {
      b.y = 398 - r;
      b.vy = -abs(b.vy);
    }
    const roof = -64 + abs(b.x) * 0.54 + r;
    if (b.y <= roof) {
      b.y = roof;
      b.vx = 0.89 * b.vx - 0.11 * Math.sign(b.x) * 228;
      b.vy = -min(0, b.vy) * 0.18;
    }
    if (b.y < 48) b.vx -= b.x * dt * 8;
  }
  separate(b: Marble) {
    for (let i = 0; i < b.id; i++) {
      const o = this.balls[i];
      if (o.lane && !this.w.result) continue;
      const x = b.x - o.x,
        y = b.y - o.y,
        r = this.c.radius;
      if (abs(x) >= 2 * r || abs(y) >= 2 * r) continue;
      const d = hypot(x, y) || 0.001;
      if (d >= 2 * r) continue;
      const nx = x / d,
        ny = y / d,
        gap = r - d / 2,
        impulse = 0.84 * max(0, (o.vx - b.vx) * nx + (o.vy - b.vy) * ny);
      b.x += gap * nx;
      b.y += gap * ny;
      o.x -= gap * nx;
      o.y -= gap * ny;
      b.vx += nx * impulse;
      b.vy += ny * impulse;
      o.vx -= nx * impulse;
      o.vy -= ny * impulse;
    }
  }
  step() {
    if (this.w.result) {
      for (const b of this.balls) {
        this.move(b, 1350);
        this.separate(b);
        if (b.y > 416 - this.c.radius) {
          b.y = 416 - this.c.radius;
          b.vy = -abs(b.vy) * 0.34;
          b.vx *= 0.96;
        }
        this.box(b, 320, 416);
      }
      return;
    }
    this.angle += dt * this.angularSpeed;
    let pickup: Marble | undefined;
    for (let i = 0; i < this.active; i++) {
      const b = this.balls[i];
      if (!b.lane) {
        this.bed(b);
        this.separate(b);
        if (abs(b.x) < 46 && b.y < 10 && (!pickup || b.y < pickup.y))
          pickup = b;
      } else if (b.lane === 1) {
        const turn = min(T / 2, this.angle - b.ready!);
        b.x = -147 * sin(turn);
        b.y = -210 + 147 * cos(turn);
        if (turn < T / 2) continue;
        b.lane = 2;
        b.ready = this.t;
        b.level = this.exits % 2 ? 1 : -1;
        this.exits++;
        this.cue(b, 7 + (this.exits % 7), true);
        this.feed(4);
        if (this.active === this.c.count) {
          if (!this.finite) {
            this.reset();
            return;
          }
          this.w.finish("OVERSPEED  •  " + this.exits + " OUT", true, b);
          this.w.emit("burst", b);
          for (const o of this.balls) this.launch(o, 515 + this.w.rng() * 380);
          return;
        }
      } else {
        const q = min(1, (this.t - b.ready!) * 1.08);
        Object.assign(b, this.pipe(b.level!, q));
        if (q === 1) {
          b.lane = 0;
          b.vx = -b.level! * 110;
          b.vy = -225;
        }
      }
    }
    if (this.angle >= this.nextPickup) {
      if (pickup) {
        pickup.lane = 1;
        pickup.ready = this.nextPickup;
        this.cue(pickup, 3);
      }
      this.nextPickup += T / this.c.arms;
    }
    this.label =
      (this.load >= 0.7 ? "OVERSPEED" : "BED") +
      " " +
      this.active +
      "  •  " +
      this.exits +
      " OUT  •  " +
      this.angularSpeed.toFixed(1) +
      " RAD/S";
  }
  paint(g: Pen, p: string[]) {
    line(g, -237, 399, 237, 399, "#869db6", 6);
    if (this.w.result) {
      const d = (this.t - this.w.result.at) * 555;
      if (d < 600) ring(g, 0, -210, d, p[0], 6);
      return;
    }
    const hot = this.load >= 0.7 ? "#ff7455" : p[0];
    for (const s of [-1, 1]) {
      line(g, s * 237, 398, s * 237, 64, "#869db6", 6);
      line(g, s * 237, 64, s * 65, -29, "#bdd3df", 7);
      g.beginPath();
      for (let j = 0; j <= 50; j++) {
        const q = this.pipe(s, j / 50);
        g.lineTo(q.x, q.y);
      }
      for (const [width, col] of [
        [32, "#59738c"],
        [26, "#102036"],
      ] as const) {
        g.lineWidth = width;
        g.strokeStyle = col;
        g.stroke();
      }
      text(g, 69 * s, -391, "+4", hot, 22);
      ring(
        g,
        0,
        -210,
        153,
        "#adc8d6",
        6,
        (s * T) / 4 + 0.24,
        (s * T) / 4 + T / 2 - 0.24,
      );
    }
    for (let j = 0; j < this.c.arms; j++) {
      const a = this.angle + ((j + 0.5) * T) / this.c.arms + T / 4;
      g.beginPath();
      for (let i = 0; i <= 10; i++) {
        const r = 25 + i * 11,
          t = a + 0.48 * (1 - i / 10);
        g.lineTo(r * cos(t), -210 + r * sin(t));
      }
      g.strokeStyle = hot;
      g.lineWidth = 9;
      g.stroke();
    }
    disk(g, 0, -210, 28, "#25334b");
    ring(g, 0, -210, 28, hot, 5);
    disk(g, 0, -210, 9, hot);
  }
}
