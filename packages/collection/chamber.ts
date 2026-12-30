import { growthScale, lightScale } from "./rotorFixtures";
import { isCapsule, carousels, capsuleGap, loadAt } from "./carousels";
import { contour, rippled, insideFan } from "./sifters";
import { clearance, constrain } from "./linkages";
import type { Machine } from "./machines";
import {
  type Marble,
  type Pen,
  PI,
  T,
  dt,
  cos,
  sin,
  hypot,
  min,
  max,
  ring,
  line,
  disk,
} from "./system";

// The duration tunes the recharge period. Only a machine contact can release
// a child, and only a packed chamber can break its boundary.
export class Chamber {
  get vented() {
    return (
      this.m.kind === "field_rotor" &&
      (this.m.c.rotor_pins === "Vented pins" ||
        this.m.c.rotor_pins === "Twin vent") &&
      !this.faces.length
    );
  }
  get ventHalfWidth() {
    return this.m.c.rotor_pins === "Twin vent"
      ? (this.m.c.pin_distance || 126) / 520
      : 0.125;
  }
  get ventAngle() {
    return this.m.c.rotor_pins === "Twin vent"
      ? this.m.a * 0.42
      : -PI / 2 + this.m.a * 0.28;
  }
  exits: { angle: number; time: number; r: number; id: number }[] = [];
  vent(b: Marble) {
    const { m } = this;
    if (
      this.released ||
      hypot(b.x, b.y) < m.wall - this.radius ||
      b.x * b.vx + b.y * b.vy <= 0
    )
      return false;
    const angle = Math.atan2(b.y, b.x);
    if (
      cos((angle - this.ventAngle) * m.c.ring_gaps) <
      cos(this.ventHalfWidth * m.c.ring_gaps)
    )
      return false;
    this.exits.push({ angle, time: m.t, r: m.wall, id: b.id });
    if (this.exits.length > 64) this.exits.shift();
    // Replace the escaped marble at the opposite side of the feeder.
    b.x = -60 * cos(angle);
    b.y = -60 * sin(angle);
    b.vx = -220 * cos(angle);
    b.vy = -220 * sin(angle);
    if (m.c.rotor_pins === "Twin vent") this.split(b, -cos(angle), -sin(angle));
    return true;
  }
  burstAt: number | null = null;
  coverage = 0;
  initial: number;
  radius: number;
  packedTicks = 0;
  readonly growth: boolean;
  readonly evolution: boolean;
  readonly density: boolean;
  readonly osmosis: boolean;
  readonly thermal: boolean;
  readonly shell: boolean;
  readonly light: boolean;
  readonly tiers: boolean;
  readonly cluster: boolean;
  readonly dipole: boolean;
  readonly compound: boolean;
  readonly pollination: boolean;
  readonly droplets: boolean;
  readonly charge: boolean;
  readonly molten: boolean;
  readonly heatCycle: boolean;
  readonly pair: boolean;
  readonly takeover: boolean;
  readonly faces: { x: number; y: number }[];
  readonly bonded: boolean;
  readonly links: number[] = [];
  private pairedAt = new Map<number, number>();
  private scale(stage: number) {
    return this.osmosis
      ? [1.45, 1.08, 0.74, 0.56][stage]
      : this.tiers
        ? [1, 1.8, 3][stage]
        : this.light
          ? lightScale[stage]
          : this.pair
            ? [1, 1.65, 2.35, 3.1, 4][stage]
            : this.shell
              ? stage === 0
                ? 0.74
                : 1.05
              : this.evolution
                ? 1 + stage * 0.34
                : this.density
                  ? 0.85 + stage * 0.1
                  : growthScale(stage);
  }
  readonly ink: boolean;
  private growthUnit = 0;
  domainArea = 0;
  get restricted() {
    return this.m.kind === "split_bed" || this.m.kind === "rocker_jaw";
  }
  released = false;
  lastHit = -1;
  constructor(readonly m: Machine) {
    const { kind, c, balls, w } = m;
    this.evolution =
      kind === "field_rotor" && c.rotor_pins === "Evolution pins";
    this.tiers = kind === "field_rotor" && c.rotor_pins === "Tier pins";
    this.takeover = kind === "field_rotor" && c.rotor_pins === "Takeover pins";
    const sides =
      kind === "field_rotor" &&
      c.rotor_pins !== "Twin vent" &&
      c.arena_sides >= 3
        ? c.arena_sides
        : 0;
    this.faces = Array.from({ length: sides }, (_, i) => ({
      x: cos((T * i) / sides),
      y: sin((T * i) / sides),
    }));
    this.charge = kind === "field_rotor" && c.rotor_pins === "Charge pins";
    this.molten = kind === "field_rotor" && c.rotor_pins === "Molten pins";
    this.heatCycle =
      kind === "field_rotor" && c.rotor_pins === "Heat cycle pins";
    this.droplets = kind === "field_rotor" && c.rotor_pins === "Droplet pins";
    this.cluster = kind === "field_rotor" && c.rotor_pins === "Cluster pins";
    this.dipole = kind === "field_rotor" && c.rotor_pins === "Dipole pins";
    this.compound = kind === "field_rotor" && c.rotor_pins === "Compound pins";
    this.pollination =
      kind === "field_rotor" && c.rotor_pins === "Pollination pins";
    this.light = kind === "field_rotor" && c.rotor_pins === "Light pins";
    this.shell = kind === "field_rotor" && c.rotor_pins === "Shell pins";
    this.pair =
      kind === "field_rotor" &&
      ["Pair pins", "Mercury pins"].includes(c.rotor_pins);
    this.bonded =
      this.pair && c.rotor_pins === "Pair pins" && c.pair_style === "Bonded";
    this.thermal = kind === "field_rotor" && c.rotor_pins === "Thermal pins";
    this.density = kind === "field_rotor" && c.rotor_pins === "Density pins";
    this.osmosis = kind === "field_rotor" && c.rotor_pins === "Osmosis pins";
    this.growth =
      this.tiers ||
      this.light ||
      this.pair ||
      this.shell ||
      this.evolution ||
      this.density ||
      this.osmosis ||
      (kind === "field_rotor" && c.rotor_pins === "Growth pins");
    this.ink = kind === "field_rotor" && c.rotor_pins === "Ink pins";
    this.initial = m.active = min(
      c.count,
      kind === "feed_mill" && c.feeder_layout === "Seesaws"
        ? 1
        : kind === "feed_mill" && c.feeder_layout === "Domino pivots"
          ? 3
          : kind === "feed_mill" && c.feeder_layout !== "Single"
            ? 2
            : kind === "field_rotor"
              ? c.starters
              : [
                    "planetary",
                    "square_orbit",
                    "split_vanes",
                    "eight_swarm",
                    "tripod",
                    "spiral_mill",
                    "eccentric",
                    "bumper_capsule",
                    "flip_capsule",
                  ].includes(kind) ||
                  (kind === "orbit_cross" && c.crank_style === "Swept")
                ? 1
                : kind === "tier_rotor"
                  ? 2
                  : kind === "blade_bloom"
                    ? 4
                    : 5,
    );
    this.radius = c.radius;
    for (const b of balls) {
      b.hidden = b.id >= m.active;
      if (b.hidden) continue;
      w.dispatch("spawn", b.id);
      b.level = 0;
      b.tint = kind === "chroma_shift" ? b.id % 4 : 0;
      if (kind === "blade_bloom" && c.bend === 0) b.tint = b.id % 3;
      if (this.tiers) b.tint = b.id === 0 ? 1 : 0;
      if (this.takeover) b.tint = (b.id + c.seed) % 8;
      if (this.charge) b.tint = b.id === 0 ? 0.68 : 0;
      if (this.molten) b.tint = 0.45;
      if (this.heatCycle) b.tint = 0.08 + 0.24 * w.rng();
      if (this.droplets) b.tint = b.id % 5;
      if (this.cluster) b.tint = b.id % 4;
      if (this.dipole) b.tint = (b.id + c.seed) % 2;
      if (this.compound) b.tint = 1 << ((b.id + c.seed) % 7);
      if (this.pollination) b.tint = (b.id + c.seed) % 2;
      if (this.light) b.tint = 1 << (b.id % 7);
      if (this.shell)
        b.tint = c.layered_shells ? 1 + (b.id % 2) : [1, 2, 0, 0, 0][b.id % 5];
      if (this.pair)
        b.tint = this.bonded
          ? Number(b.id % 3 === 0)
          : c.reversible_pairs
            ? b.id % 3 === 0
              ? 1
              : 0
            : c.rotor_pins === "Mercury pins"
              ? 0
              : b.id % 3 === 0
                ? 2
                : 0;
      if (this.thermal) b.tint = [0, 0, 1, 2][b.id % 4];
      if (this.density) b.tint = b.id % 4;
      if (this.osmosis) b.tint = 0;
      if (this.evolution) b.tint = [2, 1, 0, 0][b.id % 4];
      if (this.ink) b.tint = 1 << (b.id % 3);
      if (kind === "rotor_duel") b.tint = b.id % 2;
      b.x = (b.id - (m.active - 1) * 0.5) * 38 + (w.rng() - 0.5) * 28;
      b.y =
        kind === "pulse_die"
          ? -122
          : [
                "anvil",
                "bowl_press",
                "comb_press",
                "vent_press",
                "funnel_press",
                "pulse_ring",
              ].includes(kind)
            ? 15
            : -253 + w.rng() * 28;
      if (
        kind === "field_rotor" &&
        ["Wheels", "Shelves"].includes(c.rotor_pins)
      ) {
        b.x = -100 + (b.id % 2) * 19;
        b.y = -254 + 23 * b.id;
      }
      if (["springboard", "rocker_jaw", "split_bed", "cam_drop"].includes(kind))
        b.y = -102;
      if (["feed_mill", "hopper_gears", "chute_stamp"].includes(kind)) {
        b.x *= 0.43;
        b.y =
          kind === "feed_mill" && c.feeder_layout !== "Single" ? -251 : -178;
      }
      if (kind === "curl_iris") {
        b.x *= 0.42;
        b.y = 0;
      }
      if (kind === "portal_iris") b.y = -50;
      if (
        kind === "spring_jaws" ||
        kind === "snail_sluice" ||
        kind === "air_curtain"
      ) {
        b.x *= 0.38;
        b.y = -45;
      }
      if (kind === "bumper_capsule") b.x = (w.rng() - 0.5) * 100;
      if (kind === "annulus") b.y = -110;
      if (kind === "shutter_mill") {
        b.x *= 0.35;
        b.y = -204;
      }
      if (kind === "comb_press") {
        b.y = 117;
        b.x = (b.id - (m.active - 1) * 0.5) * 46;
      }
      if (kind === "field_rotor" && c.rotor_pins === "Team pins") {
        b.x = (b.id % 2 ? 1 : -1) * (146 + 42 * w.rng());
        b.y = (b.id % 4 < 2 ? -1 : 1) * (146 + 42 * w.rng());
      }
      if (m.gates) b.y = -82;
      if (m.gates?.gyro || m.gates?.rings.length === 3) {
        b.x *= 0.45;
        b.y = -26;
      }
      b.vx = 115 * (w.rng() - 0.5);
      b.vy = 350 + 85 * w.rng();
    }
    this.updateLabel();
  }
  updateLabel() {
    const { m } = this;
    if (m.kind === "rotor_duel") {
      const [ice, fire] = m.rotorPoints;
      const tally = "ICE " + ice + "  •  FIRE " + fire;
      m.label =
        this.burstAt === null
          ? tally
          : tally +
            "  •  " +
            (ice === fire ? "TIE" : ice > fire ? "ICE WINS" : "FIRE WINS");
      return;
    }
    if (m.kind === "spring_jaws" && this.burstAt === null) {
      m.label =
        Math.round(loadAt(m.a) * 100) + "% LOAD  •  " + m.w.score + " SPLITS";
      return;
    }
    if (m.kind === "chroma_shift") {
      m.label =
        (this.burstAt !== null ? "BURST!  •  " : "") +
        m.shifts +
        " SHIFTS  •  " +
        m.w.score +
        " SPLITS";
      return;
    }
    m.label =
      this.burstAt !== null
        ? m.active + " MARBLES  •  BURST!"
        : m.active +
          " / " +
          m.c.count +
          "  •  " +
          (m.active === m.c.count
            ? "PRESSURE"
            : (m.gates?.label ??
              (m.kind === "portal_iris"
                ? "CROSS A PORTAL"
                : m.kind === "wobble_piston"
                  ? "HIT A LIT ARC"
                  : m.kind === "laser_drum"
                    ? "CROSS TO SPLIT"
                    : "HIT TO SPLIT")));
  }
  split(b: Marble, nx: number, ny: number) {
    const { m, initial } = this,
      { w, c, t } = m;
    if (m.active >= c.count || t < (b.ready ?? 0)) return false;
    const other = m.balls[m.active++];
    const spread = 230 + w.rng() * 100;
    const vx = b.vx * 0.64 + nx * 230,
      vy = b.vy * 0.64 + ny * 230;
    other.hidden = false;
    other.trail = [];
    other.size = b.size;
    other.level = b.level = (b.level ?? 0) + 1;
    if (this.growth) {
      if (this.evolution) b.tint = min(7, (b.tint ?? 0) + 1);
      if (this.osmosis) b.tint = min(3, Math.floor((b.level ?? 0) / 3));
      other.tint = this.light
        ? 1 << (other.id % 7)
        : this.osmosis
          ? min(3, Math.floor((other.level ?? 0) / 2))
          : this.density || this.shell
            ? b.tint
            : 0;
      if (this.shell && c.layered_shells) {
        b.tint = max(0, (b.tint ?? 0) - 1);
        other.tint = 0;
      }
      if (this.pair && c.reversible_pairs) {
        other.tint = b.tint = max(0, (b.tint ?? 0) - 1);
        this.pairedAt.set(b.id, t);
        this.pairedAt.set(other.id, t);
      }
      other.size = this.growthUnit || c.radius;
    } else if (this.heatCycle)
      other.tint = b.tint = min(1, (b.tint ?? 0) + 0.17);
    else if (this.charge)
      other.tint = b.tint = min(1, (b.tint ?? 0) * 0.84 + 0.02);
    else if (this.molten) other.tint = b.tint = 1;
    else if (this.droplets) other.tint = other.id % 5;
    else if (this.dipole) other.tint = 1 - (b.tint ?? 0);
    else if (this.compound) other.tint = 1 << ((other.id + c.seed) % 7);
    else if (this.pollination)
      other.tint =
        b.tint === 2 && other.id % 3 === 0 ? (other.id + w.c.seed) % 2 : b.tint;
    else if (
      this.takeover ||
      m.kind === "chroma_shift" ||
      this.ink ||
      this.thermal ||
      this.cluster
    )
      other.tint = b.tint;
    else other.tint = b.tint = b.level;
    // Estimate time remaining per doubling. Let early generations recharge
    // more slowly and give late arrivals another chance to catch the blades.
    const generations = max(1, Math.log2(c.count / initial));
    const lead =
      (0.72 * c.duration * Math.log2(m.active / initial)) / generations - t;
    const flight =
      m.kind === "tier_rotor"
        ? 0.18
        : m.kind === "flip_capsule"
          ? 0.87
          : m.kind === "air_curtain"
            ? 1.59
            : carousels.has(m.kind)
              ? isCapsule(m.kind)
                ? 0.37
                : 0.52
              : [
                    "propeller",
                    "vice",
                    "pendulum_hammer",
                    "prism_striker",
                    "flywheel",
                    "tip_wheel",
                    "pocket_wheel",
                    "turbine",
                    "cup_press",
                    "pulse_ring",
                    "springboard",
                    "escapement",
                    "elbow_wheel",
                    "split_bed",
                    "rocker_jaw",
                    "cam_drop",
                    "oval_cam",
                    "sickle",
                    "four_bar",
                    "curl_iris",
                    "tri_rotor",
                    "anvil_rocker",
                    "orbit_cross",
                    "piston_cross",
                    "sector_trap",
                    "flex_bar",
                    "chroma_shift",
                    "wobble_piston",
                    "pole_motor",
                    "portal_iris",
                    "hub_sweep",
                    "gear_cluster",
                    "slot_star",
                    "twin_cams",
                    "clover_cam",
                    "square_spiral",
                  ].includes(m.kind)
                ? m.kind === "chroma_shift"
                  ? 1.38
                  : m.kind === "portal_iris" || m.kind === "flex_bar"
                    ? 1.05
                    : 0.68
                : m.kind === "planetary"
                  ? 0.34
                  : 0.24;
    // Broken rails leave fewer contact surfaces for later generations.
    const recharge =
      m.kind === "field_rotor" && ["Cells", "Breach"].includes(c.rotor_pins)
        ? 0.45
        : 0.64;
    const delay = max(
      0.07,
      (recharge * c.duration) / generations - flight + 0.32 * lead,
    );
    b.ready = t + delay * (0.68 + 0.58 * w.rng());
    other.ready = t + delay * (0.68 + 0.58 * w.rng());
    other.x = b.x - ny * this.radius;
    other.y = b.y + nx * this.radius;
    b.x += ny * this.radius;
    b.y -= nx * this.radius;
    other.vx = vx - ny * spread;
    other.vy = vy + nx * spread;
    b.vx = vx + ny * spread;
    b.vy = vy - nx * spread;
    if (m.kind === "polygon_lock" && m.active % 3 === 0) {
      const angle = w.rng() * T;
      other.x = 78 * cos(angle);
      other.y = 78 * sin(angle);
    }
    w.dispatch("spawn", other.id);
    this.lastHit = t;
    const previous = w.events.length;
    w.emit("split", b);
    if (w.events.length > previous)
      w.events[previous].hz =
        220 *
        2 **
          ((c.pitch + [0, 3, 5, 7, 10, 12, 15, 19][min(7, b.level - 1)]) / 12);
    return true;
  }
  // Short-range attraction between matching marbles. Relative speed
  // damping acts along the bond only, preserving center-of-mass momentum.
  cohere() {
    const { m, radius } = this;
    this.links.length = 0;
    if (
      !(
        this.bonded ||
        this.cluster ||
        this.droplets ||
        this.molten ||
        this.dipole
      ) ||
      this.released ||
      this.burstAt !== null
    )
      return;
    const reach = radius * (this.dipole ? 4.6 : this.droplets ? 2.6 : 3.6);
    for (let i = 0; i < m.active; i++) {
      const a = m.balls[i];
      if (this.molten) a.tint = max(0, (a.tint ?? 0) - dt * 0.34);
      for (let j = i + 1; j < m.active; j++) {
        const b = m.balls[j];
        if (this.cluster && a.tint !== b.tint) continue;
        const x = b.x - a.x,
          y = b.y - a.y,
          d2 = x * x + y * y;
        if (d2 >= reach * reach || d2 === 0) continue;
        const d = Math.sqrt(d2),
          nx = x / d,
          ny = y / d;
        const separating = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (this.bonded) {
          const rest = (a.size ?? radius) + (b.size ?? radius);
          if (d > rest * 1.6 || Math.abs(separating) > 280) continue;
          this.links.push(i, j);
          const force =
            dt * min(5500, max(0, (d - rest) * 330 + separating * 19));
          a.vx += force * nx;
          a.vy += force * ny;
          b.vx -= force * nx;
          b.vy -= force * ny;
          continue;
        }
        if (this.dipole) {
          // A bounded, symmetric toy force: opposite polarities attract,
          // like polarities repel. The contact solver handles physical overlap.
          const strength = m.c.pull * 24 * (1 - d / reach);
          const direction = a.tint === b.tint ? -1 : 1;
          const impulse =
            dt *
            (direction * strength +
              (direction > 0 ? Math.max(0, separating) * 7 : 0));
          a.vx += nx * impulse;
          a.vy += ny * impulse;
          b.vx -= nx * impulse;
          b.vy -= ny * impulse;
          continue;
        }
        // Cooler glass resists separation. Contacts conduct heat without
        // increasing the total stored in the pair.
        let viscosity = 1;
        if (this.molten) {
          const heat = a.tint ?? 0,
            other = b.tint ?? 0;
          const delta = (other - heat) * dt * 4;
          a.tint = heat + delta;
          b.tint = other - delta;
          viscosity = 2.2 - 0.9 * (heat + other);
        }
        const impulse =
          dt *
          min(
            4800,
            max(0, (d - 2 * radius) * 180 + separating * 16 * viscosity),
          );
        a.vx += nx * impulse;
        a.vy += ny * impulse;
        b.vx -= nx * impulse;
        b.vy -= ny * impulse;
      }
    }
  }
  prepare() {
    if (
      this.bonded ||
      this.cluster ||
      this.droplets ||
      this.molten ||
      this.dipole
    )
      this.cohere();
    const { m } = this;
    // Grow discs as the population rises so a bounded pool can fill the drum.
    let area = m.wall ** 2;
    if (this.faces.length)
      area *= (this.faces.length * sin(T / this.faces.length)) / T;
    for (const b of m.bars)
      area -=
        (m.kind === "spiral_mill" || m.kind === "wave_press" ? 0 : b.r * b.r) +
        (2 * b.r * hypot(b.u - b.x, b.v - b.y)) / PI;
    if (isCapsule(m.kind)) area += 258 ** 2 + (4 * 258 * 82) / PI - m.wall ** 2;
    if (m.kind === "wave_rollers")
      area = m.wall ** 2 - 65 ** 2 - m.c.arms * 30 ** 2;
    if (m.kind === "sector_trap")
      area = m.wall ** 2 - ((m.c.stroke + 44) ** 2 * m.c.gap) / 180;
    if (m.kind === "oval_cam")
      area = m.wall ** 2 - 140 * (133 * m.c.spread + 7);
    if (m.gates?.tray) area *= m.active / max(1, m.active - m.gates.exits);
    if (m.bin) {
      area = (m.bin.width * m.bin.height * 4) / PI;
      if (m.kind !== "bellows")
        for (const b of m.bars)
          area -= b.r * b.r + (2 * b.r * hypot(b.u - b.x, b.v - b.y)) / PI;
    }
    // The side guides isolate two unused slivers from the sifter.
    if (m.kind === "sieve_press") area -= 0.25 * m.wall ** 2;
    if (this.restricted) {
      if (!this.domainArea || m.w.tick % 6 === 0) {
        let cells = 0;
        for (let x = -300; x <= 300; x += 16)
          for (let y = -300; y <= 300; y += 16)
            if (x * x + y * y <= m.wall ** 2 && clearance(m, x, y) > 0) cells++;
        this.domainArea = (cells * 256) / PI;
      }
      area = this.domainArea;
    }
    // Rigid cam lobes overlap near the axle. Measure their union once rather
    // than subtracting the same space once per lobe.
    if (m.kind === "clover_cam" || m.kind === "twin_cams") {
      if (!this.domainArea) {
        for (let x = -300; x <= 300; x += 10)
          for (let y = -300; y <= 300; y += 10)
            if (m.bars.some((b) => barDistance(b, x, y) <= 0))
              this.domainArea += 100;
      }
      area =
        (m.rounded ? (4 * m.edge ** 2) / PI : m.wall ** 2) -
        this.domainArea / PI;
    }
    const target = min(
      48,
      Math.sqrt(
        (max((this.restricted || m.bin ? 0.1 : 0.51) * m.wall ** 2, area) *
          (m.kind === "spoke_maze"
            ? 1.18
            : carousels.has(m.kind)
              ? 1.04
              : 0.8)) /
          m.c.count,
      ),
    );
    const fill = (m.active - this.initial) / max(1, m.c.count - this.initial);
    this.radius = m.c.radius + max(0, target - m.c.radius) * Math.sqrt(fill);
    // Preserve total disc area while distributing it across the growth stages.
    if (this.growth) {
      let areaUnits = 0;
      for (let i = 0; i < m.active; i++)
        areaUnits += this.scale(m.balls[i].tint ?? 0) ** 2;
      this.growthUnit = this.radius * Math.sqrt(m.active / areaUnits);
    }
    const lag =
      m.progress -
      (0.68 * Math.log2(m.active / this.initial)) /
        max(1, Math.log2(m.c.count / this.initial));
    const boost = max(0, min(2, (lag - 0.07) * 9));
    const drawIn =
      !this.released &&
      [
        "split_vanes",
        "tier_rotor",
        "tripod",
        "eight_swarm",
        "field_rotor",
      ].includes(m.kind);
    for (let i = 0; i < m.active; i++) {
      const b = m.balls[i];
      b.size = this.growth
        ? this.growthUnit * this.scale(b.tint ?? 0)
        : this.radius;
      if (m.kind === "grade_drum") {
        b.tint = b.id % 4;
        b.size = this.radius * (0.87 + 0.09 * b.tint);
      }
      if (m.gates?.track.has(i)) {
        b.size = 10;
        continue;
      }
      if (b.ready && b.ready > m.t) b.ready -= dt * boost;
      // Circulate settled balls back through the mechanism.
      const speed = hypot(b.vx, b.vy);
      if (m.gates?.tray && b.lane === m.gates.rings.length) continue;
      if (m.kind === "vernier_lock" && b.lane === 1) {
        const d = max(1, hypot(b.x, b.y));
        const out = (b.x * b.vx + b.y * b.vy) / d;
        const tangent = (b.x * b.vy - b.y * b.vx) / d;
        // Outer race conveyor runs against the rotating slot.
        b.vx +=
          (dt * (b.x * max(0, 360 - out) + b.y * (420 + tangent) * 2.5)) / d;
        b.vy +=
          (dt * (b.y * max(0, 360 - out) - b.x * (420 + tangent) * 2.5)) / d;
        continue;
      }
      if (m.kind === "flip_capsule") continue;
      if (drawIn) {
        b.vx -= dt * 5 * b.x;
        b.vy -= dt * 5 * b.y;
      }
      if (m.rig && !this.released) {
        if (m.c.rotor_pins === "Speed filter") continue;
        if (m.c.rotor_pins === "Twin vent") {
          // Steer a circulating feeder toward the next aperture. Only an
          // outward crossing there may produce a twin.
          const q =
            this.ventAngle +
            (T * (i % m.c.ring_gaps)) / m.c.ring_gaps +
            0.09 * m.c.speed;
          const x = 1.25 * m.wall * cos(q) - b.x,
            y = 1.25 * m.wall * sin(q) - b.y;
          const gain = 810 / (hypot(x, y) || 1);
          b.vx += dt * 14 * (gain * x - b.vx);
          b.vy += dt * 14 * (gain * y - b.vy);
          continue;
        }
        if (m.c.rotor_pins === "Closing cell") {
          const d = hypot(b.x, b.y) || 1;
          const theta = Math.atan2(b.y, b.x);
          b.vx += dt * (2000 * cos(theta) + (850 * b.x) / d);
          b.vy += dt * (2000 * sin(theta) + (850 * b.y) / d);
        }
      }
      if (speed < 225) {
        const a = Math.atan2(-b.y, -b.x) + (i % 2 ? 0.38 : -0.38);
        b.vx = 350 * cos(a);
        b.vy = 350 * sin(a);
      }
    }
  }
  separate(settling = false) {
    const { m } = this,
      diameter = 2 * this.radius,
      riders = m.gates?.track.size ? m.gates.track : undefined,
      graded = !settling && (m.kind === "grade_drum" || this.growth);
    for (let i = 0; i < m.active; i++) {
      const b = m.balls[i];
      if (riders?.has(i)) continue;
      const size = b.size ?? this.radius;
      for (let j = i + 1; j < m.active; j++) {
        if (riders?.has(j)) continue;
        const o = m.balls[j],
          dx = o.x - b.x,
          contact = graded ? size + (o.size ?? this.radius) : diameter;
        if (Math.abs(dx) >= contact) continue;
        const dy = o.y - b.y,
          squared = dx * dx + dy * dy;
        if (squared >= contact * contact) continue;
        const d = Math.sqrt(squared),
          nx = d ? dx / d : 1,
          ny = d ? dy / d : 0;
        const overlap = (contact - d) * 0.5;
        b.x -= nx * overlap;
        b.y -= ny * overlap;
        o.x += nx * overlap;
        o.y += ny * overlap;
        const impulse = max(0, (b.vx - o.vx) * nx + (b.vy - o.vy) * ny) * 0.96;
        if (this.takeover && !settling && impulse > 85 && b.tint !== o.tint) {
          const a = b.tint ?? 0,
            z = o.tint ?? 0;
          const rank = (color: number) => (color + m.c.seed) % 8;
          b.tint = o.tint = rank(a) > rank(z) ? a : z;
        }
        if (this.charge && !settling && impulse > 50) {
          // Impacts add charge. Transfer some of the difference between neighbors.
          const a = b.tint ?? 0,
            z = o.tint ?? 0;
          const gain = min(0.014, impulse / 25000) * (m.active / m.c.count),
            transfer = (z - a) * 0.16;
          b.tint = min(1, a + transfer + gain);
          o.tint = min(1, z - transfer + gain);
        }
        if (
          this.pollination &&
          !settling &&
          impulse > 75 &&
          b.tint !== o.tint &&
          m.t - (this.pairedAt.get(i) ?? -1) > 0.34 &&
          m.t - (this.pairedAt.get(j) ?? -1) > 0.34
        ) {
          if ((b.tint ?? 0) < 2 && (o.tint ?? 0) < 2) {
            if ((i + j) % 2) b.tint = 2;
            else o.tint = 2;
          } else if (m.w.rng() < 0.08) {
            if (b.tint === 2) o.tint = 2;
            else b.tint = 2;
          }
          this.pairedAt.set(i, m.t);
          this.pairedAt.set(j, m.t);
        }
        // An abstract reaction palette, not a chemical model: hard impacts
        // combine color masks. A cooldown avoids repeated contact reactions.
        if (
          this.compound &&
          !settling &&
          impulse > 95 &&
          b.tint !== o.tint &&
          m.t - (this.pairedAt.get(i) ?? -1) > 0.4 &&
          m.t - (this.pairedAt.get(j) ?? -1) > 0.4
        ) {
          const mixed = (b.tint ?? 1) | (o.tint ?? 2);
          b.tint = mixed;
          o.tint = 1 << ((j + m.c.seed + Math.floor(m.t * 3)) % 7);
          this.pairedAt.set(i, m.t);
          this.pairedAt.set(j, m.t);
        }
        // Equal tiers trade a promotion for a fresh starter on a hard hit.
        if (
          this.pair &&
          !settling &&
          impulse > 115 &&
          b.tint === o.tint &&
          (b.tint ?? 0) < 4 &&
          m.t - (this.pairedAt.get(i) ?? -1) > 0.38 &&
          m.t - (this.pairedAt.get(j) ?? -1) > 0.38
        ) {
          const [winner, starter] =
            b.vx ** 2 + b.vy ** 2 >= o.vx ** 2 + o.vy ** 2 ? [b, o] : [o, b];
          winner.tint = (winner.tint ?? 0) + 1;
          starter.tint = 0;
          this.pairedAt.set(i, m.t);
          this.pairedAt.set(j, m.t);
        }
        b.vx -= impulse * nx;
        b.vy -= impulse * ny;
        o.vx += impulse * nx;
        o.vy += impulse * ny;
      }
      if (settling) {
        if (b.y > 420 - this.radius) {
          b.y = 420 - this.radius;
          b.vy = -Math.abs(b.vy) * 0.28;
          b.vx *= 0.91;
        }
        if (b.y < -420) {
          b.y = -420;
          b.vy = Math.abs(b.vy) * 0.32;
        }
        if (Math.abs(b.x) > 330 - this.radius) {
          const sign = Math.sign(b.x);
          b.x = sign * (330 - this.radius);
          b.vx = -sign * Math.abs(b.vx) * 0.48;
        }
      } else {
        if (m.kind === "sieve_press" && Math.abs(b.x) > 181 - this.radius) {
          const sign = Math.sign(b.x);
          b.x = sign * (181 - this.radius);
          m.bounce(b, -sign, 0);
        }
        if (this.restricted) constrain(m, b, this.radius);
        if (m.kind === "sector_trap") insideFan(m, b.x, b.y, b);
        m.contain(b, m.wall);
      }
    }
  }
  // Sample the free area, excluding the actual obstacle capsules. A few
  // overlaid balls at the spawn point must never be enough to trigger a burst.
  packed() {
    const { m, radius: r } = this;
    let available = 0,
      covered = 0,
      space = 0;
    const quadrants = [0, 0, 0, 0],
      sectors = [0, 0, 0, 0];
    const capsule = isCapsule(m.kind);
    const w = m.bin?.width ?? 295,
      h = m.bin?.height ?? (capsule ? 335 : 295);
    for (let x = m.bin ? -w + 10 : -295; x <= w; x += 20) {
      next: for (let y = m.bin ? -h + 10 : -h; y <= h; y += 20) {
        let gap = m.bin
          ? min(w - Math.abs(x), h - Math.abs(y))
          : m.wall - hypot(x, y);
        for (const face of this.faces)
          gap = min(
            gap,
            m.wall * Math.cos(Math.PI / this.faces.length) -
              x * face.x -
              y * face.y,
          );
        if (capsule) gap = capsuleGap(x, y);
        if (rippled(m.kind, m.c.crank_style))
          gap = contour(Math.atan2(y, x)) - hypot(x, y);
        if (m.rounded)
          gap = min(
            gap,
            128 -
              hypot(
                max(0, Math.abs(x) - w + 128),
                max(0, Math.abs(y) - h + 128),
              ),
          );
        if (gap < 0 || (m.kind === "sector_trap" && insideFan(m, x, y)))
          continue;
        if (m.kind === "sieve_press") {
          if (Math.abs(x) > 181) continue;
          gap = min(gap, 181 - Math.abs(x));
        }
        if (this.restricted) {
          gap = min(gap, clearance(m, x, y));
          if (gap <= 0) continue;
        }
        for (const o of m.bars) {
          gap = min(gap, barDistance(o, x, y));
          if (gap <= 0) continue next;
        }
        available++;
        sectors[+(x > 0) + 2 * +(y > 0)]++;
        for (let j = 0; j < m.active; j++) {
          if (m.gates?.track.has(j)) continue;
          const b = m.balls[j],
            dx = x - b.x,
            dy = y - b.y,
            d = dx * dx + dy * dy,
            size = m.kind === "grade_drum" || this.growth ? (b.size ?? r) : r;
          if (d < size * size) {
            covered++;
            quadrants[+(x > 0) + 2 * +(y > 0)]++;
            continue next;
          }
          if (d < (size + r) ** 2) gap = 0;
        }
        if (gap >= r) space++;
      }
    }
    this.coverage = covered / max(1, available);
    if (carousels.has(m.kind))
      return space === 0 && quadrants.every((v, i) => v >= 0.8 * sectors[i]);
    return (
      this.coverage >= 0.6 &&
      space <= available * 0.01 &&
      quadrants.every(
        (q, i) =>
          q >=
          (this.restricted || m.kind === "sector_trap" || m.kind === "oval_cam"
            ? 0.35 * sectors[i]
            : 0.14 * covered),
      )
    );
  }
  finishTick() {
    const { m } = this;
    this.separate();
    if (this.burstAt !== null) return;
    if (
      m.active === m.c.count &&
      !this.released &&
      [
        "spiral_mill",
        "eccentric",
        "split_vanes",
        "eight_swarm",
        "field_rotor",
        "tripod",
        "tier_rotor",
      ].includes(m.kind)
    ) {
      this.released = true;
      for (const b of m.balls) {
        b.vx -= b.y * m.c.speed;
        b.vy += b.x * m.c.speed;
      }
      return;
    }
    if (m.active === m.c.count && m.w.tick % 6 === 0) {
      this.packedTicks = this.packed() ? this.packedTicks + 6 : 0;
      if (this.packedTicks >= 36) this.rupture();
    } else if (m.progress === 1) this.packed();
    this.updateLabel();
  }
  rupture() {
    const { m } = this;
    this.burstAt = m.t;
    for (const b of m.balls) {
      if (m.kind === "pulse_die") continue;
      if (
        m.kind === "oval_cam" &&
        hypot(b.x - m.c.stroke * 0.54, b.y + m.c.stroke * 0.468) < 179
      )
        b.lane = 3;
      let a = Math.atan2(b.y, b.x) + (m.w.rng() - 0.5) * 0.45;
      if (
        m.kind === "wave_press" ||
        m.kind === "sieve_press" ||
        m.kind === "stack_press" ||
        m.kind === "through_press" ||
        m.kind === "vent_press" ||
        m.kind === "bellows"
      ) {
        const axis =
          m.kind === "wave_press" ? ((m.c.gap - 90) * PI) / 120 : -PI / 2;
        a =
          axis +
          (m.kind !== "sieve_press" && b.x * cos(axis) + b.y * sin(axis) < 0
            ? PI
            : 0) +
          0.6 * (m.w.rng() - 0.5);
      }
      const velocity = 230 + 600 * m.w.rng();
      b.vx = velocity * cos(a);
      b.vy = velocity * sin(a);
    }
    m.w.emit("burst", { ...m.balls[0], x: 0, y: 0 });
  }
  get phase() {
    return this.burstAt === null
      ? 0
      : (this.m.t - this.burstAt) / max(dt, this.m.c.duration - this.burstAt);
  }
  disperse() {
    const { m, phase } = this;
    const delta = dt / max(dt, m.c.duration - this.burstAt!);
    if (this.heatCycle)
      for (const b of m.balls) b.tint = max(0, (b.tint ?? 0) - delta * 3.2);
    if (m.bin && (m.kind === "staged_jaws" || m.kind === "chute_stamp")) {
      for (const b of m.balls) {
        if (b.hidden) continue;
        b.vy += delta * 2200;
        b.y += delta * b.vy;
        b.x += delta * b.vx;
        const x = m.bin.width - this.radius;
        if (Math.abs(b.x) > x) {
          b.x = Math.sign(b.x) * x;
          b.vx *= -0.6;
        }
        if (b.y < -m.bin.height) {
          b.y = -m.bin.height;
          b.vy = Math.abs(b.vy) * 0.3;
        }
        if (b.y > 505) {
          b.y = 505;
          b.hidden = true;
          b.trail = [];
        }
      }
      return;
    }
    if (m.kind === "oval_cam") {
      const x = m.c.stroke * 0.54,
        y = -m.c.stroke * 0.468;
      for (const b of m.balls) {
        b.size = this.radius * max(0.35, 1 - 2 * phase);
        b.x += delta * b.vx * 1.6;
        b.y += delta * b.vy * 1.6;
        if (b.lane === 3) {
          const dx = b.x - x,
            dy = b.y - y,
            u = dx * cos(m.a) + dy * sin(m.a),
            v = dy * cos(m.a) - dx * sin(m.a);
          const q = hypot(
            u / (140 - b.size),
            v / max(8, 133 * m.c.spread + 7 - b.size),
          );
          if (q > 1) {
            b.x = x + dx / q;
            b.y = y + dy / q;
            const l = hypot(dx, dy) || 1;
            m.bounce(b, -dx / l, -dy / l);
          }
        } else m.box(b, 321, 418);
      }
      return;
    }
    if (m.kind === "orbit_well" || (m.gates && !m.gates.collector)) {
      for (const b of m.balls) {
        b.size = this.radius * max(0.36, 1 - 2 * phase);
        b.x += delta * b.vx * 1.5;
        b.y += delta * b.vy * 1.5;
        m.box(b, 317, 435);
      }
      return;
    }
    if (
      [
        "bowl_press",
        "twin_gears",
        "scoop",
        ...(m.c.after_burst === "Settle" ? ["spiral_mill"] : []),
        "eccentric",
        "pendulum_bank",
        "crank_slice",
        "toggle_press",
        "funnel_press",
        "comb_press",
        "pulse_ring",
        "coil_press",
        "rocker_jaw",
        "split_bed",
        "annulus",
        "diagonal_vice",
        "spine_press",
        "laser_drum",
        "anvil_rocker",
        "chroma_shift",
        "flip_capsule",
        "air_curtain",
        "rotor_duel",
        "bumper_capsule",
        "spring_jaws",
        "snail_sluice",
        "blade_bloom",
        "wobble_piston",
        "pole_motor",
        "portal_iris",
        "flipper_drum",
        "grade_drum",
        "chute_drum",
        "tiered_drum",
        "rocker_drum",
        "trapdoor_drum",
        "apex_spring",
        "spiral_drum",
      ].includes(m.kind)
    ) {
      this.radius = max(m.c.radius, this.radius * (1 - 2 * delta));
      for (const b of m.balls) {
        // The drum ruptures on a different plane. Riders already on the
        // helix can still cross switches and score at its lower end.
        if (m.gates?.chute && m.gates.ride(b)) continue;
        b.size = this.radius;
        b.x += b.vx * delta * 2;
        b.y += b.vy * delta * 2;
        b.vy += delta * 2700;
        if (m.kind === "bowl_press")
          for (const bar of m.bars) if (bar.index === 0) m.strike(b, bar);
      }
      this.separate(true);
      if (m.gates?.chute)
        m.label =
          "BURST!  •  " +
          m.gates.completed +
          " HOME  •  " +
          m.gates.jackpot +
          " PTS";
      if (m.kind === "flipper_drum")
        m.label = "BURST!  •  " + m.gates!.pinballPoints + " PTS";
      return;
    }
    for (const b of m.balls) {
      if (b.hidden) continue;
      b.x += b.vx * delta;
      b.y += b.vy * delta;
      b.vy += delta * 210;
      const d = hypot(b.x, b.y);
      b.size =
        (this.growth
          ? this.growthUnit * this.scale(b.tint ?? 0)
          : this.radius) *
        max(0, 1 - 0.65 * phase) *
        min(1, max(0, (550 - d) / 100));
      if (d >= 550) {
        b.hidden = true;
        b.x *= 550 / d;
        b.y *= 550 / d;
        b.trail = [];
      }
    }
  }
  paint(g: Pen, p: string[]) {
    const { m } = this;
    if (this.bonded && this.burstAt === null) {
      for (let k = 0; k < this.links.length; k += 2) {
        const a = m.balls[this.links[k]],
          b = m.balls[this.links[k + 1]];
        line(
          g,
          a.x,
          a.y,
          b.x,
          b.y,
          "#a8d937a0",
          Math.max(2, this.radius * 0.36),
        );
      }
    }
    if (m.bin) {
      if (this.burstAt !== null && this.phase < 0.09) {
        g.fillStyle = "#ffdd8840";
        g.fillRect(
          -m.bin.width,
          -m.bin.height,
          2 * m.bin.width,
          2 * m.bin.height,
        );
      }
      return;
    }
    if (this.burstAt === null && m.gates) return;
    if (this.burstAt === null) {
      if (this.vented) {
        const n = m.c.ring_gaps;
        ring(g, 0, 0, 305, "#ffffff33", 2);
        for (let i = 0; i < n; i++) {
          const a = this.ventAngle + (T * i) / n,
            gap = this.released ? 0 : this.ventHalfWidth;
          ring(g, 0, 0, m.wall, "#ff788e", 6, a + gap, a + T / n - gap);
          for (const t of [a - gap, a + gap])
            disk(g, m.wall * cos(t), m.wall * sin(t), 5, "#ffcf58");
        }
        for (const e of this.exits) {
          const age = m.t - e.time;
          if (age > 0.65) continue;
          const d = e.r + 260 * age;
          g.save();
          g.globalAlpha *= 1 - age / 0.65;
          disk(
            g,
            d * cos(e.angle),
            d * sin(e.angle),
            this.radius,
            p[e.id % p.length],
          );
          ring(
            g,
            e.r * cos(e.angle),
            e.r * sin(e.angle),
            6 + age * 38,
            "#ffd079",
            2,
          );
          g.restore();
        }
        return;
      }
      const pulse = max(0, 1 - (m.t - this.lastHit) * 6);
      const charge = m.active / m.c.count;
      const col = charge > 0.85 ? "#ffb951" : p[0];
      if (isCapsule(m.kind)) {
        for (const sign of [-1, 1]) {
          line(g, 258 * sign, -82, 258 * sign, 82, col, 5);
          const start = sign === 1 ? 0 : PI;
          ring(g, 0, sign * 82, 258, col, 5, start, start + PI);
        }
        return;
      }
      if (rippled(m.kind, m.c.crank_style)) {
        g.beginPath();
        for (let i = 0; i <= 144; i++) {
          const t = (T * i) / 144,
            r = contour(t);
          g.lineTo(r * cos(t), r * sin(t));
        }
        g.strokeStyle = "#f6c269";
        g.lineWidth = 4;
        g.stroke();
        return;
      }
      if (this.faces.length) {
        const n = this.faces.length;
        for (let i = 0; i < n; i++) {
          const a = (T * (i - 0.5)) / n,
            b = (T * (i + 0.5)) / n;
          line(
            g,
            m.wall * cos(a),
            m.wall * sin(a),
            m.wall * cos(b),
            m.wall * sin(b),
            "hsl(" + (360 * i) / n + " 80% 60%)",
            4 + pulse,
          );
        }
        return;
      }
      if (m.rig && m.c.rotor_pins === "Closing cell") {
        ring(g, 0, 0, m.wall, col, 5);
        return;
      }
      ring(g, 0, 0, 305, "#9ac1ed88", 3);
      ring(g, 0, 0, 314, col, 3 + 2 * pulse, -PI / 2, T * charge - PI / 2);
      for (let j = 0; j < 48; j++) {
        const a = (T * j) / 48;
        line(
          g,
          320 * cos(a),
          320 * sin(a),
          326 * cos(a),
          326 * sin(a),
          j / 48 < charge ? col : "#415474",
          2,
        );
      }
      return;
    }
    const f = this.phase;
    g.save();
    g.globalAlpha = max(0, 1 - 4 * f);
    disk(g, 0, 0, 310 + 600 * f, "#ffde9455");
    ring(g, 0, 0, 305 + 650 * f, "white", 10 * (1 - f));
    g.globalAlpha = 1 - f * f;
    for (let j = 0; j < 48; j++) {
      const a = (T * j) / 48,
        d = 305 + (100 + 205 * sin(38 * j) ** 2) * f;
      const spin = a + f * (j % 2 ? -1 : 1) * (2 + 4 * cos(17 * j));
      const x = d * cos(a),
        y = d * sin(a) + 105 * f * f;
      line(
        g,
        x - 17 * sin(spin),
        y + 17 * cos(spin),
        x + 17 * sin(spin),
        y - 17 * cos(spin),
        j % 3 === 0 ? "#ffe799" : p[j % p.length],
        4,
      );
    }
    g.restore();
  }
}

function barDistance(o: Machine["bars"][number], x: number, y: number) {
  const dx = o.u - o.x,
    dy = o.v - o.y,
    h = max(
      0,
      min(1, ((x - o.x) * dx + (y - o.y) * dy) / (dx * dx + dy * dy || 1)),
    );
  return hypot(x - o.x - h * dx, y - o.y - h * dy) - o.r;
}
