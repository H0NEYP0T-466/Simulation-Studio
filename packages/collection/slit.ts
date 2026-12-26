import type { World } from "../core";
import {
  System,
  type Pen,
  T,
  abs,
  cos,
  sin,
  disk,
  hue,
  hypot,
  line,
  max,
  min,
  ring,
  sqrt,
} from "./system";

const major = 300;
const minor = 182;
const focus = sqrt(major ** 2 - minor ** 2);

// Intersect a ray from the upper focus through (x, 0) with the ellipse.
// The surface normal is the gradient of its implicit equation.
export function reflectedRay(x: number) {
  const gate = hypot(x, focus);
  const dx = x / gate,
    dy = focus / gate;
  return { gate, ...wallReflection(dx, dy, -focus) };
}

function wallReflection(dx: number, dy: number, source: number) {
  return ellipseReflection(dx, dy, source, major, minor);
}

export function ellipseReflection(
  dx: number,
  dy: number,
  source: number,
  major: number,
  minor: number,
) {
  const a = (dx / minor) ** 2 + (dy / major) ** 2;
  const b = (source * dy) / major ** 2;
  const length = (sqrt(b * b + a * (1 - (source / major) ** 2)) - b) / a;
  const u = dx * length,
    v = source + dy * length;
  const nx = u / minor ** 2,
    ny = v / major ** 2;
  const d = (2 * (dx * nx + dy * ny)) / (nx * nx + ny * ny);
  return { dx, dy, length, u, v, rx: dx - d * nx, ry: dy - d * ny };
}

export class SlitFocus extends System {
  hideBodies = true;
  stage = -1;
  tilt = this.variant * 0.44;
  side = this.variant < 0 ? -1 : 1;
  start = 105 - 70 * this.c.spread + 15 * this.variant;
  span = 114 * this.c.spread;
  aperture = 0;
  rays: (ReturnType<typeof reflectedRay> & {
    color: string;
    hit: number;
    status: "flying" | "passed" | "blocked";
    distance: number;
    x: number;
    y: number;
  })[] = [];

  constructor(w: World) {
    super(w);
    this.step();
  }
  sweep = 1 + this.variant * 0.32;
  slot(q: number) {
    const f =
      this.stage < 2 ? 4 / 7 : min(1, max(0, (q - 0.27) / 0.27)) ** this.sweep;
    return this.side * (this.start + f * this.span);
  }
  loadStage(stage: number) {
    this.stage = stage;
    this.w.score = 0;
    const n = [1, 8, 15, this.c.count][stage];
    this.rays = Array.from({ length: n }, (_, i) => {
      const f = n === 1 ? 4 / 7 : i / (n - 1);
      // Invert the seeded speed curve to schedule each ray at its aperture crossing.
      const hit = stage < 2 ? 0.3 : 0.27 + 0.27 * f ** (1 / this.sweep);
      return {
        ...reflectedRay(this.side * (this.start + this.span * f)),
        color: hue(305 * (n === 1 ? 0 : f)),
        hit,
        status: "flying",
        distance: 0,
        x: 0,
        y: -focus,
      };
    });
  }
  step() {
    const t = min(1, this.progress);
    const stage = t < 0.17 ? 0 : t < 0.34 ? 1 : t < 0.59 ? 2 : 3;
    if (stage !== this.stage) this.loadStage(stage);
    const q =
      (t - [0, 0.17, 0.34, 0.59][stage]) / [0.17, 0.17, 0.25, 0.41][stage];
    this.aperture = this.slot(q);
    let arrived = 0;
    for (const [i, r] of this.rays.entries()) {
      const body = this.balls[i % this.balls.length];
      // Evaluate the opening at the exact crossing, even if the slit
      // passes several launch paths in one fixed step.
      if (r.status === "flying" && q >= r.hit) {
        r.status =
          abs(r.dx * r.gate - this.slot(r.hit)) <= this.c.slit_width / 2
            ? "passed"
            : "blocked";
        body.x = r.dx * r.gate;
        body.y = 0;
        if (r.status === "passed") this.cue(body, undefined, true);
        else this.w.emit("impact", body);
      }
      r.distance = min(
        r.status === "blocked" ? r.gate : major * 2,
        max(0, r.gate + (q - r.hit) * 1320),
      );
      if (r.distance <= r.length) {
        r.x = r.dx * r.distance;
        r.y = -focus + r.dy * r.distance;
      } else {
        r.x = r.u + r.rx * (r.distance - r.length);
        r.y = r.v + r.ry * (r.distance - r.length);
      }
      body.x = r.x;
      body.y = r.y;
      if (hypot(r.x, r.y - focus) < 0.01) arrived++;
    }
    this.label = "THROUGH  " + this.w.score + " / " + this.rays.length;
    if (stage === 3 && arrived === this.rays.length)
      this.w.finish("ALL " + arrived + " RAYS FOCUSED");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, minor, major, 0, 0, T);
    g.strokeStyle = "#59eaf8";
    g.lineWidth = 3;
    g.stroke();
    const dense = this.rays.length > 50;
    for (const r of this.rays) {
      if (r.distance <= 0) continue;
      g.globalAlpha = dense ? 0.52 : 0.9;
      const w = dense ? 1.25 : 2.5;
      if (r.distance > r.length) {
        line(g, 0, -focus, r.u, r.v, r.color, w);
        line(g, r.u, r.v, r.x, r.y, r.color, w);
      } else line(g, 0, -focus, r.x, r.y, r.color, w);
      g.globalAlpha = 1;
      if (r.distance < major * 2) disk(g, r.x, r.y, dense ? 2 : 4, r.color);
    }
    for (const sign of [-1, 1]) {
      const edge = this.aperture + (sign * this.c.slit_width) / 2;
      line(g, minor * sign, 0, edge, 0, "#91a5bf", 4);
      disk(g, edge, 0, 3, "#ffc15c");
      ring(g, 0, sign * focus, 9, "#ffcb55", 3);
    }
    if (this.w.result) disk(g, 0, focus, 7, "white");
    g.restore();
  }
}

