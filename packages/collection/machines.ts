import { RotorField, fieldNames } from "./rotorFields";
import { field, transfer, drawField } from "./machineLattice";
import { pluck } from "./orchestra";
import { recordWakeHit, type StrikeBloom } from "./impactWakes";
import { wakeForce, drawWakeRotor } from "./wakes";
import { Reservoir, reservoirs } from "./reservoir";
import { DrumLayout, drumLayout } from "./drumLayouts";
import {
  lightBand,
  lightColor,
  shellColors,
  shellAt,
  growthColors,
  growthScale,
  inkAt,
  inkColors,
} from "./rotorFixtures";
import { FeedPivot } from "./feed";
import { paddle } from "./paddles";
import {
  isCapsule,
  direction,
  stream,
  carousel,
  fieldNodes,
  orbitingPoles,
  compassAngle,
  spiralAngle,
  drawCarousel,
  capsuleOffset,
} from "./carousels";
import {
  contour,
  rippled,
  sifters,
  dye,
  anvilHit,
  drawSifters,
  prism,
} from "./sifters";
import { rotors, magnet, portal, arcImpact, drawRotors } from "./rotors";
import { Gates, gated, drawLaser, sweepLaser } from "./gates";
import type { World } from "../core";
import { drive, fixtures } from "./drives";
import { Chamber } from "./chamber";
import {
  System,
  type Marble,
  type Pen,
  dt,
  T,
  PI,
  sin,
  cos,
  hypot,
  max,
  min,
  atan2,
  floor,
  hue,
  disk,
  ring,
  line,
  text,
} from "./system";

type Bar = {
  x: number;
  y: number;
  u: number;
  v: number;
  r: number;
  vx: number;
  vy: number;
  spin: number;
  index: number;
};
export class Machine extends System {
  rig?: DrumLayout;
  rotorField?: RotorField;
  reservoir?: Reservoir;
  feedPivots: FeedPivot[] = [];
  shifts = 0;
  rotorPoints = [0, 0];
  chamber?: Chamber;
  gates?: Gates;
  bin?: { width: number; height: number };
  override contain(b: Marble, r = 305, speed = 0) {
    if (this.rig && !this.chamber?.released && transfer(this, b, r))
      return true;
    if (this.chamber?.vented && this.chamber.vent(b)) return true;
    const faces = this.chamber?.faces;
    if (faces?.length) {
      const limit = r * cos(PI / faces.length) - (b.size ?? this.c.radius);
      let hit = false;
      for (const n of faces) {
        const d = b.x * n.x + b.y * n.y - limit;
        if (d <= 0) continue;
        b.x -= d * n.x;
        b.y -= d * n.y;
        hit = this.bounce(b, -n.x, -n.y) || hit;
      }
      return hit;
    }
    if (isCapsule(this.kind)) {
      const dy = capsuleOffset(b.y),
        d = hypot(b.x, dy),
        limit = 258 - (b.size ?? this.c.radius);
      if (d <= limit) return false;
      const nx = b.x / d,
        ny = dy / d;
      b.x -= (d - limit) * nx;
      b.y -= (d - limit) * ny;
      const hit = this.bounce(b, -nx, -ny);
      if (
        hit &&
        this.kind === "flip_capsule" &&
        Math.abs(ny) > cos((this.c.gap * T) / 720) &&
        this.chamber?.split(b, -nx, -ny)
      ) {
        this.balls[this.active - 1].tint = b.tint = ny < 0 ? 0 : 1;
      }
      return hit;
    }
    if (rippled(this.kind, this.c.crank_style)) {
      const t = atan2(b.y, b.x),
        r = contour(t),
        slope = (56 * sin(8 * t)) / r;
      const d = hypot(b.x, b.y),
        limit = r - (b.size ?? this.c.radius);
      if (d <= limit) return false;
      b.x = limit * cos(t);
      b.y = limit * sin(t);
      const u = t - Math.atan(slope);
      return this.bounce(b, -cos(u), -sin(u));
    }
    if (this.rounded) {
      const center = this.edge - 128,
        dx = max(0, Math.abs(b.x) - center),
        dy = max(0, Math.abs(b.y) - center),
        d = hypot(dx, dy),
        over = d + (b.size ?? this.c.radius) - 128;
      if (over <= 0) return false;
      const nx = (Math.sign(b.x) * dx) / d,
        ny = (Math.sign(b.y) * dy) / d;
      b.x -= nx * over;
      b.y -= ny * over;
      return this.bounce(b, -nx, -ny, -16 * this.c.speed * cos(this.a * 2));
    }
    if (this.gates) return this.gates.contain(b);
    return this.bin
      ? this.box(b, this.bin.width, this.bin.height)
      : super.contain(b, r, speed);
  }
  spring = { position: 0, velocity: 0 };
  outcome() {
    if (this.chamber) {
      const { coverage, burstAt } = this.chamber;
      return { active: this.active, splits: this.w.score, coverage, burstAt };
    }
  }
  bars: Bar[] = [];
  active = 0;
  wall = 305;
  openings = 0;
  points: number[] = [];
  get rally() {
    return this.kind === "ring_points";
  }
  get nested() {
    return this.kind === "nested_escape" || this.rally;
  }
  private goldFlash?: { at: number; x: number; y: number };
  get teamsRace() {
    return this.rally && this.c.gold_duel && this.c.count >= 2;
  }
  get triple() {
    return this.rally && !this.teamsRace && this.c.ring_value === "Triple";
  }
  private raceSpeed(i: number) {
    const sign = i % 2 ? -1 : 1;
    return (
      sign *
      this.c.speed *
      (this.triple ? 1 + 0.4 * sin(this.c.seed + i * 4.1) : 1)
    );
  }
  previousScorer = -1;
  bonus(i: number) {
    if (this.rally && !this.teamsRace && this.c.ring_value === "Final five")
      return i === this.c.rings - 1;
    if (this.teamsRace) return false;
    if (this.triple) return i % 3 === 0;
    return this.rally && this.c.ring_value === "Bonus" && i % 3 === 2;
  }
  get rounded() {
    return (
      ["clover_cam", "square_spiral", "slot_star", "gear_cluster"].includes(
        this.kind,
      ) ||
      (this.kind === "scissor" && this.c.housing === "Rounded square")
    );
  }
  get edge() {
    return 282 + 8 * sin(2 * this.a);
  }

