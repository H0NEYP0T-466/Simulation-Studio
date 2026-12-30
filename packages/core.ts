import { questions, threadTeams } from "./variation";
import { createSystem } from "./collection";
import type { Simulation } from "./collection/system";
import { mechanics, obstacles, type Mechanic } from "./mechanics";
import contract from "./contract.json";
import Ajv from "ajv";
import { z } from "zod";
export const catalog = contract.templates;
export type Scene = (typeof catalog)[number]["defaults"];
const valid = new Ajv({ strict: false, useDefaults: true }).compile(
  contract.schema,
);
export const parse = (input: unknown) => {
  const copy = structuredClone(input);
  z.object({ schema_version: z.literal("1.0"), template: z.string() }).parse(
    copy,
  );
  if (
    copy &&
    typeof copy === "object" &&
    "template" in copy &&
    (copy.template === "midnight_spark" || copy.template === "neon_sign")
  ) {
    Object.assign(copy, {
      light_scene: copy.template === "neon_sign" ? "Neon" : "Midnight",
      template: "tower_lights",
    });
  }
  if (!valid(copy)) throw Error(JSON.stringify(valid.errors));
  const c = copy as Scene;
  if (
    c.goal !== "Continuous" &&
    c.goal !== catalog.find((t) => t.id === c.template)?.defaults.goal
  )
    throw Error("This template does not support this goal");
  questions(c);
  threadTeams(c);
  if (c.width * c.height > 3686400) throw Error("Limit is 3.69 MP");
  return c;
};
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t >>> 0) / 4294967296;
  };
}
export const tau = Math.PI * 2,
  Hz = 240;
export type Point = { x: number; y: number };
export type Body = Point & {
  vx: number;
  vy: number;
  id: number;
  trail: Point[];
  lane: number;
  hidden?: boolean;
  mark?: string;
  level?: number;
};
export type Cue = Point & {
  kind: "start" | "impact" | "escape" | "split" | "burst" | "finish";
  time: number;
  hz: number;
  gain?: number;
  sweep?: [number, number];
  id: number;
};
export function reflect(b: Body, nx: number, ny: number, e: number) {
  const dot = b.vx * nx + b.vy * ny;
  if (dot > 0) {
    b.vx -= (1 + e) * dot * nx;
    b.vy -= (1 + e) * dot * ny;
  }
  return dot;
}
export type Transition = {
  kind: "spawn" | "end" | Cue["kind"];
  tick: number;
  id: number;
};
export type Listener = (e: Transition, world: World) => void;
export class World {
  listeners = new Set<Listener>();
  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  dispatch(kind: Transition["kind"], id: number) {
    for (const fn of this.listeners) fn({ kind, tick: this.tick, id }, this);
  }
  snapshot() {
    return structuredClone({
      tick: this.tick,
      score: this.score,
      winner: this.winner,
      result: this.result,
      bodies: this.bodies,
      grid: this.grid,
    });
  }
  serialize() {
    return JSON.stringify({ scene: this.c, tick: this.tick });
  }
  static restore(json: string) {
    const record = z
      .object({
        scene: z.unknown(),
        tick: z
          .number()
          .int()
          .min(0)
          .max(Hz * 120),
      })
      .parse(JSON.parse(json));
    const world = new World(parse(record.scene));
    world.advance(record.tick / Hz);
    return world;
  }
  dispose() {
    this.listeners.clear();
    this.bodies = [];
    this.grid = [];
    this.events = [];
  }

