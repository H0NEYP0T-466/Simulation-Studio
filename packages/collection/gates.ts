import type { Machine } from "./machines";
import {
  type Marble,
  type Pen,
  dt,
  PI,
  T,
  atan2,
  floor,
  cos,
  sin,
  hypot,
  min,
  max,
  ring,
  line,
  disk,
  text,
} from "./system";

type Opening = { angle: number; radius: number; half: number; ports: number };
export const gated = new Set([
  "aperture_swarm",
  "vernier_lock",
  "index_gate",
  "variable_gate",
]);

// Lanes record actual crossings. A solver correction that pushes a marble
// through a solid arc cannot earn an exit, nor can a return through the gap.
export class Gates {
  exits = 0;
  // The indexed ratchet closes the ports while the feed cam reloads.
  reopen = 0;
  get locked() {
    return (
      this.m.t < this.reopen ||
      (this.tray && !!this.m.chamber && this.m.active === this.m.c.count)
    );
  }
  rings: Opening[] = [];
  tray: boolean;
  constructor(readonly m: Machine) {
    this.tray = m.kind === "aperture_swarm" || m.kind === "vernier_lock";
    if (this.tray) m.wall = m.kind === "vernier_lock" ? 247 : 211;
    this.update();
  }
  update() {
    const { kind: k, c, a, wall, variant } = this.m;
    const phase = a + variant * 0.38,
      half = (c.gap * PI) / 360;
    if (k === "index_gate") {
      const step = floor(a),
        f = min(1, (a - step) * 3.4);
      this.rings = [
        {
          angle:
            PI / 2 +
            variant * 0.25 +
            ((step + f * f * (3 - 2 * f)) * PI) / c.arms,
          ports: c.arms,
          radius: 172,
          half: min(half, 2.3 / c.arms),
        },
      ];
    } else if (k === "variable_gate") {
      this.rings = [
        {
          angle: phase,
          radius: 172,
          ports: 1,
          half: half * (0.62 + 0.38 * cos(a * 2.4)),
        },
      ];
    } else {
      this.rings = [{ angle: phase, radius: wall, half, ports: 1 }];
      if (k === "vernier_lock")
        this.rings.unshift({
          angle: PI - phase * 1.22,
          radius: 157,
          half,
          ports: 1,
        });
    }
  }
  get reward() {
    switch (this.m.kind) {
      case "vernier_lock":
        return 5;
      case "variable_gate":
        return max(1, Math.round((this.rings[0].half * 360) / PI / 17));
      default:
        return 3;
    }
  }
  get label() {
    return this.exits + " OUT  +" + this.reward + " / EXIT";
  }
  feed(b: Marble) {
    const { m } = this;
    if (!m.chamber || m.active >= m.c.count) return;
    this.exits++;
    if (m.kind === "index_gate") {
      const interval = (m.c.duration * 0.52 * this.reward) / m.c.count;
      this.reopen =
        m.t +
        interval *
          max(
            0.1,
            min(1, 1.3 - 5 * (m.progress - (0.7 * m.active) / m.c.count)),
          );
    }
    m.chamber.lastHit = m.t;
    const amount = min(this.reward, m.c.count - m.active);
    for (let i = 0; i < amount; i++) {
      const child = m.balls[m.active++];
      child.hidden = false;
      child.lane = 0;
      child.size = m.chamber.radius;
      child.x = (i - (amount - 1) / 2) * 28;
      child.y = -90;
      child.vx = (m.w.rng() - 0.5) * 460;
      child.vy = 220 + 210 * m.w.rng();
      child.tint = this.exits;
      child.trail = [];
      m.w.dispatch("spawn", child.id);
      m.w.emit("split", b);
    }
  }
  contain(b: Marble) {
    const { m } = this,
      r = b.size ?? m.c.radius;
    let d = hypot(b.x, b.y) || 0.001;
    const nx = b.x / d,
      ny = b.y / d;
    const stop = (limit: number, side: number) => {
      b.x = nx * limit;
      b.y = ny * limit;
      d = limit;
      if (m.bounce(b, nx * side, ny * side)) m.cue(b);
    };
    for (let i = 0; i < this.rings.length; i++) {
      const { angle, half, radius, ports } = this.rings[i];
      if (Math.abs(radius - d) > r + 5 && b.lane <= i === d < radius) continue;
      const open =
        !(this.locked && i === this.rings.length - 1) &&
        cos((atan2(ny, nx) - angle) * ports) >
          cos(ports * max(0.04, half - (r * 0.62) / radius));
      if (b.lane === i) {
        if (open && d >= radius) {
          b.lane++;
          if (b.lane === this.rings.length) this.feed(b);
        } else if (!open && d > radius - r - 4) stop(radius - r - 4, -1);
      } else if (b.lane === i + 1 && d < radius + r + 4) {
        if (open && (!this.tray || (i === 0 && m.active === m.c.count))) {
          if (d < radius) b.lane--;
        } else stop(radius + r + 4, 1);
      }
    }
    if (!this.tray) {
      if (d > m.wall - r) stop(m.wall - r, -1);
      return false;
    }
    // Angled tray shoulders lead to a flat bottom.
    m.box(b, 327, 407);
    if (b.y > 250) {
      const over = Math.abs(b.x) * 0.8 + (b.y - 250) * 0.6 + r - 261.6;
      if (over > 0) {
        const x = Math.sign(b.x) * 0.8;
        b.x -= x * over;
        b.y -= 0.6 * over;
        m.bounce(b, -x, -0.6, 0, 0.48);
      }
    }
    return false;
  }
  paint(g: Pen, p: string[]) {
    if (this.tray) {
      const stroke = "#6e9cb8";
      line(g, -327, -407, 327, -407, stroke, 5);
      line(g, -209, 407, 209, 407, stroke, 5);
      for (const f of [-1, 1]) {
        line(g, 327 * f, -407, 327 * f, 250, stroke, 5);
        line(g, 327 * f, 250, 209 * f, 407, stroke, 5);
      }
    } else ring(g, 0, 0, this.m.wall, "#b6eaff", 5);
    for (const [i, { angle, half, radius, ports }] of this.rings.entries()) {
      const col = p[i % p.length];
      if (this.locked && i === this.rings.length - 1)
        ring(g, 0, 0, radius, "#eba859", 7);
      for (let j = 0; j < ports; j++) {
        const a = angle + (T * j) / ports,
          end = a + T / ports - half;
        ring(g, 0, 0, radius, "#2f465f", 14, a + half, end);
        ring(g, 0, 0, radius + 5, col, 3, a + half, end);
        for (const side of [-1, 1]) {
          const t = a + side * half;
          disk(g, radius * cos(t), radius * sin(t), 7, "#fff0b7");
        }
      }
    }
    if (this.m.kind === "index_gate") {
      const a = this.rings[0].angle;
      disk(g, 0, 0, 24, "#182638");
      ring(g, 0, 0, 24, p[0], 4);
      line(g, 0, 0, 18 * cos(a), 18 * sin(a), p[0], 6);
    }
  }
}

export function sweepLaser(m: Machine, b: Marble, oldX: number, oldY: number) {
  const prev = m.a - m.c.speed * dt;
  const before = oldY * cos(prev) - oldX * sin(prev);
  const after = b.y * cos(m.a) - b.x * sin(m.a);
  if (before > 0 === after > 0) return;
  const sign = after > 0 ? 1 : -1;
  m.chamber?.split(b, -sign * sin(m.a), sign * cos(m.a));
}
export function drawLaser(m: Machine, g: Pen, p: string[]) {
  const x = 305 * cos(m.a),
    y = 305 * sin(m.a);
  line(g, -x, -y, x, y, p[0] + "55", 18);
  line(g, -x, -y, x, y, p[0], 8);
  line(g, -x, -y, x, y, "white", 3);
  disk(g, 0, 0, 32, "#171a29");
  ring(g, 0, 0, 32, p[0], 4);
  text(g, 0, 0, "2×", "white", 23);
}