  lit = new Set<number>();
  hits = new Map<number, number>();
  wakeHits: StrikeBloom[] = [];
  lastFlash = new Map<number, number>();
  pinLights = new Set<number>();
  get strength() {
    return this.kind === "chime" ? 3 : this.kind === "repulsor" ? 11 : 1;
  }
  charge(i: number) {
    if (this.w.result || this.lit.has(i)) return;
    const count = (this.hits.get(i) ?? 0) + 1;
    this.hits.set(i, count);
    if (count >= this.strength) this.lit.add(i);
  }
  // The opposing collector is halfway around the ring. Other poles repel.
  readonly collectorB =
    this.kind === "binary" ? 1 : this.kind === "quadrupole" ? 2 : 0;
  readonly poleCount = this.kind === "repulsor" ? 1 : this.collectorB * 2;
  captures = [0, 0, 0, 0];
  get core() {
    return this.finite ? 32 + min(95, this.w.score * 0.24) : 32;
  }
  get hour() {
    return floor(this.a * (this.finite ? 0.67 : 1));
  }
  get segments() {
    return this.kind === "repulsor" ? 24 : this.c.arms;
  }
  multiplying: boolean;
  constructor(w: World) {
    super(w);
    if (this.kind === "field_rotor" && drumLayout(this.c.rotor_pins))
      this.rig = new DrumLayout(this);
    if (this.rig && fieldNames.includes(this.c.rotor_pins))
      this.rotorField = new RotorField(this);
    this.multiplying = ["propeller", "scissor", "vice"].includes(this.kind);
    this.active = this.multiplying ? min(5, this.c.count) : this.c.count;
    for (const b of this.balls) {
      b.hidden = b.id >= this.active;
      if (this.rally) {
        this.points.push(0);
        if (!this.teamsRace && (!this.triple || this.c.count !== 2))
          b.mark = String(b.id + 1);
      }
      if (this.nested) {
        b.x *= 0.29;
        b.y *= 0.29;
      }
    }
    if (gated.has(this.kind)) this.gates = new Gates(this);
    this.geometry();
    if (this.opposed || this.triple) {
      this.label = this.c.rings + " RINGS LEFT";
      this.shellOffsets = Array.from(
        { length: this.c.rings },
        () => this.w.rng() * (this.triple ? T : PI),
      );
    }
    if (this.c.goal === "Fill & burst") this.chamber = new Chamber(this);
    if (
      this.chamber &&
      this.kind === "field_rotor" &&
      reservoirs.has(this.c.rotor_pins)
    )
      this.reservoir = new Reservoir(this);
  }
  geometry() {
    const { arms: n, speed, stroke, bend } = this.c,
      k = this.kind,
      a = this.a,
      t = this.t;
    this.bars = [];
    this.gates?.update();
    if (this.chamber?.vented)
      this.wall =
        305 -
        65 *
          max(
            0,
            (this.active - this.c.starters) /
              max(1, this.c.count - this.c.starters),
          );
    const bar = (
      x: number,
      y: number,
      u: number,
      v: number,
      r: number,
      index = 0,
      vx = 0,
      vy = 0,
      spin = 0,
    ) => this.bars.push({ x, y, u, v, r, index, vx, vy, spin });
    if (this.rig) {
      this.rig.build(bar);
      return;
    }
    if (this.gates) {
      if (k === "flipper_drum") this.bars = this.gates.flippers();
      return;
    }
    if (k === "laser_drum") {
      if (this.chamber?.burstAt == null)
        for (let i = 0; i < n; i++) {
          const t = (i * T) / n + this.variant * 0.25;
          bar(278 * cos(t), 278 * sin(t), 302 * cos(t), 302 * sin(t), 6, 1);
        }
      return;
    }
    if (k === "oval_cam") {
      const d = stroke * 0.72;
      const x = d * 0.75,
        y = -d * 0.65;
      const rx = 133,
        ry = rx * this.c.spread;
      // Overlapping parallel chords form a solid convex rotor.
      for (let j = -10; j <= 10; j++) {
        const v = (ry * j) / 10,
          u = rx * Math.sqrt(1 - (j / 10) ** 2);
        bar(
          x - u * cos(a) - v * sin(a),
          y - u * sin(a) + v * cos(a),
          x + u * cos(a) - v * sin(a),
          y + u * sin(a) + v * cos(a),
          7,
          0,
          y * speed,
          -x * speed,
          speed,
        );
      }
      return;
    }
    if (this.rounded) this.bin = { width: this.edge, height: this.edge };
    if (
      carousel(this, bar) ||
      sifters(this, bar) ||
      rotors(this, bar) ||
      drive(this, bar)
    )
      return;
    const piston = (
      angle: number,
      phase: number,
      index: number,
      wide: number,
    ) => {
      const x = cos(angle),
        y = sin(angle),
        d = 255 - stroke * (1 + cos(phase)) * 0.5,
        vel = stroke * speed * sin(phase);
      bar(
        x * d + y * wide,
        y * d - x * wide,
        x * d - y * wide,
        y * d + x * wide,
        16,
        index,
        x * vel,
        y * vel,
      );
    };
    if (k === "vice" || k === "cross_press" || k === "anvil") {
      if (k !== "anvil") for (const d of [0, PI]) piston(d, 2 * a + PI, 0, 112);
      if (k === "cross_press")
        for (const d of [PI / 2, -PI / 2]) piston(d, 2 * a + PI * 1.5, 2, 112);
      if (k === "anvil") {
        piston(-PI / 2, 2 * a + PI, 1, 136);
        bar(-170, 119, 170, 119, 24, 3);
      }
    } else if (k === "iris") {
      for (let j = 0; j < n; j++)
        piston((j * T) / n + 0.27 * a, 2 * a + PI, j, min(112, 400 / n));
    } else if (k === "pendulum_hammer") {
      const angle = 0.83 * sin(a),
        x = 410 * sin(angle),
        y = 410 * cos(angle) - 230;
      bar(0, -230, x, y, 4, 1);
      const u = 0.83 * speed * cos(a) * 410;
      bar(x, y, x, y, 48, 3, cos(angle) * u, -sin(angle) * u);
    } else if (k === "planetary") {
      for (let i = 0; i < n; i++) {
        const phase = (i * T) / n + a * 0.45,
          x = 178 * cos(phase),
          y = 178 * sin(phase),
          r = min(69, 385 / n);
        bar(x, y, x, y, r, i, -y * 0.45 * speed, x * 0.45 * speed, -speed);
      }
      bar(0, 0, 0, 0, 80, n, 0, 0, speed);
    } else if (["geneva", "propeller", "scissor"].includes(k)) {
      const f = a % 1,
        run = min(1, f * 2.4);
      for (let i = 0; i < n; i++) {
        const indexed = k === "geneva";
        const head =
          (i * T) / n +
          (indexed ? ((floor(a) + run * run * (3 - 2 * run)) * T) / n : a);
        const omega = indexed
          ? (speed * 14.4 * run * (1 - run) * T) / n
          : speed;
        let x = 0,
          y = 0;
        if (k === "propeller" && this.c.paddle !== "Original") {
          paddle(this.c, bar, head, 0, 238, 9, i);
          continue;
        }
        const parts = k === "propeller" ? 9 : 1;
        for (let j = 1; j <= parts; j++) {
          const r = (j * 238) / parts,
            theta = head + (bend * j) / parts;
          const u = r * cos(theta),
            v = r * sin(theta);
          bar(x, y, u, v, 9, i, 0, 0, omega);
          x = u;
          y = v;
        }
        if (k === "scissor")
          bar(
            0,
            0,
            185 * cos((i * T) / n - a),
            185 * sin((i * T) / n - a),
            7,
            i + 2,
            0,
            0,
            -speed,
          );
      }
    } else if (k === "chime") {
      for (let i = 0; i < n; i++) {
        const u = (T * i) / n;
        bar(
          242 * cos(u),
          242 * sin(u),
          242 * cos(u),
          242 * sin(u),
          min(47, 310 / n),
          i,
        );
      }
    } else if (k === "shrink")
      this.wall = 305 - stroke * 0.5 * (1 - cos(2 * a));
    else if (k === "gravity_clock" || k === "accretion") return;
    else if (this.poleCount > 0) {
      const count = this.poleCount;
      for (let i = 0; i < count; i++) {
        const u = a + (i * T) / count,
          x = 151 * cos(u),
          y = 151 * sin(u);
        bar(x, y, x, y, 19, i, -y * speed, x * speed);
      }
    }
    if (t === 0) this.label = this.active + " IN PLAY";
  }
  split(b: Marble) {
    if (
      !this.multiplying ||
      this.active >= this.c.count ||
      this.t < (b.ready ?? 0)
    )
      return;
    const child = this.balls[this.active++];
    child.hidden = false;
    child.x = b.x;
    child.y = b.y;
    child.ready = b.ready = this.t + 0.18;
    this.launch(child, 450);
    this.w.dispatch("spawn", child.id);
    this.cue(b, 12, true);
  }
  strike(b: Marble, bar: Bar) {
    const { x, y, u, v, r } = bar;
    const span =
      r + (b.size ?? this.c.radius) + (this.kind === "planetary" ? 10 : 0);
    if (
      b.x < Math.min(x, u) - span ||
      b.x > Math.max(x, u) + span ||
      b.y < Math.min(y, v) - span ||
      b.y > Math.max(y, v) + span
    )
      return;
    const { vx, vy, spin, index } = bar;
    const dx = u - x,
      dy = v - y,
      proj = max(
        0,
        min(1, ((b.x - x) * dx + (b.y - y) * dy) / (dx * dx + dy * dy || 1)),
      );
    const px = x + proj * dx,
      py = y + proj * dy,
      ox = b.x - px,
      oy = b.y - py,
      d = hypot(ox, oy);
    let size = r + (b.size ?? this.c.radius);
    if (this.chamber && this.kind === "planetary" && d < size + 10) {
      const pitch = T / 14;
      const delta = atan2(oy, ox) - spin * this.t;
      const edge = r * sin(delta - Math.round(delta / pitch) * pitch);
      const tip = 4.5 + (b.size ?? this.c.radius);
      size = max(size, r + 5 + Math.sqrt(max(0, tip * tip - edge * edge)));
    }
    if (d >= size || !d) return;
    if (
      this.rig &&
      this.c.rotor_pins === "Tunneling" &&
      ox * b.vx + oy * b.vy < 0 &&
      this.w.rng() < this.c.bend * 0.1
    ) {
      b.x = px - (ox * size) / d;
      b.y = py - (oy * size) / d;
      b.trail = [];
      return;
    }
    if (this.rig && this.c.rotor_pins === "Speed filter") {
      // A fast marble crosses the scanner unchanged. A slow one splits on entry.
      if (
        hypot(b.vx, b.vy) < this.c.split_speed &&
        this.chamber?.split(b, ox / d, oy / d)
      )
        this.rig.hit(index);
      return;
    }
    const nx = ox / d,
      ny = oy / d;
    b.x = px + size * nx;
    b.y = py + size * ny;
    const localSpin = this.chamber && this.kind === "planetary" ? 0 : spin;
    if (
      this.bounce(
        b,
        nx,
        ny,
        (vx - py * localSpin) * nx + (vy + px * localSpin) * ny,
      )
    ) {
      if (
        this.kind === "field_rotor" &&
        index === 2 &&
        !vx &&
        !vy &&
        (x || y)
      ) {
        if (this.chamber?.heatCycle && r === 11) {
          b.tint = min(1, (b.tint ?? 0) + 0.1);
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        }
        if (this.chamber?.charge && r === 11) {
          b.tint = min(1, (b.tint ?? 0) + 0.026);
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        }
        if (this.chamber?.molten && r === 11) {
          b.tint = 1;
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        }
        if (this.chamber?.light && r === 10) {
          b.tint = (b.tint ?? 0) | (1 << lightBand(x, y));
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        }
        if (this.chamber?.shell && r === 13) {
          b.tint = this.c.layered_shells
            ? 1 + Number(x * y > 0)
            : shellAt(x, y);
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        }
        if (this.chamber?.thermal && r === 13) {
          b.tint = max(0, min(2, (b.tint ?? 1) + (y < 0 ? -1 : 1)));
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        }
        if (this.chamber?.tiers && r === 12) {
          b.tint = min(2, (b.tint ?? 0) + 1);
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        } else if (this.c.rotor_pins === "Growth pins" && r === 12) {
          const stage = b.tint ?? 0;
          b.tint = min(3, stage + 1);
          b.size =
            ((b.size ?? this.c.radius) * growthScale(b.tint)) /
            growthScale(stage);
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        } else if (this.c.rotor_pins === "Ink pins" && r === 16) {
          b.tint = (b.tint ?? 0) | inkAt(x, y);
          this.lastFlash.set(this.bars.indexOf(bar), this.t);
        }
      }
      if (
        this.kind === "field_rotor" &&
        index === 2 &&
        r === 4 &&
        ["Staggered", "Helix", "Warped", "Levers", "Slopes"].includes(
          this.c.rotor_pins,
        )
      )
        this.pinLights.add(this.bars.indexOf(bar));
      if (
        this.kind === "field_rotor" &&
        index === 2 &&
        [
          "Halos",
          "Wheels",
          "Shelves",
          "Flippers",
          "Honeycomb",
          "Triangles",
          "Chimes",
          "Pulse ring",
          "Flared ramps",
          "Pulse wells",
          "Swing gates",
          "Paired ramps",
          "Spiral rails",
          "Flash pins",
          "Needles",
          "Stepped",
        ].includes(this.c.rotor_pins)
      )
        this.lastFlash.set(this.bars.indexOf(bar), this.t);
      if (this.kind === "field_rotor" && this.c.rotor_pins.startsWith("Wake "))
        recordWakeHit(this, b, index);
      this.rig?.hit(index);
      this.rotorField?.hit(px, py);
      if (this.rig) {
        const k = this.c.rotor_pins;
        if (k === "Shredder belt" && index === 20) {
          b.vx += 245 * this.c.speed;
          return;
        }
        if (k === "Twist ribbon") b.tint = b.tint ? 0 : 1;
        if (k === "Golden vanes") {
          b.vx *= 1.16;
          b.vy *= 1.16;
        }
        if (k === "Shear fluid" && hypot(b.vx, b.vy) > this.c.split_speed) {
          b.vx += nx * 160;
          b.vy += ny * 160;
        }
      }
      if (this.rig && this.c.rotor_pins === "Acid bath")
        b.vy = -max(470, Math.abs(b.vy));
      if (this.rig && this.c.rotor_pins === "Conveyor")
        b.vx += 120 * this.c.speed;
      if (this.kind === "feed_mill" && index >= 10)
        this.feedPivots[index - 10]?.strike(px, py, nx, ny);
      if (this.kind === "planetary") {
        b.vx -= ny * spin * r * 0.44;
        b.vy += nx * spin * r * 0.44;
      }
      if (this.kind === "springboard" && index === 0 && ny < -0.5) {
        this.spring.velocity = min(
          420,
          this.spring.velocity + max(55, Math.abs(b.vy) * 0.23),
        );
      }
      if (this.kind === "rim_bells" && index > 0) {
        this.hits.set(index, this.w.tick);
        this.cue(b, (index * 7) % 19);
      }
      if (this.kind === "bumper_capsule") this.hits.set(index, this.w.tick);
      if (
        (this.kind === "rotor_duel" || this.kind === "blade_bloom") &&
        this.chamber
      ) {
        const tint =
          this.kind === "blade_bloom" && this.c.bend === 0 ? b.tint : index;
        if (this.chamber.split(b, nx, ny)) {
          b.tint = this.balls[this.active - 1].tint = tint;
          if (this.kind === "rotor_duel") this.rotorPoints[index]++;
          return;
        }
        this.cue(b, 3 * index);
        return;
      }
      if (this.kind === "chroma_shift") {
        dye(this, b, index);
        return;
      }
      if (this.chamber) {
        if (
          !(this.kind === "anvil_rocker" && index === 2) &&
          !(this.kind === "cam_follower" && index === 2) &&
          !(this.kind === "spoke_maze" && index !== 0) &&
          this.kind !== "air_curtain" &&
          !(this.kind === "twin_satellites" && index === 2) &&
          !(
            this.kind === "field_rotor" &&
            index === 2 &&
            !(
              [
                "Spiral rails",
                "Pulse ring",
                "Pulse wells",
                "Swing gates",
                "Flared ramps",
              ].includes(this.c.rotor_pins) &&
              (bar.r === 13 || bar.r === 12)
            )
          ) &&
          !(this.kind === "tripod" && index === 2) &&
          !(this.kind === "split_vanes" && index === 2) &&
          !(this.kind === "square_orbit" && index === 2) &&
          !(this.kind === "snail_sluice" && index === 1) &&
          !this.gates &&
          this.kind !== "laser_drum" &&
          this.kind !== "wobble_piston" &&
          this.kind !== "portal_iris" &&
          !(this.kind === "pole_motor" && index === 2) &&
          this.chamber.split(b, nx, ny)
        )
          return;
      } else this.split(b);
      if (this.kind === "chime") {
        b.tint = index;
        if (this.finite) this.charge(index);
        this.cue(b, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][index], true);
      } else if (
        this.finite &&
        this.collectorB > 0 &&
        (index === 0 || index === this.collectorB)
      ) {
        b.tint = index;
        if (!this.w.result) {
          this.captures[index]++;
          this.cue(b, index * 5, true);
        }
      } else this.cue(b);
    }
  }
  private shellOffsets: number[] = [];
  get opposed() {
    return this.kind === "nested_escape" && this.c.shell_layout === "Opposed";
  }
  get narrowing() {
    return this.kind === "nested_escape" && this.c.shell_layout === "Narrowing";
  }
  get reversing() {
    return this.kind === "nested_escape" && this.c.shell_layout === "Reversals";
  }
  private shellSpeed(i: number) {
    return this.c.speed * (0.45 + (1.19 * i) / max(1, this.c.rings - 1));
  }
  get grouped() {
    return this.kind === "nested_escape" && this.c.shell_layout === "Triads";
  }
  shellIndex(i: number) {
    return this.grouped ? floor(i / 3) : i;
  }
  gate(i: number) {
    if (this.triple) {
      return {
        angle: this.shellOffsets[i] + this.t * this.raceSpeed(i),
        radius: 85 + (226 * i) / max(1, this.c.rings - 1),
        gap: min((this.c.gap * PI) / 360, (0.78 * PI) / this.c.ring_gaps),
        amount: this.c.ring_gaps,
      };
    }
    if (this.opposed) {
      return {
        angle: this.shellOffsets[i] + this.t * this.shellSpeed(i),
        radius: 86 + (226 * i) / max(1, this.c.rings - 1),
        gap: min(0.4 * PI, (this.c.gap * PI) / 360),
        amount: 2,
      };
    }
    const k = this.kind,
      a = this.a,
      amount = k === "sieve" ? this.c.arms : this.rally ? this.c.ring_gaps : 1;
    return {
      angle:
        k === "shutter"
          ? floor(a) * PI * 0.58
          : (this.reversing ? 2.5 * sin(a * 0.4) : a) *
              (this.shellIndex(i) % 2 ? -1 : 1) +
            this.shellIndex(i) * 1.7 +
            (this.grouped ? (i % 3) * 0.065 : 0),
      radius: this.nested ? 75 + (215 * i) / max(1, this.c.rings - 1) : 292,
      gap:
        min(
          this.narrowing
            ? max(
                this.c.radius / (75 + (215 * i) / max(1, this.c.rings - 1)) +
                  0.08,
                ((this.c.gap * PI) / 360) *
                  (1 - (0.6 * i) / max(1, this.c.rings - 1)),
              )
            : this.grouped || (this.rally && amount > 1)
              ? (this.c.gap * PI) / 360
              : this.w.hole,
          (PI / amount) * 0.78,
        ) * (k === "shutter" ? 0.5 + 0.5 * cos(T * a) : 1),
      amount,
    };
  }
  escape(b: Marble) {
    const multi = this.nested,
      i = multi ? this.openings : 0;
    if (this.finite && multi && i >= this.c.rings) {
      if (this.grouped || this.opposed || this.narrowing || this.reversing) {
        if (hypot(b.x, b.y) > 485) b.hidden = true;
        return;
      }
      this.contain(b);
      return;
    }
    const { angle, radius, gap, amount } = this.gate(i);
    if (b.lane === 1) {
      if (hypot(b.x, b.y) > 337 || hypot(b.x, b.y) < radius - 18) {
        if (this.finite) {
          b.hidden = true;
          return;
        }
        b.lane = 0;
        b.x = 0;
        b.y = 0;
        this.launch(b);
      }
      return;
    }
    if (this.w.result) {
      this.contain(b, radius);
      return;
    }
    if (this.finite && multi && (this.c.count === 1 || this.rally)) {
      // A guided solo run targets a moving gap. The actual angle and
      // radial passage still decide whether the next ring breaks.
      const due =
        (this.c.duration *
          (i + 1) *
          (this.grouped ||
          this.narrowing ||
          this.opposed ||
          this.triple ||
          (this.rally && this.c.ring_value === "Single")
            ? 0.85
            : 0.7)) /
        this.c.rings;
      const distance = (o: Marble) =>
        hypot(radius * cos(angle) - o.x, radius * sin(angle) - o.y);
      if (
        this.t > due - 0.16 &&
        (!this.rally || !this.balls.some((o) => distance(o) < distance(b)))
      ) {
        // Aim at whichever of the two moving gaps is closer to this marble.
        const opposite =
          this.opposed && b.x * cos(angle) + b.y * sin(angle) < 0;
        const ahead = this.opposed
          ? angle + (opposite ? PI : 0) + this.shellSpeed(i) * 0.045
          : angle + this.raceSpeed(this.shellIndex(i)) * 0.045;
        const reach = radius + 25;
        b.vx +=
          (min(940, max(-940, (reach * cos(ahead) - b.x) * 14)) - b.vx) * 0.17;
        b.vy +=
          (min(940, max(-940, (reach * sin(ahead) - b.y) * 14)) - b.vy) * 0.17;
      }
    }
    if (hypot(b.x, b.y) < radius - this.c.radius) return;
    if (
      cos((atan2(b.y, b.x) - angle) * amount) >
      cos(max(0, gap - this.c.radius / radius) * amount)
    ) {
      this.cue(b, 2 * i, true);
      if (multi) {
        if (
          this.kind === "nested_escape" &&
          this.c.shell_layout === "Accelerating"
        ) {
          const target =
            (230 + ((i + 1) * 420) / this.c.rings) *
            Math.min(1.4, this.c.speed / 1.6);
          const gain = target / max(1, hypot(b.vx, b.vy));
          b.vx *= gain;
          b.vy *= gain;
        }
        if (this.rally) {
          const value =
            !this.teamsRace &&
            this.c.ring_value === "Repeat" &&
            this.previousScorer === b.id
              ? 2
              : this.bonus(i)
                ? this.triple
                  ? 3
                  : this.c.ring_value === "Final five"
                    ? 5
                    : 2
                : 1;
          this.previousScorer = b.id;
          this.points[this.teamsRace ? min(1, b.id) : b.id] += value;
          if (
            this.finite &&
            !this.c.last_ring &&
            !this.teamsRace &&
            this.c.first_to > 0 &&
            this.points[b.id] >= this.c.first_to
          ) {
            this.openings++;
            this.w.winner = b.id;
            this.w.finish(
              "#" + (b.id + 1) + " WINS  •  " + this.points[b.id] + " PTS",
              true,
              b,
            );
            return;
          }
          if (value === 3) this.goldFlash = { at: this.t, x: b.x, y: b.y };
        }
        if (++this.openings === this.c.rings) {
          if (this.rally && this.finite) {
            if (this.teamsRace) {
              const [gold, blue] = this.points;
              const winner =
                gold === blue ? "TIE" : gold > blue ? "GOLD WINS" : "BLUE WINS";
              this.w.finish(winner + "  " + gold + " / " + blue, true, b);
              return;
            }
            if (this.c.last_ring) {
              this.w.winner = b.id;
              this.w.finish("#" + (b.id + 1) + " WINS  •  FIRST OUT", true, b);
              return;
            }
            const high = max(...this.points),
              winner = this.points.indexOf(high);
            if (this.points.lastIndexOf(high) === winner)
              this.w.winner = winner;
            if (this.triple && this.c.count === 2) {
              this.w.finish(
                this.w.winner === undefined
                  ? "TIE"
                  : winner === 0
                    ? "BLUE WINS"
                    : "PINK WINS",
              );
              for (const racer of this.balls) racer.hidden = true;
              return;
            }
            this.w.finish(
              (this.w.winner === undefined
                ? "TIE"
                : "#" + (winner + 1) + " WINS") +
                "  •  " +
                high +
                " PTS",
            );
            return;
          }
          if (this.rally) this.points.fill(0);
          if (this.finite) {
            if (this.opposed) {
              const outward = atan2(b.y, b.x);
              b.vx = 650 * cos(outward);
              b.vy = 650 * sin(outward);
              this.w.finish("ESCAPED", true, b);
              return;
            }
            if (this.grouped || this.narrowing || this.reversing) {
              b.vx = 650 * cos(angle);
              b.vy = 650 * sin(angle);
            }
            this.w.finish(
              this.grouped || this.narrowing || this.reversing
                ? "ESCAPED!"
                : this.openings + " RINGS BROKEN",
              true,
              b,
            );
            return;
          }
          this.openings = 0;
          for (const p of this.balls) {
            p.x = 0;
            p.y = 0;
            this.launch(p);
          }
        }
      } else b.lane = 1;
    } else if (this.contain(b, radius)) this.cue(b);
  }
  step() {
    if (this.reservoir) return this.reservoir.step();
    const k = this.kind,
      c = this.c;
    if (k === "springboard") {
      const spring = this.spring,
        omega = c.speed * 7;
      spring.velocity -=
        dt * (omega * omega * spring.position + omega * 0.34 * spring.velocity);
      spring.position = max(
        -51,
        min(51, spring.position + dt * spring.velocity),
      );
    }
    this.geometry();
    const chamber = this.chamber;
    if (chamber && chamber.burstAt !== null && k !== "pulse_die") {
      chamber.disperse();
      return;
    }
    chamber?.prepare();
    const poles =
      k === "field_rotor" && c.field_mode === "Orbiting poles"
        ? orbitingPoles(this)
        : [];
    const nodes =
      k === "field_rotor" &&
      (c.field_mode === "Binary" || c.field_mode === "Vortices")
        ? fieldNodes(this)
        : [];
    // Split events change the active count mid-tick, but the field stays fixed.
    const zeroGravity =
      (k === "field_rotor" &&
        (c.field_mode === "Dipole" || c.field_mode === "Compass")) ||
      [
        "iris",
        "gravity_clock",
        "shrink",
        "accretion",
        "binary",
        "quadrupole",
        "repulsor",
      ].includes(k);
    const canEscape = [
      "ring_points",
      "nested_escape",
      "sieve",
      "shutter",
    ].includes(k);
    const haloPulse =
      k === "field_rotor" &&
      (c.field_mode === "Pulse" || c.field_mode === "Halo")
        ? 0.7 + 0.3 * sin(2 * this.a)
        : 0;
    const end = chamber ? this.active : this.balls.length;
    for (let i = 0; i < end; i++) {
      const b = this.balls[i];
      if (b.hidden) continue;
      if (k === "chute_drum" && this.gates?.ride(b)) continue;
      if (k === "grade_drum" || k === "flipper_drum") this.gates?.assist(b);
      if (
        this.finite &&
        k === "chime" &&
        this.progress > 0.56 &&
        !this.w.result
      ) {
        const targets = this.bars.filter((bar) => !this.lit.has(bar.index));
        const target = targets[b.id % targets.length];
        if (target) {
          const dx = target.x - b.x,
            dy = target.y - b.y,
            d = hypot(dx, dy) || 1;
          const force = dt * (this.progress - 0.56) * 20;
          b.vx += ((460 * dx) / d - b.vx) * force;
          b.vy += ((460 * dy) / d - b.vy) * force;
        }
      }
      if (k === "gravity_clock") {
        const theta = (T * this.hour) / c.arms;
        b.vx += cos(theta) * c.gravity * dt;
        b.vy += sin(theta) * c.gravity * dt;
      }
      if (k === "accretion" && !this.w.result) {
        const d = hypot(b.x, b.y);
        if (d < this.core) {
          this.cue(b, 7, true);
          const a = T * this.w.rng();
          b.x = 273 * cos(a);
          b.y = 273 * sin(a);
          b.vx = -240 * sin(a);
          b.vy = 240 * cos(a);
          b.trail = [];
          continue;
        }
        const f = (dt * 950 * c.pull) / (max(0.01, d) * (d + 25));
        b.vx = b.vx * 0.998 - b.x * f;
        b.vy = b.vy * 0.998 - b.y * f;
      }
      if (this.poleCount > 0)
        for (const o of this.bars) {
          const dx = o.x - b.x,
            dy = o.y - b.y,
            d = hypot(dx, dy);
          const polarity =
            k === "repulsor"
              ? -1.5 - sin(4 * this.a)
              : o.index !== 0 && o.index !== this.collectorB
                ? -1
                : 1;
          const f = (polarity * c.pull * dt * 1250) / (d * d + 1200);
          b.vx += dx * f;
          b.vy += dy * f;
        }
      if (k === "orbit_well") {
        const distance = max(45, hypot(b.x, b.y));
        const force = (c.pull * dt) / distance;
        b.vx -= force * (b.x + 0.25 * b.y);
        b.vy += force * (0.25 * b.x - b.y);
      }
      if (
        this.rig &&
        c.rotor_pins === "Jet fans" &&
        Math.abs(b.x - Math.round(b.x / 99) * 99) < 21
      )
        b.vy -= dt * c.pull * 5;
      if (k === "field_rotor" && !chamber?.released) {
        if (this.rotorField) this.rotorField.apply(b);
        else if (this.rig) field(this, b);
        if (c.rotor_pins.startsWith("Wake ")) wakeForce(this, b);
        if (
          this.pulsing &&
          hypot(b.x, b.y) > 76 &&
          Math.cos(2 * (atan2(b.y, b.x) - this.pulseAngle)) > Math.cos(0.96)
        ) {
          const f = (dt * c.pull * 4) / hypot(b.x, b.y);
          b.vx -= b.x * f;
          b.vy -= b.y * f;
        }
        if (c.rotor_pins === "Pulse wells" || c.rotor_pins === "Flared ramps") {
          for (const [x, y, r] of this.wells) {
            const d = hypot(b.x - x, b.y - y);
            if (d < r && d > 0) {
              const force = (dt * c.pull * 10) / d;
              b.vx += (x - b.x) * force;
              b.vy += (y - b.y) * force;
            }
          }
        }
        if (c.mass_gravity) {
          const r = max(36, hypot(b.x, b.y)),
            mass = min(
              4,
              Math.max(0.4, ((b.size ?? c.radius) / c.radius) ** 2),
            );
          const f = (dt * c.pull * mass * 0.85) / r;
          b.vx -= b.x * f;
          b.vy -= b.y * f;
        }
        if (c.field_mode === "Halo" && c.rotor_pins === "Bowl pins") {
          const outward = (dt * c.pull * c.speed * c.speed) / 78;
          b.vx += b.x * outward;
          b.vy += b.y * outward;
        } else if (c.field_mode === "Coriolis") {
          // Rotate the velocity without adding kinetic energy, then pull toward the drain.
          const q = 2 * c.speed * dt,
            { vx, vy } = b,
            f = c.pull * dt * 0.095;
          b.vx = cos(q) * vx + sin(q) * vy - b.x * f;
          b.vy = cos(q) * vy - sin(q) * vx - b.y * f;
        } else if (c.field_mode === "Quadrupole" || c.field_mode === "Saddle") {
          const f =
            c.pull *
            dt *
            0.2 *
            (c.field_mode === "Quadrupole" ? cos(2 * this.a) : 1);
          b.vx += f * b.x;
          b.vy -= f * b.y;
        } else if (c.field_mode === "Compass") {
          const q = compassAngle(this);
          b.vx += c.gravity * dt * cos(q);
          b.vy += c.gravity * dt * sin(q);
        } else if (c.field_mode === "Oval") {
          const u = cos(0.4 * this.a),
            v = sin(0.4 * this.a);
          const x = b.x * u + b.y * v,
            y = b.y * u - b.x * v;
          const f = c.pull * dt * 0.12;
          b.vx -= f * (2.16 * x * u - y * v);
          b.vy -= f * (2.16 * x * v + y * u);
        } else if (poles.length) {
          for (const pole of poles) {
            const dx = pole.x - b.x,
              dy = pole.y - b.y;
            const f =
              (pole.sign * c.pull * dt * 1500) / (dx * dx + dy * dy + 1600);
            b.vx += f * dx;
            b.vy += f * dy;
          }
        } else if (c.field_mode === "Twin currents") {
          for (const side of [-1, 1]) {
            const dx = side * 95 - b.x,
              dy = -b.y;
            const f = (c.pull * dt * 1050) / (dx * dx + dy * dy + 2200);
            b.vx += f * (dx + 1.6 * side * dy);
            b.vy += f * (dy - 1.6 * side * dx);
          }
        } else if (c.field_mode === "Turning saddle") {
          // Rotate the saddle's two principal axes with the guide curves.
          const q = 0.76 * this.a,
            f = c.pull * dt * 0.2;
          b.vx += f * (b.x * cos(q) + b.y * sin(q));
          b.vy += f * (b.x * sin(q) - b.y * cos(q));
        } else if (c.field_mode === "Spiral") {
          const r = max(1, hypot(b.x, b.y));
          const q = spiralAngle(this.a, r);
          // The two visible ridges repel marbles on either side of a turning S curve.
          const h = b.y * cos(q) - b.x * sin(q);
          const force = dt * c.pull * 1.6 * h * max(0, 1 - Math.abs(h) / 66);
          b.vx -= force * sin(q);
          b.vy += force * cos(q);
        } else if (c.field_mode === "Shockwave") {
          const radius = max(1, hypot(b.x, b.y));
          const phase = 1.2 * this.a - (3 * (radius - 46)) / 214;
          const pulse = max(0, cos(phase * 2 * PI)) ** 4;
          const push = (dt * c.pull * 42 * pulse) / radius;
          b.vx += b.x * push;
          b.vy += b.y * push;
        } else if (c.field_mode === "Whirlpool") {
          const f = (dt * c.pull * 11) / max(40, hypot(b.x, b.y));
          b.vx += f * (b.y - b.x * 0.5);
          b.vy -= f * (b.x + b.y * 0.5);
        } else if (c.field_mode === "Pulse" || c.field_mode === "Halo") {
          const r = max(1, hypot(b.x, b.y));
          const pulse = c.field_mode === "Pulse";
          if (c.rotor_pins === "Tree core") {
            const strength = dt * c.pull * 0.16;
            b.vx -= b.x * strength;
            b.vy -= b.y * strength;
          }
          if (c.rotor_pins === "Implosion core") {
            const strength =
              dt * c.pull * 0.11 * (0.2 + (0.8 * this.active) / c.count);
            b.vx -= b.x * strength;
            b.vy -= b.y * strength;
          }
          if (chamber?.thermal && !pulse)
            b.vy += dt * c.pull * 0.16 * ((b.tint ?? 1) * 165 - 165 - b.y);
          if (chamber?.osmosis && !pulse) {
            const target = -145 + 96 * (b.tint ?? 0);
            b.vy += dt * c.pull * 0.13 * (target - b.y);
          }
          if (chamber?.density && !pulse) {
            const bias =
              (dt * c.pull * (238 - 42 * (b.tint ?? 0) - r) * 0.19) / r;
            b.vx += b.x * bias;
            b.vy += b.y * bias;
          }
          const f =
            (dt *
              c.pull *
              (pulse ? -18 : chamber?.density || chamber?.thermal ? 0 : 42) *
              haloPulse *
              max(0, 1 - r / (pulse ? 165 : 200))) /
            r;
          b.vx += b.x * f;
          b.vy += b.y * f;
        } else if (c.field_mode === "Vortices" || c.field_mode === "Binary") {
          for (const node of nodes) {
            const x = node.x - b.x,
              y = node.y - b.y,
              f = (c.pull * dt * 980) / (x * x + y * y + 2500);
            const swirl = c.field_mode === "Vortices" ? 1.3 : 0;
            b.vx += f * (x - y * swirl);
            b.vy += f * (y + x * swirl);
          }
        } else if (c.field_mode === "Toroid") {
          const d = max(1, hypot(b.x, b.y)),
            f = ((c.pull * dt * (172 - d)) / d) * 0.22;
          b.vx += b.x * f;
          b.vy += b.y * f;
        } else {
          const phase = cos(2 * this.a);
          b.vy += c.gravity * dt * phase;
          for (const pole of [-155, 155]) {
            const dy = pole - b.y;
            const f =
              (dt * 1500 * c.pull * phase * Math.sign(pole)) /
              (b.x ** 2 + dy ** 2 + 3200);
            b.vx -= b.x * f;
            b.vy += dy * f;
          }
        }
      }
      if (this.rig && c.rotor_pins === "Speed filter" && !chamber?.released) {
        const drag = 1 - 1.7 * dt;
        b.vx *= drag;
        b.vy *= drag;
      }
      if (k === "pole_motor") magnet(this, b);
      const oldX = b.x,
        oldY = b.y;
      this.move(
        b,
        k === "flip_capsule"
          ? c.gravity * direction(this.a) * 2.1
          : zeroGravity
            ? 0
            : chamber && k !== "cross_press"
              ? c.gravity * (1 - this.active / c.count)
              : c.gravity,
      );
      if (canEscape) {
        this.escape(b);
        continue;
      }
      if (k === "field_rotor" && c.rotor_pins.startsWith("Wake "))
        pluck(this, b, oldX, oldY);
      if (k === "air_curtain") stream(this, b, oldX, oldY);
      if (k === "portal_iris") portal(this, b, oldX, oldY);
      if (k === "laser_drum") sweepLaser(this, b, oldX, oldY);
      for (const bar of this.bars) this.strike(b, bar);
      if (
        this.contain(
          b,
          this.wall,
          k === "pulse_die" || k === "pulse_ring" || k === "annulus"
            ? -0.64 * c.stroke * c.speed * sin(2 * this.a)
            : k === "shrink"
              ? -c.stroke * c.speed * sin(2 * this.a)
              : 0,
        )
      ) {
        if (k === "anvil_rocker" || k === "chroma_shift") anvilHit(this, b);
        if (k === "wobble_piston") arcImpact(this, b);
        if (
          k === "field_rotor" &&
          (c.rotor_pins.startsWith("Wake ") ||
            c.rotor_pins === "Closing cell") &&
          chamber
        ) {
          const d = hypot(b.x, b.y) || 1;
          chamber.split(b, -b.x / d, -b.y / d);
        }
        if (
          (k === "pulse_die" || k === "pulse_ring" || k === "annulus") &&
          chamber &&
          sin(2 * this.a) > 0
        ) {
          const r = hypot(b.x, b.y) || 1;
          chamber.split(b, -b.x / r, -b.y / r);
        }
        if (
          this.finite &&
          k === "shrink" &&
          this.active > 1 &&
          this.progress > 0.09 &&
          sin(2 * this.a) > 0 &&
          this.progress > 0.08 + 0.72 * (1 - this.active / c.count)
        ) {
          b.hidden = true;
          this.active--;
          this.cue(b, this.active % 14, true);
        } else if (this.finite && (k === "repulsor" || k === "gravity_clock")) {
          const sector =
            Math.round((atan2(b.y, b.x) * this.segments) / T + this.segments) %
            this.segments;
          if (k === "repulsor" || sector === this.hour % c.arms) {
            this.charge(sector);
            this.cue(b, sector % 14, true);
          }
        } else this.cue(b);
      }
    }
    if (this.finite) {
      this.resolve();
      return;
    }
    if (chamber) {
      chamber.finishTick();
      return;
    }
    this.label = this.multiplying
      ? this.active + " / " + c.count + " MARBLES"
      : this.w.score
        ? this.w.score + " HITS"
        : this.active + " IN PLAY";
  }
  resolve() {
    const k = this.kind,
      w = this.w,
      n = this.c.count;
    if (k === "shrink") {
      this.label = this.active + " SURVIVORS";
      for (const b of this.balls) if (!b.hidden) b.mark = String(b.id + 1);
      if (this.active === 1) {
        w.winner = this.balls.find((b) => !b.hidden)!.id;
        w.finish("LAST MARBLE  #" + (w.winner + 1));
      }
    } else if (this.collectorB > 0) {
      const [a, b] = [this.captures[0], this.captures[this.collectorB]];
      this.label = "WELL A  " + a + "    " + b + "  WELL B";
      if (w.closing)
        w.finish(
          (a === b ? "DRAW" : a > b ? "WELL A WINS" : "WELL B WINS") +
            "  " +
            a +
            " • " +
            b,
          a + b > 0,
        );
    } else if (k === "accretion") {
      this.label = w.score + " ABSORBED";
      if (w.closing && w.score && !w.result) {
        w.finish("SUPERNOVA  •  " + w.score + " ABSORBED");
        for (const b of this.balls) {
          const a = (T * b.id) / n;
          b.x = 48 * cos(a);
          b.y = 48 * sin(a);
          const speed = 175 + 570 * w.rng();
          b.vx = speed * cos(a);
          b.vy = speed * sin(a);
          b.trail = [];
        }
      }
    } else if (k === "sieve" || k === "shutter") {
      this.label = w.score + " / " + n + " ESCAPED";
      if (w.closing)
        w.finish(
          w.score + " FREE  •  " + (n - w.score) + " TRAPPED",
          w.score > 0,
        );
      if (w.score === n) w.finish("ALL " + n + " ESCAPED");
    } else if (this.teamsRace) {
      this.label =
        "GOLD " +
        this.points[0] +
        "   BLUE " +
        this.points[1] +
        "   " +
        (this.c.rings - this.openings) +
        " LEFT";
    } else if (this.triple && this.c.count === 2) {
      const left = this.c.rings - this.openings;
      this.label = left + (left === 1 ? " RING LEFT" : " RINGS LEFT");
    } else if (this.rally) {
      this.label =
        this.points.length <= 5
          ? this.points.map((v, i) => "#" + (i + 1) + " " + v).join("   ")
          : "LEADER  " + max(...this.points) + " PTS";
      if (this.c.last_ring)
        this.label += "   " + (this.c.rings - this.openings) + " RINGS LEFT";
    } else if (k === "nested_escape") {
      this.label =
        this.grouped || this.opposed || this.narrowing || this.reversing
          ? this.c.rings - this.openings + " RINGS LEFT"
          : this.openings + " / " + this.c.rings + " BROKEN";
    } else {
      const name =
        k === "chime" ? "BELLS" : k === "repulsor" ? "SHIELDS" : "HOURS";
      this.label = this.lit.size + " / " + this.segments + " " + name;
      if (w.closing && this.lit.size !== this.segments)
        w.finish(this.label + "  •  TIME UP", false);
      if (this.lit.size === this.segments)
        w.finish(
          k === "chime"
            ? "ALL BELLS RUNG"
            : k === "repulsor"
              ? "SHIELD BROKEN"
              : "CLOCK COMPLETE",
        );
    }
  }
  get wells() {
    const r = 16 + 44 * (1 + cos(this.a * 1.7)) * 0.5;
    return this.c.rotor_pins === "Pulse wells"
      ? [
          [-144, -85, r],
          [144, -85, r],
          [0, 166, r],
        ]
      : [[218 * cos(this.a * 0.41), 218 * sin(this.a * 0.41), r]];
  }
  get pulseAngle() {
    return this.a * 0.65 + this.variant * T;
  }
  get pulsing() {
    return (
      this.kind === "field_rotor" &&
      this.c.rotor_pins === "Pulse sectors" &&
      !this.chamber?.released &&
      Math.cos(this.a * 2) < -0.35
    );
  }
  paint(g: Pen, p: string[]) {
    if (this.reservoir) return this.reservoir.paint(g);
    const k = this.kind;
    if (["ring_points", "nested_escape", "sieve", "shutter"].includes(k)) {
      if (this.triple && this.c.count === 2 && this.w.result?.success) {
        text(g, 0, 0, this.points.join("  /  "), "#fff6de", 49);
        return;
      }
      if (this.goldFlash && this.t - this.goldFlash.at < 0.38) {
        const { x, y, at } = this.goldFlash;
        text(g, x, y - 25 - 60 * (this.t - at), "+3", "#ffd348", 30);
      }
      if (this.opposed && this.w.result?.success) {
        text(g, 0, 0, "ALL CLEAR", "#fff7de", 48);
        return;
      }
      if (
        (this.grouped || this.narrowing || this.reversing) &&
        this.w.result?.success
      ) {
        const age = this.t - this.w.result.at;
        for (let i = 0; i < this.c.rings; i++) {
          const r = 125 + 9 * i + 23 * sin(3 * age + i * 0.23);
          const a = (T * i) / this.c.rings + age * 0.85;
          ring(g, 0, 0, r, hue(48 + (290 * i) / this.c.rings), 3, a, a + 0.38);
          disk(g, r * cos(a), r * sin(a), 4, "white");
        }
        return;
      }
      if (this.w.result && !this.nested) {
        ring(g, 0, 0, 292, p[0], 4);
        return;
      }
      for (let i = this.openings; i < (this.nested ? this.c.rings : 1); i++) {
        const { angle, radius, gap, amount } = this.gate(i);
        if (this.triple) {
          const color = this.bonus(i)
            ? "#ffc12e"
            : hue(305 + (218 * i) / max(1, this.c.rings - 1), 58);
          for (let j = 0; j < amount; j++)
            ring(
              g,
              0,
              0,
              radius,
              color,
              6,
              angle + (T * j) / amount + gap,
              angle + (T * (j + 1)) / amount - gap,
            );
          continue;
        }
        for (let j = 0; j < amount; j++)
          ring(
            g,
            0,
            0,
            radius,
            this.rally
              ? this.c.ring_value === "Single"
                ? amount > 1
                  ? hue(68 + (215 * i) / this.c.rings)
                  : hue(345 - (290 * i) / this.c.rings)
                : this.bonus(i)
                  ? "#ffd348"
                  : "#92ccff"
              : this.opposed
                ? hue(269 + (215 * i) / max(1, this.c.rings - 1), 56)
                : this.reversing || this.narrowing
                  ? hue(50 + (210 * i) / Math.max(1, this.c.rings - 1))
                  : this.grouped
                    ? hue(48 + (290 * i) / this.c.rings)
                    : p[(i + j) % p.length],
            this.bonus(i) ? 10 : 5,
            angle + (T * j) / amount + gap,
            angle + (T * (j + 1)) / amount - gap,
          );
      }
      return;
    }
    if (this.chamber) {
      this.chamber.paint(g, p);
      if (k === "field_rotor" && !this.chamber.released) {
        if (
          this.c.rotor_pins === "Pulse wells" ||
          this.c.rotor_pins === "Flared ramps"
        )
          for (const [x, y, r] of this.wells) ring(g, x, y, r, "#ff8159ba", 3);
        if (this.c.rotor_pins === "Pulse ring") {
          const active = sin(this.a) > 0;
          if (active) disk(g, 0, 0, 170, "#e24bff18");
          ring(g, 0, 0, 170, active ? "#e68afa" : "#5781c4", 3);
        }
      }
      if (this.pulsing) {
        for (const a of [this.pulseAngle, this.pulseAngle + T / 2]) {
          g.beginPath();
          g.arc(0, 0, this.wall, a - 0.48, a + 0.48);
          g.arc(0, 0, 76, a + 0.48, a - 0.48, true);
          g.closePath();
          g.fillStyle = "#ffab214d";
          g.fill();
        }
      }
      if (k === "planetary") ring(g, 0, 0, 178, "#acd4ff30", 1.5);
    } else if (!this.bin) ring(g, 0, 0, this.wall, "#b2cae683", 3);
    if (this.finite && (k === "repulsor" || k === "gravity_clock")) {
      const a = T / this.segments;
      for (let i = 0; i < this.segments; i++) {
        if (k === "repulsor" && this.lit.has(i)) continue;
        ring(
          g,
          0,
          0,
          this.wall,
          this.lit.has(i)
            ? "#fff19e"
            : k === "repulsor"
              ? p[i % p.length]
              : "#617291",
          k === "repulsor"
            ? 3 + 1.2 * (this.strength - (this.hits.get(i) ?? 0))
            : 9,
          a * (i - 0.45),
          a * (i + 0.45),
        );
      }
    }
    if (k === "gravity_clock")
      for (let i = 0; i < this.c.arms; i++)
        disk(
          g,
          294 * cos((T * i) / this.c.arms),
          294 * sin((T * i) / this.c.arms),
          8,
          i === this.hour % this.c.arms ? p[0] : "#526480",
        );
    if (k === "accretion" && !this.w.result) {
      g.save();
      if (this.finite) {
        const s = this.core / 32;
        g.scale(s, s);
      }
      disk(g, 0, 0, 34, "black");
      ring(g, 0, 0, 38, p[2], 6);
      ring(g, 0, 0, 53, p[p.length - 1] + "97", 3);
      g.restore();
    }
    if (this.gates) {
      if (this.chamber?.burstAt == null || this.gates.chute)
        this.gates.paint(g, p);
      return;
    }
    if (k === "laser_drum" && this.chamber?.burstAt == null)
      drawLaser(this, g, p);
    if (k === "oval_cam") {
      const x = this.c.stroke * 0.54,
        y = -this.c.stroke * 0.468;
      g.save();
      g.translate(x, y);
      g.rotate(this.a);
      g.beginPath();
      g.ellipse(0, 0, 140, 133 * this.c.spread + 7, 0, 0, T);
      g.fillStyle = p[1] + "42";
      g.fill();
      g.strokeStyle = p[0];
      g.lineWidth = 5;
      g.stroke();
      for (let j = -4; j <= 4; j++) disk(g, 26 * j, 0, j === 0 ? 11 : 3, p[0]);
      ring(g, 0, 0, 16, "white", 2);
      g.restore();
      return;
    }
    if (k === "field_rotor" && this.c.rotor_pins.startsWith("Wake "))
      return drawWakeRotor(this, g);
    fixtures(this, g, p);
    if (k === "clover_cam" || k === "twin_cams") return;
    if (k === "field_rotor" && this.c.retain_rotor && this.chamber?.released)
      ring(g, 0, 0, this.wall, "#edbc67", 2);
    if (
      k === "field_rotor" &&
      this.c.rotor_pins === "Pockets" &&
      this.bars.length
    ) {
      g.save();
      g.font = "bold 15px sans-serif";
      g.fillStyle = "#ffd667";
      g.textAlign = "center";
      [100, 50, 20, 10, 20, 50, 100].forEach((points, i) =>
        g.fillText(String(points), 60 * (i - 3), 266 - 7 * (i - 3) ** 2),
      );
      g.restore();
    }
    if (this.rig) {
      if (!this.chamber?.released) drawField(this, g);
      this.rig.paint(g);
      return;
    }
    for (const o of this.bars) {
      if (
        k === "field_rotor" &&
        this.c.field_mode === "Halo" &&
        this.c.rotor_pins === "Checkpoint pins" &&
        o.index === 2 &&
        (o.x !== o.u || o.y !== o.v)
      )
        continue;
      if (
        k === "field_rotor" &&
        this.c.rotor_pins === "Orbit bumpers" &&
        o.r === 17 &&
        o.x === o.u
      ) {
        disk(g, o.x, o.y, 17, o.index === 2 ? "#fc5268" : "#ffb333");
        ring(g, o.x, o.y, 17, "#ffecdb", 3);
        continue;
      }
      if (
        k === "field_rotor" &&
        this.c.rotor_pins === "Paired ramps" &&
        o.index === 2
      ) {
        if (o.r === 4) {
          line(g, o.x, o.y, o.u, o.v, o.y < 0 ? "#65d4ff" : "#ff7088", 8);
          continue;
        }
        if (o.r === 12) {
          if (this.t - (this.lastFlash.get(this.bars.indexOf(o)) ?? -1) < 0.18)
            disk(g, o.x, o.y, 12, "#fff8c7");
          ring(g, o.x, o.y, 12, "#ffb84d", 4);
          continue;
        }
      }
      if (
        k === "field_rotor" &&
        this.c.rotor_pins === "Spiral rails" &&
        o.index === 2
      ) {
        if (o.r === 4) {
          const phase = atan2(o.y, o.x) - ((hypot(o.x, o.y) - 79) * 0.31) / 6.8;
          line(
            g,
            o.x,
            o.y,
            o.u,
            o.v,
            cos(phase) > 0 ? "#63caff" : "#ffab58",
            5,
          );
          continue;
        }
        if (o.r === 13) {
          if (this.t - (this.lastFlash.get(this.bars.indexOf(o)) ?? -1) < 0.3)
            disk(g, o.x, o.y, 17, "#ffb454");
          ring(g, o.x, o.y, 13, "#ffe2ce", 3);
          continue;
        }
      }
      if (
        k === "field_rotor" &&
        this.c.rotor_pins === "Flash pins" &&
        o.index === 2 &&
        o.r === 15
      ) {
        const age = this.t - (this.lastFlash.get(this.bars.indexOf(o)) ?? -1);
        if (age < 0.38) {
          disk(g, o.x, o.y, 14, "#ffd5ec");
          ring(g, o.x, o.y, 16 + age * 34, "#ff85bc", 2);
        }
        ring(g, o.x, o.y, 15, "#ffbbdd", 4);
        continue;
      }
      if (
        k === "field_rotor" &&
        [
          "Pulse sectors",
          "Corner pins",
          "Broken halo",
          "Crossed rails",
        ].includes(this.c.rotor_pins) &&
        o.index === 2 &&
        o.r === 13
      ) {
        ring(g, o.x, o.y, 13, "#ffd067", 3);
        continue;
      }
      if (
        k === "field_rotor" &&
        this.c.rotor_pins === "Broken halo" &&
        o.r === 4 &&
        o.index === 2
      ) {
        line(g, o.x, o.y, o.u, o.v, "#64efcf", 6);
        continue;
      }
      if (
        k === "field_rotor" &&
        this.c.rotor_pins === "Crossed rails" &&
        o.index === 2 &&
        (o.r === 4 || o.r === 5)
      ) {
        line(g, o.x, o.y, o.u, o.v, o.r === 4 ? "#79efbd" : "#ff8dc4", 7);
        continue;
      }
      if (
        k === "field_rotor" &&
        ["Pulse ring", "Flared ramps", "Pulse wells", "Swing gates"].includes(
          this.c.rotor_pins,
        ) &&
        o.index === 2
      ) {
        if (o.r === 12 || o.r === 13) {
          if (this.t - (this.lastFlash.get(this.bars.indexOf(o)) ?? -1) < 0.22)
            disk(g, o.x, o.y, o.r, "white");
          ring(
            g,
            o.x,
            o.y,
            o.r,
            this.c.rotor_pins === "Pulse wells" ? "#de99ff" : "#ffbd49",
            4,
          );
          continue;
        }
        if (o.r === 5 || o.r === 6) {
          line(
            g,
            o.x,
            o.y,
            o.u,
            o.v,
            o.r === 5 ? "#78d5ff" : "#ffb642",
            o.r * 2,
          );
          if (o.r === 6) disk(g, o.x, o.y, 8, "white");
          continue;
        }
      }
      if (k === "field_rotor" && this.c.rotor_pins === "Team pins") {
        const colors = ["#ffc040", "#30da99", "#31bef8", "#ff5878"];
        if (o.r === 13 && o.index === 2) {
          ring(g, o.x, o.y, 13, colors[+(o.x > 0) + 2 * +(o.y > 0)], 4);
          continue;
        }
        if (o.index === 0 && this.c.paddle === "Straight") {
          const i = Math.round(((atan2(o.v, o.u) - this.a) * this.c.arms) / T);
          line(
            g,
            o.x,
            o.y,
            o.u,
            o.v,
            colors[(((i % this.c.arms) + this.c.arms) % this.c.arms) % 4],
            2 * o.r,
          );
          continue;
        }
      }
      const { x, y, u, v, r, index } = o,
        col =
          k === "field_rotor" &&
          index === 2 &&
          (x !== u || y !== v) &&
          this.c.rotor_pins === "Pinwheels"
            ? x < 0
              ? "#ffca48"
              : "#fe606d"
            : k === "field_rotor" &&
                index === 2 &&
                (x !== u || y !== v) &&
                this.c.rotor_pins === "Cascade"
              ? "#8feaff"
              : k === "field_rotor" &&
                  index === 2 &&
                  (x !== u || y !== v) &&
                  this.c.rotor_pins === "Chutes"
                ? Math.round((y + 250) / 104) % 2
                  ? "#ffca48"
                  : "#8feaff"
                : (x !== u || y !== v) &&
                    this.c.paddle_color !== "Palette" &&
                    ["propeller", "blade_bloom", "field_rotor"].includes(k)
                  ? this.c.paddle_color === "Mint"
                    ? "#22ce93"
                    : this.c.paddle_color === "Violet"
                      ? "#ca94ff"
                      : this.c.paddle_color === "Coral"
                        ? "#ff536b"
                        : this.c.paddle_color === "Ice"
                          ? "#8feaff"
                          : "#ffca48"
                  : k === "chroma_shift"
                    ? prism[index]
                    : p[index % p.length];
      if (
        k === "field_rotor" &&
        index === 0 &&
        this.c.paddle_color === "Ice" &&
        (this.chamber?.ink || this.chamber?.growth)
      ) {
        const ink = this.chamber.ink;
        line(
          g,
          x,
          y,
          u,
          v,
          ink || this.chamber.shell || this.chamber.light
            ? "#fff8ee"
            : growthColors[0],
          2 * r,
        );
        if (this.c.paddle === "Straight") {
          const arm = Math.round(((atan2(v, u) - this.a) * this.c.arms) / T);
          const tip = ((arm % this.c.arms) + this.c.arms) % this.c.arms;
          disk(
            g,
            u,
            v,
            r,
            this.chamber.shell
              ? "#b478ef"
              : ink
                ? inkColors[1 << (tip % 3)]
                : "#fff8ee",
          );
        }
        continue;
      }
      if (
        k === "field_rotor" &&
        (this.chamber?.compound ||
          this.chamber?.osmosis ||
          this.chamber?.pollination) &&
        index === 2 &&
        r === 10
      ) {
        disk(g, x, y, r, "#263505");
        ring(
          g,
          x,
          y,
          r,
          this.chamber?.pollination
            ? x < 0
              ? "#ff556c"
              : "#48cdec"
            : this.chamber?.osmosis
              ? "#4be3ce"
              : "#b6e84c",
          2,
        );
        continue;
      }
      if (
        k === "field_rotor" &&
        this.chamber?.dipole &&
        index === 2 &&
        r === 9
      ) {
        disk(g, x, y, r, "#23180a");
        ring(g, x, y, r, "#ffca58", 2.5);
        continue;
      }
      if (
        k === "field_rotor" &&
        index === 2 &&
        !o.vx &&
        !o.vy &&
        (x || y) &&
        (((this.chamber?.charge ||
          this.chamber?.molten ||
          this.chamber?.droplets ||
          this.c.rotor_pins === "Lattice pins") &&
          r === 11) ||
          ((this.chamber?.tiers || this.chamber?.cluster) && r === 12) ||
          (this.chamber?.light && r === 10) ||
          (this.chamber?.shell && r === 13) ||
          (this.chamber?.pair && r === 11) ||
          (this.chamber?.thermal && r === 13) ||
          (this.chamber?.density && r === 9) ||
          (this.chamber?.evolution && r === 14) ||
          (this.c.rotor_pins === "Growth pins" && r === 12) ||
          (this.c.rotor_pins === "Ink pins" && r === 16))
      ) {
        const lit =
          this.t - (this.lastFlash.get(this.bars.indexOf(o)) ?? -1) < 0.12;
        disk(
          g,
          x,
          y,
          r,
          this.chamber?.charge
            ? lit
              ? "white"
              : "#160c29"
            : this.chamber?.molten
              ? lit
                ? "#ffbc54"
                : "#371906"
              : this.chamber?.droplets || this.c.rotor_pins === "Lattice pins"
                ? "#072036"
                : r === 14
                  ? "#063426"
                  : lit
                    ? "white"
                    : this.chamber?.cluster
                      ? "#ffba26"
                      : this.chamber?.light
                        ? lightColor(1 << lightBand(x, y))
                        : this.chamber?.shell
                          ? shellColors[shellAt(x, y)]
                          : this.chamber?.pair
                            ? "#fff6a1"
                            : r === 13
                              ? y < 0
                                ? "#38cfff"
                                : "#ff8834"
                              : r === 9 || r === 12
                                ? "#ff69ac"
                                : inkColors[inkAt(x, y)],
        );
        ring(
          g,
          x,
          y,
          r,
          this.chamber?.charge
            ? "#ff86dd"
            : this.chamber?.molten
              ? "#ff8a29"
              : this.chamber?.droplets || this.c.rotor_pins === "Lattice pins"
                ? "#40c7ff"
                : r === 14
                  ? "#50ef92"
                  : "#fff8ee",
          2.5,
        );
        if (r === 14)
          for (let i = 0; i < 10; i++) {
            const dx = cos((i * T) / 10),
              dy = sin((i * T) / 10);
            line(
              g,
              x + dx * r,
              y + dy * r,
              x + dx * (r + 4),
              y + dy * (r + 4),
              "#50ef92",
              2,
            );
          }
        continue;
      }
      if (k === "feed_mill" && this.feedPivots.length) {
        const vertical = this.c.feeder_layout === "Domino pivots";
        if (index === 0 || index === 3) {
          disk(
            g,
            x,
            y,
            r,
            index === 3 ? "#241535" : vertical ? "#ffc044" : "#56c4fc",
          );
          ring(g, x, y, r, index === 3 ? "#ff7d4a" : "white", 2);
        } else {
          line(
            g,
            x,
            y,
            u,
            v,
            index === 2
              ? vertical
                ? "#39d4ef"
                : "#ef3859"
              : vertical
                ? "#fffbe7"
                : "#ff9a34",
            2 * r,
          );
          if (index >= 10) {
            for (const [a, b] of [
              [x, y],
              [u, v],
            ])
              disk(g, a, b, 5, vertical ? "#eb374c" : "#ffdb44");
            if (!vertical) {
              disk(g, (x + u) / 2, (y + v) / 2, 9, "white");
              disk(g, (x + u) / 2, (y + v) / 2, 7, "#52b5f2");
            }
          } else disk(g, u, v, 4, "white");
        }
        continue;
      }
      if (k === "feed_mill" && this.c.feeder_layout === "Rocking ramps") {
        if (index === 0) disk(g, x, y, r, "#ffc73a");
        else if (index === 3) {
          disk(g, x, y, r, "#172923");
          ring(g, x, y, r, "#afea4b", 3);
        } else {
          line(
            g,
            x,
            y,
            u,
            v,
            index === 4 ? "#458af3" : index === 1 ? "#b2ed48" : "#fc852a",
            2 * r,
          );
          if (index === 1) {
            disk(g, (x + u) / 2, (y + v) / 2, 8, "white");
            disk(g, (x + u) / 2, (y + v) / 2, 6, "#fe6840");
          }
          if (index === 2) disk(g, u, v, 4, "white");
        }
        continue;
      }
      if (k === "feed_mill" && this.c.feeder_layout === "Twin plinko") {
        if (index === 0) disk(g, x, y, r, "#3acfff");
        else if (index === 3) {
          disk(g, x, y, r, "#241535");
          ring(g, x, y, r, x === 0 ? "#ffb22e" : "#dc81ff", 3);
          if (!x) disk(g, x, y, 9, "#ffb22e");
        } else {
          line(g, x, y, u, v, index === 1 ? "#ec60e3" : "#a772ff", 2 * r);
          if (index === 2) disk(g, u, v, 3, "white");
        }
        continue;
      }
      if (
        k === "field_rotor" &&
        index === 2 &&
        [
          "Halos",
          "Wheels",
          "Shelves",
          "Flippers",
          "Honeycomb",
          "Triangles",
          "Chimes",
          "Needles",
          "Stepped",
        ].includes(this.c.rotor_pins)
      ) {
        const lit =
          this.t - (this.lastFlash.get(this.bars.indexOf(o)) ?? -1) < 0.16;
        if (x === u && y === v) {
          if (this.c.rotor_pins === "Stepped" && r === 8) {
            disk(g, x, y, 8, lit ? "white" : "#e63762");
            ring(g, x, y, 8, "#ffb1ad", 1.5);
            continue;
          }
          if (this.c.rotor_pins === "Needles") {
            disk(g, x, y, r, lit ? "white" : "#0dacca");
            disk(g, x - 1.5, y - 2, 2, "#a1fbff");
            continue;
          }
          if (this.c.rotor_pins === "Chimes") {
            const color = y > 150 ? "#27baff" : y > 0 ? "#ffcf47" : "#ff9c21";
            disk(g, x, y, r, lit ? "white" : color);
            ring(g, x, y, r + (lit ? 7 : 2), lit ? color : color + "66", 2);
            disk(g, x, y, r * 0.43, "white");
            continue;
          }
          if (this.c.rotor_pins === "Triangles" && r === 17) {
            disk(g, x, y, r, lit ? "white" : "#ffba36");
            ring(g, x, y, r, "#fff0c6", 2);
            disk(g, x - 3, y - 4, 4, "white");
            continue;
          }
          const pink = this.c.rotor_pins === "Halos";
          if (pink) ring(g, x, y, 15, lit ? "white" : "#ff559944", lit ? 3 : 1);
          disk(
            g,
            x,
            y,
            this.c.rotor_pins === "Honeycomb" ? 7 : 5,
            lit
              ? "white"
              : this.c.rotor_pins === "Honeycomb"
                ? "#fc99ef"
                : pink
                  ? "#ff5499"
                  : "#ffb434",
          );
        } else if (this.c.rotor_pins === "Stepped") {
          line(
            g,
            x,
            y,
            u,
            v,
            lit ? "white" : r === 5 ? "#ffc94e" : "#19cee9",
            2 * r,
          );
          if (r === 5) disk(g, u, v, 3, "#fffbd0");
        } else if (this.c.rotor_pins === "Needles") {
          line(g, x, y, u, v, lit ? "white" : "#5beabc", 2 * r);
          disk(g, x, y, 4, "#ffe18b");
        } else
          line(
            g,
            x,
            y,
            u,
            v,
            this.c.rotor_pins === "Triangles"
              ? lit
                ? "white"
                : "#927bff"
              : lit || Math.min(y, v) < -235
                ? "white"
                : this.c.rotor_pins === "Honeycomb"
                  ? "#cd77ff"
                  : this.c.rotor_pins === "Flippers" ||
                      this.c.rotor_pins === "Shelves"
                    ? "#ffad34"
                    : "#44ddfa",
            2 * r,
          );
        continue;
      }
      if (x === u && y === v) {
        if (k === "field_rotor" && r === 4) {
          const layout = this.c.rotor_pins;
          if (layout === "Pockets" || layout === "Funnel") {
            disk(
              g,
              x,
              y,
              5,
              layout === "Funnel" || x === 0
                ? "#ffc540"
                : x < 0
                  ? "#ff445d"
                  : "#35e8fa",
            );
            continue;
          }
          if (
            ["Staggered", "Helix", "Warped", "Levers", "Slopes"].includes(
              layout,
            )
          ) {
            const lit = this.pinLights.has(this.bars.indexOf(o));
            disk(g, x, y, lit ? 6 : 4, lit ? "#ffca48" : "#486174");
            continue;
          }
          disk(
            g,
            x,
            y,
            r,
            layout === "Pinwheels"
              ? "#5acaff"
              : layout === "Trapdoors"
                ? "#ffcb49"
                : layout === "Cascade"
                  ? Math.round((y + 220) / 92) % 2
                    ? "#c285ff"
                    : "#55edff"
                  : layout === "Rings"
                    ? "#ffc24f"
                    : layout === "Spiral"
                      ? "#50acff"
                      : layout === "Rows"
                        ? "#ff555e"
                        : "hsl(" + (x + 260) * 0.63 + " 96% 66%)",
          );
          continue;
        }
        if (k === "planetary")
          for (let j = 0; j < 14; j++) {
            const a = o.spin * this.t + (j * T) / 14;
            line(
              g,
              x + cos(a) * (r - 6),
              y + sin(a) * (r - 6),
              x + cos(a) * (r + 5),
              y + sin(a) * (r + 5),
              col,
              9,
            );
          }
        if (
          k === "rim_bells" &&
          this.w.tick - (this.hits.get(index) ?? -100) < 30
        )
          ring(g, x, y, r + 6, "#fff3a9", 6);
        if (this.finite && k === "chime")
          ring(
            g,
            x,
            y,
            r + 7,
            "#ffde8b",
            5,
            -PI / 2,
            -PI / 2 + T * min(1, (this.hits.get(index) ?? 0) / this.strength),
          );
        disk(
          g,
          x,
          y,
          r,
          this.lit.has(index) && k === "chime" ? col : "#141b2f",
        );
        ring(g, x, y, r, col, 4);
        disk(g, x, y, r * 0.42, col + "73");
        disk(g, x, y, 5, col);
        if (this.finite && this.collectorB > 0) {
          g.fillStyle = "white";
          g.textAlign = "center";
          g.font = "bold 18px monospace";
          g.fillText(
            index === 0 ? "A" : index === this.collectorB ? "B" : "−",
            x,
            y + 6,
          );
        }
        if (this.poleCount > 0)
          for (let i = 1; i < 4; i++)
            ring(g, x, y, 22 + i * 14 + 8 * sin(this.a * 4), col + "52", 2);
      } else {
        line(g, x, y, u, v, "#354159", 2 * r + 3);
        line(g, x, y, u, v, col, r);
      }
    }
    drawSifters(this, g, p);
    drawCarousel(this, g, p);
    drawRotors(this, g, p);
    if (k === "eccentric" && this.bars.length) disk(g, 0, 0, 12, p[0]);
    if (["propeller", "geneva", "scissor"].includes(k)) {
      disk(g, 0, 0, 28, "#282e41");
      ring(g, 0, 0, 23, p[0], 3);
      disk(g, 0, 0, 8, "white");
    }
  }
}
