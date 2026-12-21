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
  "apex_spring",
  "tiered_drum",
  "spiral_drum",
  "rocker_drum",
  "trapdoor_drum",
  "aperture_swarm",
  "vernier_lock",
  "index_gate",
  "variable_gate",
]);

// Lanes record actual crossings. A solver correction that pushes a marble
// through a solid arc cannot earn an exit, nor can a return through the gap.
export class Gates {
  exits = 0;
  counts = [0, 0, 0];
  get collector() {
    return (
      this.tray &&
      this.m.kind !== "aperture_swarm" &&
      this.m.kind !== "vernier_lock"
    );
  }
  get spring() {
    return 179 + this.m.c.stroke * 0.31 * cos(this.m.a * 2);
  }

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
    this.tray = !["index_gate", "variable_gate"].includes(m.kind);
    if (this.tray) m.wall = m.kind === "vernier_lock" ? 247 : 211;
    if (this.collector) m.wall = 252;
    this.update();
  }
  update() {
    const { kind: k, c, a, wall, variant } = this.m;
    const phase = a + variant * 0.38,
      half = (c.gap * PI) / 360;
    if (k === "tiered_drum") {
      this.rings = [90, 171, wall].map((radius, i) => ({
        angle: phase * (3 - i) * (i === 1 ? -1 : 1) + i,
        half,
        ports: 1,
        radius,
      }));
    } else if (k === "spiral_drum") {
      this.rings = [87, 165, wall].map((radius, i) => ({
        angle: phase + i * 1.45,
        half: i === 2 ? min(half, 2.5 / c.arms) : 0.58,
        ports: i === 2 ? c.arms : 3,
        radius,
      }));
    } else if (k === "rocker_drum") {
      this.rings = [
        { angle: PI / 2 + 1.02 * sin(phase), radius: wall, half, ports: 2 },
      ];
    } else if (k === "trapdoor_drum") {
      this.rings = [
        {
          angle: phase,
          radius: wall,
          half: min(half, 2.1 / c.arms),
          ports: c.arms,
        },
      ];
    } else if (k === "apex_spring") {
      this.rings = [{ angle: -PI / 2, half, ports: 1, radius: wall }];
    } else if (k === "index_gate") {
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
      case "tiered_drum":
        return 5;
      case "trapdoor_drum":
        return 6;
      case "apex_spring":
        return 8;
      case "vernier_lock":
        return 5;
      case "variable_gate":
        return max(1, Math.round((this.rings[0].half * 360) / PI / 17));
      default:
        return 3;
    }
  }
  get label() {
    if (this.m.kind === "tiered_drum")
      return "GATES " + this.counts.join(" · ");
    if (this.m.kind === "rocker_drum")
      return "A " + this.counts[0] + "  B " + this.counts[1] + "  +3";
    return this.exits + " OUT  +" + this.reward + " / EXIT";
  }
  feed(b: Marble, stage = this.rings.length - 1) {
    const { m } = this;
    if (!m.chamber || m.active >= m.c.count) return;
    const last = stage === this.rings.length - 1;
    if (last) this.exits++;
    const port =
      m.kind === "rocker_drum" && cos(atan2(b.y, b.x) - this.rings[0].angle) < 0
        ? 1
        : stage;
    this.counts[port]++;
    const award = m.kind === "tiered_drum" ? [1, 2, 5][stage] : this.reward;
    if (m.kind === "index_gate" || m.progress < (0.65 * m.active) / m.c.count) {
      const interval = (m.c.duration * 0.52 * award) / m.c.count;
      this.reopen =
        m.t +
        interval *
          max(
            0.1,
            min(1, 1.3 - 5 * (m.progress - (0.7 * m.active) / m.c.count)),
          );
    }
    m.chamber.lastHit = m.t;
    const amount = min(award, m.c.count - m.active);
    for (let i = 0; i < amount; i++) {
      const child = m.balls[m.active++];
      child.hidden = false;
      child.lane = 0;
      child.size = m.chamber.radius;
      child.x = (i - (amount - 1) / 2) * 28;
      child.y = -90;
      child.vx = (m.w.rng() - 0.5) * 460;
      child.vy = 220 + 210 * m.w.rng();
      if (this.rings.length === 3) {
        child.x *= 0.42;
        child.y = -25;
      }
      child.tint = this.exits;
      child.trail = [];
      m.w.dispatch("spawn", child.id);
      m.w.emit("split", b);
    }
  }
  contain(b: Marble) {
    const { m } = this,
      r = b.size ?? m.c.radius;
    if (
      m.kind === "apex_spring" &&
      b.lane === 0 &&
      Math.abs(b.x) < 87 &&
      b.y > this.spring - r
    ) {
      b.y = this.spring - r;
      if (b.vy > 0) {
        b.vy = -min(950, 725 + 145 * sin(m.a * 2) ** 2);
        b.vx = -b.x * 0.96;
        m.cue(b, 12);
      }
    }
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
      const inside = b.lane <= i;
      if (Math.abs(radius - d) > r + 5 && inside === d < radius) continue;
      const theta = atan2(ny, nx);
      const port =
        angle + (Math.round(((theta - angle) * ports) / T) * T) / ports;
      const open =
        !(
          this.locked &&
          (i === this.rings.length - 1 ||
            (m.kind === "tiered_drum" && m.active < m.c.count))
        ) &&
        (m.kind !== "trapdoor_drum" || sin(port) > 0.73) &&
        cos((atan2(ny, nx) - angle) * ports) >
          cos(ports * max(0.04, half - (r * 0.62) / radius));
      if (b.lane === i) {
        if (open && d >= radius) {
          b.lane++;
          if (b.lane === this.rings.length || m.kind === "tiered_drum")
            this.feed(b, i);
        } else if (!open && d > radius - r - 4) stop(radius - r - 4, -1);
      } else if (b.lane === i + 1 && d < radius + r + 4) {
        if (
          open &&
          (!this.tray || (i < this.rings.length - 1 && m.active === m.c.count))
        ) {
          if (d < radius) b.lane--;
        } else stop(radius + r + 4, 1);
      }
    }
    if (!this.tray) {
      if (d > m.wall - r) stop(m.wall - r, -1);
      return false;
    }
    if (this.collector && b.lane === this.rings.length) {
      b.vy += dt * 900;
      if (b.y > 407 - r) {
        b.y = 407 - r;
        b.vy = -Math.abs(b.vy) * 0.32;
        b.vx *= 0.94;
      }
      if (m.kind === "apex_spring" && b.y < -390 + Math.abs(b.x) * 0.44 + r) {
        b.y = -390 + Math.abs(b.x) * 0.44 + r;
        m.bounce(b, -Math.sign(b.x) * 0.4, 0.916);
      }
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
      if (this.m.kind === "apex_spring") {
        for (const f of [-1, 1]) line(g, 0, -390, 327 * f, -246, stroke, 5);
        line(g, -87, this.spring, 87, this.spring, p[1], 9);
        for (let j = 0; j < 6; j++)
          line(
            g,
            j % 2 ? 23 : -23,
            this.spring + ((252 - this.spring) * j) / 6,
            j % 2 ? -23 : 23,
            this.spring + ((252 - this.spring) * (j + 1)) / 6,
            p[0],
            4,
          );
      } else if (!this.collector) line(g, -327, -407, 327, -407, stroke, 5);
      if (this.m.kind === "rocker_drum")
        for (const f of [-1, 1]) line(g, f * 251, 0, f * 327, 0, p[1], 16);
      line(g, -209, 407, 209, 407, stroke, 5);
      for (const f of [-1, 1]) {
        line(
          g,
          327 * f,
          this.collector ? (this.m.kind === "apex_spring" ? -246 : 0) : -407,
          327 * f,
          250,
          stroke,
          5,
        );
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
        if (this.m.kind === "trapdoor_drum") {
          const t = a - half,
            u = radius * cos(t),
            v = radius * sin(t),
            extended = sin(a) > 0.73 && !this.locked;
          line(
            g,
            u,
            v,
            extended
              ? u + 2 * radius * sin(half) * cos(t)
              : radius * cos(a + half),
            extended
              ? v + 2 * radius * sin(half) * sin(t)
              : radius * sin(a + half),
            extended ? p[1] : "#718298",
            11,
          );
        }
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