// A broken path between the two foci has length 2a. Reflect once
// at the pivot, then trace the return via the wall on the same clock.
export function roundTrip(angle: number, mirror: number) {
  const out = wallReflection(cos(angle), sin(angle), -focus);
  const nx = -sin(mirror),
    ny = cos(mirror);
  const d = 2 * (out.rx * nx + out.ry * ny);
  const back = wallReflection(out.rx - d * nx, out.ry - d * ny, focus);
  return { out, back };
}

export class MirrorHome extends System {
  hideBodies = true;
  tilt = this.variant * 0.38;
  trips = this.balls.map((b) => {
    const i = b.id;
    // Hold the first return long enough to read before accelerating the fan.
    const f = i / max(1, this.c.count - 1);
    const end =
      i === 0 ? (this.c.count === 1 ? 0.87 : 0.31) : 0.35 + 0.55 * f ** 0.31;
    const duration = i === 0 ? end : 0.19 - 0.16 * f ** 0.27;
    const hit = end - duration / 2;
    const mirror =
      (hit - 0.155) * this.c.duration * this.c.spin + this.variant * 0.11;
    const launch =
      i === 0
        ? 0.99
        : Math.PI / 2 + (f - 0.5) * T * this.c.spread + this.variant * 0.31;
    return {
      ...roundTrip(launch, mirror),
      start: end - duration,
      duration,
      color: hue(320 * f),
      distance: 0,
      arrived: false,
    };
  });
  constructor(w: World) {
    super(w);
    this.step();
  }
  step() {
    for (const b of this.balls) {
      const r = this.trips[b.id];
      if (r.arrived || this.progress < r.start) continue;
      const t = min(1, (this.progress - r.start) / r.duration);
      r.distance = 4 * major * t;
      const returning = t >= 0.5;
      const ray = returning ? r.back : r.out;
      const d = r.distance - (returning ? 2 * major : 0);
      const extra = d - ray.length;
      b.x = extra < 0 ? d * ray.dx : ray.u + extra * ray.rx;
      b.y =
        extra < 0
          ? (returning ? focus : -focus) + d * ray.dy
          : ray.v + extra * ray.ry;
      if (t === 1 && hypot(b.x, b.y + focus) < 1e-5) {
        r.arrived = true;
        this.cue(b, undefined, true);
      }
    }
    this.label = "HOME  " + this.w.score + " / " + this.c.count;
    if (this.w.score === this.c.count)
      this.w.finish("ALL " + this.w.score + " HOME");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, minor, major, 0, 0, T);
    g.lineWidth = 3;
    g.strokeStyle = "#52dfea";
    g.stroke();
    for (const b of this.balls) {
      const r = this.trips[b.id];
      if (r.distance <= 0) continue;
      g.globalAlpha =
        b.id === 0 ? 0.92 : r.arrived ? min(0.6, 28 / this.c.count) : 0.82;
      for (const back of [false, true]) {
        const ray = back ? r.back : r.out;
        const d = r.distance - (back ? 2 * major : 0);
        if (d <= 0) break;
        const source = back ? focus : -focus;
        const color = b.id ? r.color : back ? "#41afff" : "#ff4657";
        const width = b.id ? 1.4 : 2.4;
        if (d >= ray.length) {
          line(g, 0, source, ray.u, ray.v, color, width);
          const complete = d >= 2 * major;
          line(
            g,
            ray.u,
            ray.v,
            complete ? 0 : b.x,
            complete ? -source : b.y,
            color,
            width,
          );
        } else line(g, 0, source, b.x, b.y, color, width);
      }
      if (!r.arrived) disk(g, b.x, b.y, b.id ? 2.6 : 5, "white");
    }
    g.globalAlpha = 1;
    const angle =
      (this.t - 0.155 * this.c.duration) * this.c.spin + this.variant * 0.11;
    ring(g, 0, -focus, 9, "white", 3);
    disk(g, 0, -focus, this.w.result ? 7 : 4, "#ffbf58");
    ring(g, 0, focus, 13, "#ffcb50", 3);
    line(
      g,
      -13 * cos(angle),
      focus - 13 * sin(angle),
      13 * cos(angle),
      focus + 13 * sin(angle),
      "#fff2a3",
      4,
    );
    g.restore();
  }
}

