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
  "grade_drum",
  "flipper_drum",
  "gyro_nodes",
  "chute_drum",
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
  aligned = false;
  nodes = 0;
  completed = 0;
  switches = [0, 0, 0, 0];
  get jackpot() {
    return this.completed * 1500;
  }
  get pinballPoints() {
    return this.exits * 2000;
  }
  track = new Map<number, number>();
  get gyro() {
    return this.m.kind === "gyro_nodes";
  }
  get chute() {
    return this.m.kind === "chute_drum";
  }
  grade(b: Marble) {
    return b.id % 4;
  }
  colorPort(j: number) {
    return ((j % 4) + 4) % 4;
  }
  route(z: number) {
    return { x: 288 * sin(z * 2 * T), y: z * 635 - 303 + 44 * sin(z * 4 * T) };
  }
  ride(b: Marble) {
    const start = this.track.get(b.id);
    if (start === undefined) return false;
    const z = (this.m.t - start) * this.m.c.speed * 0.37;
    const v = this.route(z);
    Object.assign(b, v, { vx: 0, vy: 0 });
    // The four switches are one-way and each crossing can pay only once.
    const i = b.level ?? 0;
    if (i < 4 && z >= (i + 1) / 5) {
      b.level = i + 1;
      const points = i % 2 ? 2 : 1;
      this.switches[i]++;
      this.m.cue(b, 4 * i);
      this.rewardLoad(b, points);
    }
    if (z >= 1) {
      this.completed++;
      this.track.delete(b.id);
      b.vy = 300;
    }
    return true;
  }
  flippers() {
    const { a, c } = this.m;
    return [-1, 1].map((side) => {
      const angle = 0.13 + 0.63 * sin(4 * a + side * 0.5),
        spin = -side * 2.52 * c.speed * cos(4 * a + side * 0.5);
      const x = side * 103,
        y = 146;
      return {
        x,
        y,
        u: x - side * 84 * cos(angle),
        v: y + 84 * sin(angle),
        r: 9,
        index: 0,
        vx: y * spin,
        vy: -x * spin,
        spin,
      };
    });
  }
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
    if (this.gyro) {
      const ports = c.arms;
      this.rings = [
        {
          angle: phase * 1.7,
          half: min(half, 2.3 / ports),
          radius: 115,
          ports,
        },
        { angle: -phase, half: min(half, 2.3 / ports), radius: wall, ports },
      ];
      const aligned =
        cos(ports * phase * 2.7) > cos(ports * this.rings[0].half * 0.44);
      if (
        aligned &&
        !this.aligned &&
        this.m.chamber &&
        this.m.active < c.count
      ) {
        const load = this.m.balls.find((b) => !b.hidden && !b.lane);
        if (load) {
          this.nodes++;
          this.rewardLoad(load, 5);
        }
      }
      this.aligned = aligned;
    } else if (k === "grade_drum" || k === "flipper_drum" || this.chute) {
      this.rings = [
        {
          angle: phase,
          radius: wall,
          half: k === "grade_drum" ? min(0.34, half) : half,
          ports: k === "grade_drum" ? 8 : 2,
        },
      ];
    } else if (k === "tiered_drum") {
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
      case "flipper_drum":
        return 2;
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
    if (this.m.kind === "flipper_drum") return this.pinballPoints + " PTS  +2";
    if (this.gyro) return this.nodes + " ALIGNS  +5";
    if (this.chute)
      return this.track.size + " RIDING  •  " + this.jackpot + " PTS";
    if (this.m.kind === "grade_drum") return this.exits + " OUT  •  4 GRADES";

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
    if (this.chute) {
      this.track.set(b.id, m.t);
      b.level = 0;
      b.trail = [];
      this.reopen = m.t + m.c.duration * 0.025;
      return;
    }
    this.rewardLoad(
      b,
      m.kind === "tiered_drum" ? [1, 2, 5][stage] : this.reward,
    );
  }
  rewardLoad(b: Marble, award: number) {
    const { m } = this;
    if (!m.chamber || m.active >= m.c.count) return;

    if (
      !this.chute &&
      (m.kind === "index_gate" || m.progress < (0.65 * m.active) / m.c.count)
    ) {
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
      if (this.gyro) {
        const t = this.rings[0].angle + (T * (this.nodes + i)) / m.c.arms;
        child.x = 161 * cos(t);
        child.y = 161 * sin(t);
        child.lane = 1;
      }
      child.tint = this.exits;
      child.trail = [];
      m.w.dispatch("spawn", child.id);
      m.w.emit("split", b);
    }
  }
  assist(b: Marble) {
    const { m } = this;
    if (b.lane || this.locked || !m.chamber) return;
    const lag = m.progress - (0.64 * (m.active - 5)) / m.c.count;
    if (lag < 0.055) return;
    // An outward draft entrains the nearest eligible marble stream when
    // discharge falls behind. Only an actual port crossing pays.
    const { angle, ports } = this.rings[0];
    let a = angle + (m.kind === "grade_drum" ? (this.grade(b) * T) / ports : 0);
    if (b.x * cos(a) + b.y * sin(a) < 0) a += PI;
    const strength = min(0.105, (lag - 0.055) * 1.6);
    const u = cos(a),
      v = sin(a),
      omega = m.c.speed;
    b.vx +=
      (min(810, max(-810, 9 * (294 * u - b.x))) - omega * b.y - b.vx) *
      strength;
    b.vy +=
      (min(810, max(-810, 9 * (294 * v - b.y))) + omega * b.x - b.vy) *
      strength;
  }
  contain(b: Marble) {
    const { m } = this,
      r = b.size ?? m.c.radius;
    if (this.track.has(b.id)) return false;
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
        (m.kind !== "grade_drum" ||
          this.colorPort(Math.round(((theta - angle) * ports) / T)) ===
            this.grade(b)) &&
        (!this.gyro || i === 0) &&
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
          (!this.tray ||
            (i < this.rings.length - 1 &&
              (this.gyro || m.active === m.c.count)))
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
    if (this.chute) {
      for (let i = 0; i < 140; i++) {
        const a = this.route(i / 140),
          b = this.route((i + 1) / 140);
        for (const side of [-10, 10])
          line(g, a.x, a.y + side, b.x, b.y + side, "#76d9f7a0", 2);
      }
      for (let i = 1; i <= 4; i++) {
        const { x, y } = this.route(i / 5);
        ring(g, x, y, 19, i % 2 ? p[0] : "#ffd352", 4);
        text(g, x, y - 34, i % 2 ? "1×" : "2×", "white", 17);
      }
    }
    if (this.m.chamber?.burstAt != null) return;
    if (this.m.kind === "flipper_drum")
      for (const { x, y, u, v } of this.m.bars) {
        line(g, x, y, u, v, "#aecae2", 17);
        disk(g, x, y, 15, p[1]);
        disk(g, x, y, 8, "#152339");
      }
    if (this.gyro && this.aligned) {
      const { angle, ports } = this.rings[0];
      for (let i = 0; i < ports; i++) {
        const a = angle + (T * i) / ports;
        line(
          g,
          81 * cos(a),
          81 * sin(a),
          280 * cos(a),
          280 * sin(a),
          "#ffda5d",
          6,
        );
      }
    }
    if (this.tray && !this.gyro) {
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
    } else if (!this.gyro) ring(g, 0, 0, this.m.wall, "#b6eaff", 5);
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
          disk(
            g,
            radius * cos(t),
            radius * sin(t),
            7,
            this.m.kind === "grade_drum" ? (p[j % 4] ?? "#ffad4c") : "#fff0b7",
          );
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
