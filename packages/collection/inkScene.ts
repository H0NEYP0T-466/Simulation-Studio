import type { World } from "../core";
import { deal } from "../variation";
import {
  System,
  type Pen,
  T,
  sin,
  cos,
  min,
  floor,
  disk,
  ring,
  line,
  text,
} from "./system";

const skies: Record<string, string[]> = {
  "Midnight Pines": ["#081334", "#62bdb1", "#8dffed", "#173369"],
  "Desert Caravan": ["#d54439", "#ffce7f", "#ffe68a", "#b86458"],
  "Beyond Saturn": ["#22134c", "#ec8fae", "#ff98cb", "#5a437e"],
  "City After Rain": ["#241946", "#e89692", "#ffcf83", "#3a417a"],
  "Snow Summit": ["#225f9a", "#d6f3ff", "#ffffcd", "#5797c7"],
  "Lantern Flight": ["#3f184f", "#ff9658", "#ff8849", "#704176"],
  "Ocean Beacon": ["#0b345c", "#c3ae6d", "#ffd45d", "#315e8e"],
  "Bamboo Moon": ["#125156", "#85daab", "#ffc4a4", "#266476"],
  "Deep Orbit": ["#090b30", "#786ab8", "#888fff", "#272755"],
  "Island Dusk": ["#9e2b57", "#ffa259", "#ffcf72", "#8d465f"],
};
const scenes = Object.keys(skies);
export function subjectDeck(
  pool: string[],
  first: string,
  seed: number,
  rounds: number,
) {
  const cards = deal(pool, seed, rounds);
  if (pool.includes(first)) {
    const replacement = cards[0];
    return cards.map((k) =>
      k === replacement ? first : k === first ? replacement : k,
    );
  }
  return cards;
}

export function polygon(g: Pen, col: string, ...xy: number[]) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(xy[0], xy[1]);
  for (let j = 2; j < xy.length; j += 2) g.lineTo(xy[j], xy[j + 1]);
  g.closePath();
  g.fill();
}