// Store a fan at the lower focus, then serialize the colors onto the
// central axis. A ray in transit has left the store but hasn't scored yet.
export class RainbowStore extends System {
  hideBodies = true;
  tilt = this.variant * 0.42;
  stage = -1;
  stored = 0;
  home = 0;
  rays: (ReturnType<typeof wallReflection> & {
    color: string;
    release: number;
    x: number;
    y: number;
    distance: number;
    state: "reflecting" | "stored" | "returning" | "home";
  })[] = [];
  constructor(w: World) {
    super(w);
    this.step();
  }
  loadStage(stage: number) {
    this.stage = stage;
    this.home = 0;
    this.stored = 0;
    const n = [1, 8, 32, this.c.count][stage];
    const interval = 0.2 + 0.11 / (0.5 + this.c.speed);
    this.rays = Array.from({ length: n }, (_, i) => {
      const f = n === 1 ? 0 : i / (n - 1);
      const angle =
        n === 1
          ? 0.9 + this.variant * 0.28
          : Math.PI / 2 +
            (f - 0.5) * 3.36 * this.c.spread +
            this.variant * 0.16;
      return {
        ...wallReflection(cos(angle), sin(angle), -focus),
        release: 0.39 + interval * f ** (1 + 0.23 * this.variant),
        color: hue(f * 302),
        distance: 0,
        x: 0,
        y: -focus,
        state: "reflecting",
      };
    });
  }
  step() {
    const t = this.progress;
    const bounds = [0, 0.21, 0.43, 0.68, 1];
    const stage = t < bounds[1] ? 0 : t < bounds[2] ? 1 : t < bounds[3] ? 2 : 3;
    if (stage !== this.stage) this.loadStage(stage);
    const q = (t - bounds[stage]) / (bounds[stage + 1] - bounds[stage]);
    for (const [i, r] of this.rays.entries()) {
      const b = this.balls[i % this.balls.length];
      if (r.state === "reflecting") {
        r.distance = 2 * major * min(1, q / 0.32);
        const extra = r.distance - r.length;
        r.x = extra < 0 ? r.distance * r.dx : r.u + extra * r.rx;
        r.y = extra < 0 ? -focus + r.distance * r.dy : r.v + extra * r.ry;
        if (hypot(r.x, r.y - focus) < 1e-5) {
          this.stored++;
          r.state = "stored";
          b.x = 0;
          b.y = focus;
          this.w.emit("impact", b);
        }
      }
      if (r.state === "stored" && q >= r.release) {
        r.state = "returning";
        this.stored--;
      }
      if (r.state === "returning") {
        r.x = 0;
        r.y = focus * (1 - 2 * min(1, (q - r.release) / 0.15));
        if (r.y <= -focus) {
          r.state = "home";
          this.home++;
          b.x = 0;
          b.y = -focus;
          this.cue(b, undefined, true);
        }
      }
      b.x = r.x;
      b.y = r.y;
    }
    this.label =
      "STORED " +
      this.stored +
      "   •   HOME " +
      this.home +
      "/" +
      this.rays.length;
    if (stage === 3 && this.home === this.rays.length && this.stored === 0)
      this.w.finish("ALL " + this.home + " HOME");
  }
  paint(g: Pen) {
    g.save();
    g.rotate(this.tilt);
    g.beginPath();
    g.ellipse(0, 0, minor, major, 0, 0, T);
    g.strokeStyle = "#60eeff";
    g.lineWidth = 3;
    g.stroke();
    for (const r of this.rays) {
      const dense = this.rays.length > 32;
      g.globalAlpha = dense ? 0.39 : 0.82;
      const width = dense ? 1.2 : 2.2;
      if (r.distance <= r.length) line(g, 0, -focus, r.x, r.y, r.color, width);
      else {
        line(g, 0, -focus, r.u, r.v, r.color, width);
        const flying = r.state === "reflecting";
        line(
          g,
          r.u,
          r.v,
          flying ? r.x : 0,
          flying ? r.y : focus,
          r.color,
          width,
        );
      }
      g.globalAlpha = 1;
      if (r.state === "reflecting") disk(g, r.x, r.y, 3, r.color);
    }
    const returned = this.rays.filter((r) => r.state === "returning");
    if (this.home || returned.length) {
      const top = this.home ? -focus : returned[0].y;
      for (let i = 0; i < 72; i++) {
        const y = focus - (2 * focus * i) / 72;
        if (y < top) break;
        line(
          g,
          0,
          y,
          0,
          max(top, y - (2 * focus) / 72),
          hue((i * 4 + this.t * 142) % 320),
          3,
        );
      }
    }
    for (const r of returned) disk(g, 0, r.y, 4, r.color);
    g.beginPath();
    g.moveTo(0, focus);
    g.lineTo(-20, focus + 22);
    g.lineTo(20, focus + 22);
    g.closePath();
    g.fillStyle = this.stored ? "#ffce54" : "#142443";
    g.fill();
    g.strokeStyle = "#fff4c7";
    g.lineWidth = 2;
    g.stroke();
    for (const sign of [-1, 1]) ring(g, 0, sign * focus, 10, "#ffe07a", 3);
    if (this.stored)
      ring(
        g,
        0,
        focus,
        18,
        "#ffca58",
        4,
        0,
        (T * this.stored) / this.rays.length,
      );
    g.restore();
  }
}