  system?: Simulation;
  mode?: Mechanic;
  pegs: (Point & { vx?: number })[] = [];
  grid: number[] = [];
  winner?: number;
  result?: { at: number; label: string; success: boolean };
  get finite() {
    return this.c.goal === "Finish";
  }
  get closing() {
    return (
      this.finite &&
      this.time >= this.c.duration - Math.min(1.25, this.c.duration * 0.13)
    );
  }
  finish(label: string, success = true, b = this.bodies[this.winner ?? 0]) {
    if (!this.finite || this.result) return;
    this.result = { at: this.time, label, success };
    if (success) this.emit("finish", b);
  }
  tick = 0;
  score = 0;
  events: Cue[] = [];
  bodies: Body[] = [];
  rng: () => number;
  get time() {
    return this.tick / Hz;
  }
  get angle() {
    return this.time * this.c.speed - 0.8;
  }
  get hole() {
    const extra = this.finite
      ? Math.max(0, this.time / this.c.duration - 0.58) ** 2 * 11
      : 0;
    return (this.c.gap * tau) / 720 + extra;
  }
  constructor(
    public c: Scene,
    listener?: Listener,
  ) {
    if (listener) this.subscribe(listener);
    this.rng = random(c.seed);
    this.mode = mechanics[c.template];
    if (c.template === "peg_race") this.pegs = obstacles(c.rows);
    if (c.template === "territory") {
      this.grid = Array.from(
        { length: c.tiles ** 2 },
        (_, i) => +(i % c.tiles >= c.tiles / 2),
      );
      this.score = this.grid.filter((x) => !x).length;
    }
    for (let id = 0; id < c.count; id++) this.bodies.push(this.spawn(id));
    this.system = createSystem(this);
    this.emit("start", this.bodies[0]);
  }
  spawn(id: number): Body {
    if (this.c.goal !== "Fill & burst") this.dispatch("spawn", id);
    if (this.mode)
      return {
        id,
        lane: 0,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        trail: [],
        ...this.mode.init(this, id),
      };
    const a = tau * this.rng(),
      r = 140 * Math.sqrt(this.rng()),
      v = 320 + 160 * this.rng();
    return {
      id,
      x: r * Math.cos(a),
      y: r * Math.sin(a),
      vx: v * Math.sin(a),
      vy: -v * Math.cos(a),
      trail: [],
      lane: 0,
    };
  }
  emit(kind: Cue["kind"], b: Body) {
    this.dispatch(kind, b.id);
    if (kind === "escape" || kind === "split") this.score++;
    if (
      kind !== "finish" &&
      kind !== "burst" &&
      this.time - (this.events.at(-1)?.time ?? -1) < 0.04
    )
      return;
    const note = [0, 3, 5, 7, 10, 12, 15, 17][b.id % 8] + this.c.pitch;
    this.events.push({
      ...(this.c.template === "rhythm" &&
      this.c.rhythm_task !== "Classic" &&
      (kind === "start" || kind === "finish")
        ? { gain: 0 }
        : {}),
      kind,
      id: b.id,
      time: this.time,
      x: b.x,
      y: b.y,
      hz:
        kind === "finish"
          ? 880
          : (kind === "escape" ? 440 : 220) * 2 ** (note / 12),
    });
    if (this.events.length > 15000) throw Error("Event budget exceeded");
  }
  ring(b: Body) {
    const c = this.c,
      d = Math.hypot(b.x, b.y),
      limit = 292 - c.radius;
    if (b.lane) {
      if (d > 340 || d < limit - 3) {
        if (this.finite) b.hidden = true;
        else Object.assign(b, this.spawn(b.id));
      }
      return;
    }
    if (this.result) {
      if (d >= limit) {
        b.x *= limit / d;
        b.y *= limit / d;
        reflect(b, b.x / limit, b.y / limit, c.bounce);
      }
      return;
    }
    if (d < limit) return;
    if (
      Math.cos(Math.atan2(b.y, b.x) - this.angle) >
      Math.cos(this.hole - c.radius / 292)
    ) {
      b.lane = 1;
      this.emit("escape", b);
      if (this.score === c.count)
        this.finish("ALL " + c.count + " ESCAPED", true, b);
      return;
    }
    const nx = b.x / d,
      ny = b.y / d;
    b.x = nx * limit;
    b.y = ny * limit;
    if (reflect(b, nx, ny, c.bounce) > 12) this.emit("impact", b);
  }
  step() {
    if (this.tick >= this.c.duration * Hz) return;
    this.tick++;
    for (const b of this.bodies) {
      if (
        this.tick % 6 === 0 &&
        this.c.trails &&
        !this.system?.hideBodies &&
        (this.c.goal === "Continuous" || !b.hidden)
      ) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 20) b.trail.shift();
      }
      if (
        this.system ||
        b.hidden ||
        (this.result && this.c.template === "territory")
      )
        continue;
      if (
        this.finite &&
        this.c.template === "peg_race" &&
        this.result &&
        !b.level
      )
        continue;
      if (this.mode) {
        this.mode.advance(this, b);
        continue;
      }
      b.vy += this.c.gravity / Hz;
      const scale = Math.max(1, Math.hypot(b.vx, b.vy) / 900);
      b.vx /= scale;
      b.vy /= scale;
      b.x += b.vx / Hz;
      b.y += b.vy / Hz;
      this.ring(b);
    }
    this.system?.step();
    if (this.closing && this.c.template === "escape_circle")
      this.finish(
        this.score + " FREE  •  " + (this.c.count - this.score) + " TRAPPED",
        this.score > 0,
      );
    if (this.closing && !this.result) {
      const { template: k, count } = this.c;
      if (k === "territory") {
        const other = this.grid.length - this.score;
        this.finish(
          (other === this.score
            ? "DRAW"
            : "TEAM " + (this.score > other ? 1 : 2) + " WINS") +
            "  " +
            this.score +
            " • " +
            other,
        );
      }
      if (k === "peg_race")
        this.finish(
          this.winner === undefined
            ? "NO FINISHERS"
            : "FIRST  #" + (this.winner + 1) + "   " + this.score + " FINISHED",
          this.winner !== undefined,
        );
      if (k === "pendulum" && this.bodies.every((b) => b.level))
        this.finish(count + " VOICES IN UNISON");
    }
    if (this.finite && !this.result && this.tick === this.c.duration * Hz) {
      this.finish(
        "TIME UP" + (this.system?.label ? "  •  " + this.system.label : ""),
        false,
      );
    }
    if (this.tick === this.c.duration * Hz) this.dispatch("end", -1);
  }
  advance(seconds: number) {
    const goal = Math.round(Hz * Math.min(seconds, this.c.duration));
    while (this.tick < goal) this.step();
  }
}
export function preflight(c: Scene) {
  const w = new World(c);
  let distance = 0;
  const last = w.bodies.map(({ x, y }) => ({ x, y }));
  for (let i = 0; i < c.duration * Hz; i++) {
    w.step();
    if (i % 12 === 0)
      for (const b of w.bodies) {
        if (!(Math.hypot(b.x, b.y) < 600 && Number.isFinite(b.vx + b.vy)))
          throw Error("Invalid trajectory");
        const point = last[b.id];
        distance += Math.hypot(b.x - point.x, b.y - point.y);
        point.x = b.x;
        point.y = b.y;
      }
  }
  const warnings: string[] = [];
  const chamber = w.system?.outcome?.();
  if (chamber && chamber.burstAt === null)
    warnings.push(
      c.count < 32
        ? "Chamber did not burst • raise marble capacity to 48 or more"
        : "Chamber did not burst • allow more time or try another seed",
    );
  else if (
    chamber &&
    chamber.burstAt !== null &&
    chamber.burstAt > c.duration - 0.4
  )
    warnings.push("Burst close to final frame • allow more time for debris");
  if (c.template === "peg_race" && w.winner === undefined)
    warnings.push("No finisher • increase duration or gravity");
  if (c.template === "escape_circle" && !w.score)
    warnings.push("No escapes • widen opening");
  if (!w.system?.hideBodies && c.template !== "loom" && distance < 10 * c.count)
    warnings.push("Low motion • increase energy");
  if (c.goal === "Finish" && !w.result?.success)
    warnings.push(
      (w.result?.label ?? "Goal not reached") +
        " • increase duration or adjust parameters",
    );
  if (w.result?.success && w.result.at > c.duration - 0.35)
    warnings.push("Late ending • allow longer to see the result");
  return {
    ...(w.result ? { result: w.result } : {}),
    ...(chamber ? { chamber } : {}),
    winner: w.winner,
    steps: w.tick,
    events: w.events.length,
    score: w.score,
    distance,
    warnings,
  };
}