type Dot = { x: number; y: number; r: number };
const shadow = "#0b142e";
export class InkScene extends System {
  hideBodies = true;
  rounds: Dot[][] = [];
  stars: Dot[] = [];
  last = -1;
  constructor(w: World) {
    super(w);
    const { count, seed, rounds, scene_subject } = this.c;
    this.cards = subjectDeck(scenes, scene_subject, seed, rounds);
    for (let j = 0; j < rounds; j++) {
      this.rounds.push(
        Array.from({ length: count }, (_, i) => ({
          x: (w.rng() - 0.5) * 468,
          y: (w.rng() - 0.5) * 468,
          r: (i % 3 === 0 ? 1.2 : 0.85) + w.rng() * 0.34,
        })),
      );
    }
    if (this.swing) {
      this.rounds.forEach((drops, round) =>
        drops.forEach((drop, j) => Object.assign(drop, this.arm(round, j + 1))),
      );
    }
    this.stars = Array.from({ length: 176 }, () => ({
      x: w.rng() * 520 - 260,
      y: w.rng() * 300 - 260,
      r: w.rng() * 1.7 + 0.4,
    }));
  }
  get swing() {
    return this.c.ink_style === "Pendulum";
  }
  // A driven two-link arm. Targets are the sampled endpoint positions of
  // upcoming strikes, so each splash and cue has the same contact time.
  arm(round: number, t: number) {
    const offset = ((this.c.seed % 360) * T) / 360 + round;
    const a = offset + t * 0.67 + sin(t * 0.4),
      b = offset * 3 - t * 1.02;
    const u = 112 * cos(a),
      v = 112 * sin(a);
    return { u, v, x: u + 118 * cos(b), y: v + 118 * sin(b) };
  }
  get round() {
    return floor(this.cycle);
  }
  get fraction() {
    return this.cycle - this.round;
  }
  get subject() {
    return this.cards[this.round];
  }
  get amount() {
    return min(1, this.fraction / 0.81);
  }
  step() {
    const j = min(this.c.count - 1, floor(this.amount * this.c.count));
    const b = this.balls[j],
      drop = this.rounds[this.round][j];
    b.x = drop.x;
    b.y = drop.y;
    b.vx = b.vy = 0;
    const index = this.round * this.c.count + j;
    if (this.swing) {
      const phase = this.amount * this.c.count;
      const point = this.arm(this.round, phase);
      b.x = point.x;
      b.y = point.y;
      const strike = floor(phase);
      if (strike > 0 && this.last !== this.round * this.c.count + strike - 1) {
        const hit = this.rounds[this.round][strike - 1];
        b.x = hit.x;
        b.y = hit.y;
        this.cue(b, strike % 12);
        this.last = this.round * this.c.count + strike - 1;
      }
    } else if (index !== this.last) {
      this.cue(b, j % 12);
      this.last = index;
    }
    this.label =
      this.amount < 1
        ? this.swing
          ? floor(this.amount * this.c.count) + " SPLASHES"
          : "WHAT IS HIDING HERE?"
        : this.subject.toUpperCase();
    if (this.amount === 1 && this.round === this.c.rounds - 1)
      this.w.finish(this.label, true, b);
  }
  picture(g: Pen) {
    const s = this.subject,
      [top, bottom, sun, hills] = skies[s],
      grad = g.createLinearGradient(0, -260, 0, 110);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(-260, -260, 520, 520);
    for (const p of this.stars) disk(g, p.x, p.y, p.r, "#ffffff9a");
    const x =
      (["Lantern Flight", "City After Rain", "Deep Orbit"].includes(s)
        ? -95
        : s === "Ocean Beacon" || s === "Desert Caravan"
          ? 86
          : 10) +
      this.stars[this.round].x * 0.14;
    disk(g, x, -72, 85, sun);
    if (s === "Beyond Saturn" || s === "Deep Orbit") {
      line(g, -280, 49, 215, -151, "#d7a8ff", 14);
      line(g, -280, 48, 215, -152, "#fff5fa", 3);
      disk(g, 196, -157, 18, s === "Deep Orbit" ? "#a8ffe7" : "#ff9a75");
    }
    if (["Ocean Beacon", "Island Dusk", "City After Rain"].includes(s)) {
      const sea = g.createLinearGradient(0, 43, 0, 260);
      sea.addColorStop(0, hills);
      sea.addColorStop(1, shadow);
      g.fillStyle = sea;
      g.fillRect(-260, 43, 520, 220);
      for (const [i, p] of this.stars.entries()) {
        const y = 43 + (215 * i) / this.stars.length,
          u = x + p.x * 0.19 + 7 * sin(this.t * 2 + i);
        line(g, u, y, u + p.r * 15, y, sun + "a6", 2);
      }
    } else {
      for (let layer = 0; layer < 3; layer++) {
        const color = [hills, "#20274e", shadow][layer];
        for (let j = 0; j < 7; j++) {
          const p = this.stars[7 * layer + j],
            u = j * 106 - 318 + p.x * 0.07,
            y = 6 + layer * 60 + p.y * 0.2;
          polygon(
            g,
            color,
            u - 180,
            y + 210,
            u,
            y,
            u + 180,
            y + 210,
            u + 180,
            270,
            u - 180,
            270,
          );
          if (s === "Snow Summit" && !layer)
            polygon(
              g,
              "#fff",
              u - 45,
              y + 52,
              u,
              y,
              u + 45,
              y + 52,
              u + 15,
              y + 43,
              u,
              y + 54,
              u - 19,
              y + 47,
            );
        }
      }
    }
    if (s === "Midnight Pines" || s === "Snow Summit") {
      for (let i = 0; i < 34; i++) {
        const x = i * 17 - 280,
          h = this.stars[i].r * 52;
        for (let j = 0; j < 3; j++)
          polygon(
            g,
            shadow,
            x,
            154 - h + j * 28,
            x - 22 - j * 4,
            245 - h + j * 37,
            x + 22 + j * 4,
            245 - h + j * 37,
          );
      }
    } else if (s === "Desert Caravan") {
      for (const [u, y] of [
        [-178, -38],
        [155, 66],
      ]) {
        g.lineCap = "round";
        line(g, u, y, u, 254, shadow, 29);
        for (const d of [-1, 1]) {
          line(g, u, y + 79, u + 38 * d, y + 79, shadow, 20);
          line(g, u + 38 * d, y + 79, u + 38 * d, y + 28 + d * 15, shadow, 20);
        }
      }
    } else if (s === "Island Dusk") {
      disk(g, -185, 340, 169, shadow);
      line(g, -130, 204, -90, -20, shadow, 20);
      for (let j = 0; j < 9; j++) {
        const a = (j * T) / 9;
        g.save();
        g.translate(-90, -20);
        g.rotate(a);
        g.beginPath();
        g.ellipse(63, 0, 78, 23, 0, 0, T);
        g.fillStyle = shadow;
        g.fill();
        g.restore();
      }
    } else if (s === "Ocean Beacon") {
      polygon(g, shadow, -260, 180, -165, 96, -97, 90, 68, 260, -260, 260);
      polygon(g, "#fff7e8", -187, 110, -150, -120, -103, -120, -71, 110);
      for (const y of [-81, -5]) {
        const d = 31 + (y + 81) * 0.17;
        polygon(
          g,
          "#ee5855",
          -127 - d,
          y,
          -127 + d,
          y,
          -122 + d,
          y + 33,
          -132 - d,
          y + 33,
        );
      }
      g.fillStyle = shadow;
      g.fillRect(-168, -164, 82, 50);
      polygon(g, shadow, -183, -160, -126, -212, -72, -160);
      disk(g, -127, -142, 19, sun);
    } else if (s === "City After Rain") {
      for (let j = 0; j < 18; j++) {
        const u = -260 + j * 30,
          y = -floor(this.stars[j].r * 65);
        g.fillStyle = shadow;
        g.fillRect(u, y, 32, 46 - y);
        g.fillStyle = sun;
        for (let v = y + 8; v < 36; v += 12)
          for (let h = 5; h <= 24; h += 10)
            if (sin(v * h + j) > 0) g.fillRect(u + h, v, 4, 6);
      }
    } else if (s === "Bamboo Moon") {
      for (const d of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const x = d * (150 + j * 45);
          line(g, x, 260, x + d * 24, -260, shadow, 14);
          for (let y = -250; y < 225; y += 74)
            polygon(
              g,
              shadow,
              x,
              y,
              x - d * 69,
              y + 54 * cos(y + j),
              x,
              y + 19,
            );
        }
    } else if (s === "Lantern Flight") {
      for (let j = 0; j < 19; j++) {
        const p = this.stars[j],
          y = p.y + 110 - this.t * 7;
        disk(g, p.x, y, 13 * p.r, "#ff823068");
        disk(g, p.x, y, 8 * p.r, "#ffbd5c");
        disk(g, p.x, y, 4 * p.r, "#fff");
      }
    } else if (s === "Deep Orbit") {
      disk(g, 109, 44, 50, shadow);
      g.fillStyle = shadow;
      g.beginPath();
      g.ellipse(109, 54, 104, 29, 0, 0, T);
      g.fill();
      line(g, 18, 46, 200, 46, "#73ffe8", 6);
      for (let i = 0; i < 6; i++) disk(g, 43 + 26 * i, 62, 4, "#fff");
    }
  }
  paint(g: Pen) {
    g.save();
    g.beginPath();
    g.rect(-260, -260, 520, 520);
    g.clip();
    g.fillStyle = "#f7ebd9";
    g.fillRect(-260, -260, 520, 520);
    const drops = this.rounds[this.round],
      phase = this.amount * drops.length,
      style = this.c.ink_style;
    g.beginPath();
    for (let j = 0; j < (this.swing ? floor(phase) : phase); j++) {
      const { x, y, r } = drops[j],
        size =
          r *
          this.c.radius *
          9 *
          min(1, this.swing ? 0.55 + (phase - j - 1) : (phase - j) / 3);
      g.moveTo(x + size, y);
      g.arc(x, y, size, 0, T);
      if (style === "Brush" && j > 0) {
        const prev = drops[j - 1],
          angle = Math.atan2(y - prev.y, x - prev.x),
          dx = sin(angle) * size,
          dy = -cos(angle) * size;
        g.moveTo(x + dx, y + dy);
        g.lineTo(x - dx, y - dy);
        g.lineTo(prev.x - dx, prev.y - dy);
        g.lineTo(prev.x + dx, prev.y + dy);
        g.closePath();
      }
      if (style === "Splashes" || this.swing)
        for (let k = 0; k < 13; k++) {
          const a = k * 2.4 + j,
            d = size * (1.12 + 0.26 * sin(a * 7)),
            r = size * (0.07 + 0.052 * cos(k + j));
          const u = x + d * cos(a),
            v = y + d * sin(a);
          g.moveTo(u + r, v);
          g.arc(u, v, r, 0, T);
        }
    }
    // Final wash clears isolated paper even with very sparse brush settings.
    if (this.amount > 0.84) {
      const size = (370 * (this.amount - 0.84)) / 0.16;
      g.moveTo(size, 0);
      g.arc(0, 0, size, 0, T);
    }
    g.clip();
    this.picture(g);
    g.restore();
    if (this.swing && this.amount < 1) {
      const { u, v, x, y } = this.arm(this.round, phase);
      for (const pin of drops.slice(floor(phase), floor(phase) + 6)) {
        disk(g, pin.x, pin.y, 11, "#30272366");
        disk(g, pin.x - 2, pin.y - 3, 9, "white");
      }
      for (const [width, color] of [
        [9, "#513626"],
        [4, "#e1af5b"],
      ] as const) {
        line(g, 0, 0, u, v, color, width);
        line(g, u, v, x, y, color, width);
      }
      disk(g, 0, 0, 16, "#5a422d");
      disk(g, 0, 0, 9, "#f9df86");
      disk(g, u, v, 8, "#624929");
      disk(g, x, y, 14, "#a04f14");
      disk(g, x - 2, y - 3, 10, "#ffd966");
    } else if (this.amount < 1) {
      const p = drops[floor(phase)];
      ring(g, p.x, p.y, 15 + 24 * (phase % 1), "#fff", 2);
    }
    if (!this.c.hud) {
      text(g, 0, -301, "GUESS THE SCENE", "white", 27);
      text(g, 0, 302, this.label, "#ffda83", 22);
    }
    line(g, -260, 269, -260 + 520 * this.amount, 269, "#7aefde", 4);
  }
}