type LeafPath = ReturnType<typeof roundTrip> & {
  distance: number;
  color: string;
};
type Pulse = { paths: LeafPath[]; leg: number };
function position(path: LeafPath, leg: number, distance: number) {
  const r = leg ? path.back : path.out;
  const extra = distance - r.length;
  return {
    x: extra < 0 ? distance * r.dx : r.u + extra * r.rx,
    y:
      extra < 0 ? (leg ? focus : -focus) + distance * r.dy : r.v + extra * r.ry,
  };
}

// A pulse may leave a leaf only through its shared focus. Sweep all crossed
// endpoints even if one fixed step straddles a reflection or relay boundary.
export class LeafRelay extends System {
  hideBodies = true;
  leaves = this.c.mirror_layout === "Trefoil" ? 3 : 4;
  tilt = Math.PI + 0.18 + this.variant * 0.23;
  stage = -1;
  pulses: Pulse[] = [];
  constructor(w: World) {
    super(w);
    this.step();
  }
  load(stage: number) {
    this.stage = stage;
    this.w.score = 0;
    const count = [1, 9, 33, this.c.count][stage];
    this.pulses = Array.from({ length: count }, (_, i) => {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const angle =
        1.04 + (f - 0.5) * 1.52 * this.c.spread + 0.09 * this.variant;
      return {
        leg: 0,
        paths: Array.from({ length: this.leaves }, (_, j) => ({
          ...roundTrip(
            angle + 0.1 * sin(j + this.variant),
            this.c.spin * (f - 0.5) * 0.32,
          ),
          distance: 0,
          color:
            count === 1
              ? "#ff6258"
              : hue(((j * 300) / this.leaves + f * 91) % 360),
        })),
      };
    });
  }
  step() {
    const p = this.progress;
    const bounds = [0, 0.32, 0.52, 0.72, 1];
    const stage = p < 0.32 ? 0 : p < 0.52 ? 1 : p < 0.72 ? 2 : 3;
    if (stage !== this.stage) this.load(stage);
    const q = (p - bounds[stage]) / (bounds[stage + 1] - bounds[stage]);
    const legs = 2 * this.leaves;
    const progress = min(1, q / (0.8 + 0.03 * this.variant)) * legs;
    for (const [i, pulse] of this.pulses.entries()) {
      const body = this.balls[i % this.balls.length];
      while (pulse.leg < legs && progress > pulse.leg) {
        const j = Math.floor(pulse.leg / 2),
          back = pulse.leg % 2;
        const path = pulse.paths[j];
        const d = 2 * major * min(1, progress - pulse.leg);
        path.distance = back * 2 * major + d;
        const point = position(path, back, d);
        const a = this.tilt + (T * j) / this.leaves;
        body.x = (point.x * cos(a) - (point.y + focus) * sin(a)) * 0.54;
        body.y = (point.x * sin(a) + (point.y + focus) * cos(a)) * 0.54;
        if (
          d < 2 * major ||
          hypot(point.x, point.y - (back ? -focus : focus)) > 1e-5
        )
          break;
        pulse.leg++;
        this.cue(body, 4 * j + back, pulse.leg === legs);
      }
    }
    this.label = "LAPS " + this.w.score + " / " + this.pulses.length;
    if (this.stage === 3 && this.w.score === this.pulses.length)
      this.w.finish(this.w.score + " LAPS HOME");
  }
  paint(g: Pen) {
    g.save();
    g.scale(0.54, 0.54);
    for (let j = 0; j < this.leaves; j++) {
      g.save();
      g.rotate(this.tilt + (T * j) / this.leaves);
      g.translate(0, focus);
      g.beginPath();
      g.ellipse(0, 0, minor, major, 0, 0, T);
      g.strokeStyle = this.pulses.some((p) => p.paths[j].distance > 0)
        ? "#63e8ff"
        : "#295b70";
      g.lineWidth = 4;
      g.stroke();
      const dense = this.pulses.length > 24;
      for (const pulse of this.pulses) {
        const path = pulse.paths[j];
        if (!path.distance) continue;
        g.globalAlpha = dense ? 0.32 : 0.85;
        for (const leg of [0, 1]) {
          const d = min(2 * major, path.distance - leg * 2 * major);
          if (d <= 0) break;
          const r = leg ? path.back : path.out;
          const pt = position(path, leg, d);
          g.beginPath();
          g.moveTo(0, leg ? focus : -focus);
          if (d >= r.length) g.lineTo(r.u, r.v);
          g.lineTo(pt.x, pt.y);
          g.strokeStyle = path.color;
          g.lineWidth = dense ? 2.2 : 3.4;
          g.stroke();
          if (d < 2 * major) disk(g, pt.x, pt.y, dense ? 4 : 7, path.color);
        }
      }
      g.globalAlpha = 1;
      ring(g, 0, focus, 15, "#ffcd57", 5);
      g.restore();
    }
    ring(g, 0, 0, 20, "white", 4);
    if (this.w.score) disk(g, 0, 0, 10, "#ffec95");
    g.restore();
  }
}
