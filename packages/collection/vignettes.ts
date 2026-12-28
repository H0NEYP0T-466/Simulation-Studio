import {
  System,
  type Pen,
  T,
  PI,
  abs,
  min,
  max,
  cos,
  sin,
  floor,
  dt,
  text,
  hue,
  disk,
  line,
  ring,
} from "./system";
import type { World } from "../core";

const clip = (n: number) => min(1, max(0, n));
const ease = (n: number) => 0.5 - 0.5 * cos(PI * clip(n));
const words = ["WAVE", "FIRE", "MOON", "RAIN", "STAR", "GLOW", "MINT", "NOVA"];
const gold = "#ffce58";
function polygon(g: Pen, color: string, ...points: number[][]) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
function boat(
  g: Pen,
  x: number,
  y: number,
  angle: number,
  scale: number,
  color: string,
) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  polygon(g, "#f3754b", [-55, -14], [55, -14], [27, 14], [-26, 14]);
  line(g, 0, -98, 0, -15, "white", 4);
  polygon(g, color, [6, -92], [46, -22], [6, -22]);
  polygon(g, "#fff6d8", [-6, -77], [-42, -22], [-6, -22]);
  g.restore();
}

export class Vignette extends System {
  hideBodies = true;
  beat = 0;
  noise: number[];
  constructor(w: World) {
    super(w);
    this.noise = Array.from({ length: 128 }, () => w.rng());
    for (const b of this.balls) {
      b.lane = w.rng();
      if (this.kind === "popcorn") {
        b.x = 430 * (w.rng() - 0.5);
        b.y = 152 + 32 * w.rng();
        b.vx = b.vy = 0;
        b.ready = 0.05 + 0.72 * w.rng();
        if (this.c.kernel_finale === "Smile") {
          if (b.id === this.c.count - 1) {
            b.x = 0;
            b.y = 158;
            b.size = 30;
            b.ready = 0.82;
          } else {
            b.ready *= 0.9;
            b.x = Math.sign(b.x) * (38 + 0.82 * abs(b.x));
          }
        }
      }
      if (this.kind === "fireflies") {
        b.x = 340 * (w.rng() - 0.5);
        b.y = 390 * (w.rng() - 0.5);
        this.launch(b, 48);
      }
    }
  }
  get settle() {
    return this.finite ? ease((this.progress - 0.66) / 0.23) : 0;
  }
  get woven() {
    return this.finite ? min(1, this.progress / 0.89) : this.progress;
  }
  get boatX() {
    return this.finite
      ? -198 + 396 * ease(this.progress / 0.89)
      : 92 * sin(0.75 * this.a);
  }
  get word() {
    return this.cards[floor(this.cycle)] ?? words[this.secret % words.length];
  }
  resolve() {
    const c = this.c,
      k = this.kind,
      w = this.w;
    if (k === "web" && this.woven === 1)
      w.finish(c.arms * c.rings + " LINKS WOVEN");
    if (this.settle === 1) {
      if (k === "tide")
        w.finish(c.storm_crossing ? "CLEAR SKIES" : "FINISH BUOY REACHED");
      if (k === "zero") w.finish("ON TARGET");
      if (k === "beacon") w.finish("SAIL IN SIGHT");
      if (k === "fireflies") w.finish(c.count + " LIGHTS IN SYNC");
    }
    if (
      this.cycle < c.rounds - 1 ||
      this.f < (k === "doors" && c.door_eyes ? 0.55 : 0.95)
    )
      return;
    switch (k) {
      case "doors":
        w.finish(c.rounds + " DOORS OPEN");
        break;
      case "wrap":
        w.finish(c.rounds * c.tiles ** 2 + " BUBBLES POPPED");
        break;
      case "combination":
        w.finish("UNLOCKED  •  " + this.word);
        break;
      case "straws":
        w.finish("SHORTEST  #" + (1 + (this.secret % c.arms)));
        break;
      case "zipper":
        w.finish("SUNRISE");
        break;
      case "rain":
        w.finish("STORM CLEARED");
        break;
      case "false_spiral":
        w.finish(c.rings + " CIRCLES");
        break;
      case "moire":
        w.finish("GRIDS ALIGNED");
        break;
      case "sound_flower":
        w.finish(c.arms + " PETALS");
        break;
    }
  }
  get f() {
    return this.cycle % 1;
  }
  get secret() {
    return floor(this.noise[0] * 100) + floor(this.cycle);
  }
  bubble(index: number) {
    const m = this.c.tiles,
      x = index % m,
      y = floor(index / m);
    switch (this.c.variation === "Dynamic" ? this.c.seed % 6 : 0) {
      case 1:
        return x * m + y;
      case 2:
        return y * m + (y % 2 ? m - 1 - x : x);
      case 3:
        return m * m - 1 - index;
      case 4:
        return x * m + m - 1 - y;
      case 5:
        return ((y + x) % m) * m + x;
      default:
        return index;
    }
  }
  step() {
    const k = this.kind,
      c = this.c,
      cycle = this.cycle;
    if (this.finite && !this.w.result) this.resolve();
    if (k === "popcorn") {
      for (const b of this.balls) {
        if (this.progress < (b.ready ?? 0)) continue;
        if (c.kernel_finale === "Smile" && b.id === c.count - 1) {
          // The last kernel waits for the pan to pop, then lands on the pile.
          if (!b.level) {
            if (this.w.score < c.count - 1) continue;
            b.level = 1;
            b.vy = -Math.sqrt(2 * max(500, c.gravity) * 300);
            this.cue(b, 16, true);
          }
          this.move(b, max(500, c.gravity));
          b.size = 30 + 108 * ease((this.progress - 0.82) / 0.065);
          const top =
            150 - min(114, floor(max(0, c.count - 2) / 11) * 3.5 * c.radius);
          if (b.vy > 0 && b.y + b.size > top) {
            b.y = top - b.size;
            b.vy = b.vy > 35 ? -0.25 * b.vy : 0;
          }
          continue;
        }
        if (!b.level) {
          b.level = 1;
          b.vy = -Math.sqrt(2 * c.gravity * (140 + 244 * b.lane)) - 28;
          b.vx = 120 * (this.w.rng() - 0.5);
          if (c.kernel_finale === "Smile") {
            const landingX = 42 * ((b.id % 11) - 5) + 8 * (b.lane - 0.5);
            const flight = (-2 * b.vy) / max(1, c.gravity);
            b.vx = (landingX - b.x) / flight;
          }
          this.cue(b, 4 + (b.id % 13), true);
        }
        if (b.y < -285) b.vy = abs(b.vy);
        this.move(b, c.gravity);
        if (abs(b.x) > 229) {
          b.x = Math.sign(b.x) * 229;
          b.vx *= -1;
        }
        const floorY =
          c.kernel_finale === "Smile"
            ? 166 - min(114, floor(b.id / 11) * 3.5 * c.radius)
            : 172;
        if (b.y > floorY && (c.kernel_finale !== "Smile" || b.vy > 0)) {
          b.y = floorY;
          b.vy = -0.47 * abs(b.vy);
          b.vx *= c.kernel_finale === "Smile" ? 0.08 : 0.7;
        }
      }
      this.label = this.w.score + " / " + c.count + " POPPED";
      if (this.w.score === c.count) this.w.finish("ALL " + c.count + " POPPED");
      return;
    }
    if (k === "fireflies") {
      for (const b of this.balls) {
        const a = T * b.lane + this.t;
        b.vx += dt * 50 * cos(a);
        b.vy += dt * 53 * sin(1.4 * a);
        b.x += b.vx * dt * c.speed;
        b.y += b.vy * dt * c.speed;
        if (this.box(b, 176, 208)) this.cue(b, b.id % 12);
      }
    }
    const v =
      k === "wrap"
        ? (floor(cycle) + min(1, this.f / 0.94)) * c.tiles ** 2
        : k === "web"
          ? this.woven * c.arms * c.rings
          : k === "zipper"
            ? cycle * c.tiles
            : k === "combination"
              ? cycle * 5
              : cycle * 8;
    const beat = floor(v);
    if (beat !== this.beat) {
      this.beat = beat;
      const b = this.balls[0];
      if (k === "wrap") {
        const j = this.bubble((beat - 1) % c.tiles ** 2);
        b.x = 510 * (((j % c.tiles) + 0.5) / c.tiles - 0.5);
        b.y = 510 * ((floor(j / c.tiles) + 0.5) / c.tiles - 0.5);
      } else if (k !== "fireflies") {
        b.x = 0;
        b.y = 284;
      }
      this.cue(b, [0, 3, 7, 10, 12, 15, 19, 22][beat % 8]);
    }
  }
  paint(g: Pen, p: string[]) {
    const k = this.kind,
      c = this.c,
      f = this.f,
      n = c.arms,
      m = c.tiles,
      q = this.cycle;
    if (k === "popcorn") {
      polygon(g, "#4e506a", [-263, 190], [263, 190], [186, 248], [-186, 248]);
      line(g, -261, 190, 261, 190, "#bec6df", 9);
      line(g, 214, 221, 314, 194, "#fc9053", 13);
      for (const b of this.balls) {
        if (c.kernel_finale === "Smile" && b.id === c.count - 1) {
          const r = b.size ?? 30;
          if (b.level) {
            for (let i = 0; i < 5; i++) {
              const a = (i * T) / 5;
              disk(
                g,
                b.x + r * 0.48 * cos(a),
                b.y + r * 0.48 * sin(a),
                r * 0.52,
                "#fff4d5",
              );
            }
          }
          const face = b.level ? r * 0.37 : r;
          disk(g, b.x, b.y, face, gold);
          for (const side of [-1, 1]) {
            const x = b.x + side * face * 0.67,
              y = b.y - face * 0.17;
            disk(g, x, y, face * 0.45, "#fffdf2");
            disk(g, x, y, face * 0.32, "#17152a");
            disk(g, x - face * 0.08, y - face * 0.09, face * 0.1, "white");
          }
          ring(
            g,
            b.x,
            b.y + face * 0.08,
            face * 0.45,
            "#17152a",
            face * 0.14,
            0.18 * PI,
            0.82 * PI,
          );
          continue;
        }
        if (b.level) {
          for (let i = 0; i < 5; i++) {
            const a = (i * T) / 5 + b.x * 0.042;
            disk(
              g,
              b.x + c.radius * cos(a),
              b.y + c.radius * sin(a),
              c.radius,
              "#fff4d5",
            );
          }
        }
        disk(g, b.x, b.y, c.radius * 0.79, gold);
      }
    } else if (k === "fireflies") {
      g.strokeStyle = "#92d6ff9c";
      g.lineWidth = 6;
      g.beginPath();
      g.roundRect(-197, -234, 394, 468, 46);
      g.stroke();
      line(g, -152, -241, 152, -241, "#d88a5c", 32);
      line(g, -164, -208, -164, -122, "#ffffff44", 7);
      for (const b of this.balls) {
        const glow =
          (0.5 +
            0.5 *
              cos(
                this.a * 4 +
                  T * b.lane * (1 - (this.finite ? this.woven : this.progress)),
              )) **
          4;
        for (let j = 5; j >= 1; j--) {
          g.globalAlpha = glow * 0.13;
          disk(g, b.x, b.y, j * 5, gold);
        }
        g.globalAlpha = 1;
        disk(
          g,
          b.x,
          b.y,
          c.radius * (0.6 + glow),
          glow > 0.33 ? "#fff89b" : "#83b8ac",
        );
      }
    } else if (
      k === "zipper" ||
      k === "rain" ||
      k === "beacon" ||
      k === "tide"
    ) {
      this.coast(g, p);
    } else if (k === "false_spiral") {
      for (let j = 0; j < c.rings; j++) {
        const r = 31 + (256 * (j + 1)) / c.rings,
          shade = hue(166 + j * 16);
        ring(g, 0, 0, r, shade, 2);
        if (f > 0.82) continue;
        const segments = 24 + 4 * j + 2 * Math.round(5 * this.variant);
        for (let i = 0; i < segments; i++) {
          const u = (T * i) / segments + j * 0.1;
          const tilt = (j % 2 ? -1 : 1) * 8 * (1 - ease((f - 0.48) * 3));
          line(
            g,
            (r - tilt) * cos(u),
            (r - tilt) * sin(u),
            (r + tilt) * cos(u + T / segments),
            (r + tilt) * sin(u + T / segments),
            i % 2 ? shade : "white",
            3,
          );
        }
      }
      text(g, 0, 314, f > 0.82 ? "ONLY CIRCLES" : "A SPIRAL?");
    } else if (k === "moire") {
      g.save();
      g.beginPath();
      g.rect(-272, -248, 544, 496);
      g.clip();
      if (c.comb_wave) {
        // Dense overlapping curved combs. Their relative phase and slight
        // pitch difference create the low-frequency moving interference bands.
        g.fillStyle = "#132f3a";
        g.fillRect(-272, -248, 544, 496);
        const count = 2 * m,
          pitch = 544 / count;
        const turn = 0.085 * sin(T * f);
        for (const dir of [-1, 1]) {
          g.strokeStyle = dir < 0 ? "#fff0cbd9" : "#6ed9edc9";
          g.lineWidth = pitch * 0.46;
          for (let j = -count; j <= count; j++) {
            g.beginPath();
            for (let y = -248; y <= 248; y += 5) {
              const wave =
                (dir < 0 ? 8 : 12) *
                sin(y * 0.024 + dir * T * f + dir * this.variant);
              const x =
                j * pitch * (dir < 0 ? 1 : 1.035) + dir * y * turn + wave;
              if (y === -248) g.moveTo(x, y);
              else g.lineTo(x, y);
            }
            g.stroke();
          }
        }
        g.restore();
        return;
      }
      for (const dir of [-1, 1]) {
        g.save();
        g.rotate(
          dir * (0.27 + 0.18 * this.variant) * sin(T * f) + this.variant * 0.5,
        );
        for (let j = -m * 2; j <= m * 2; j++) {
          const x = (j * 202) / m;
          line(g, x, -405, x, 405, dir < 0 ? p[0] + "b0" : p[2] + "ab", 80 / m);
        }
        g.restore();
      }
      g.restore();
    } else if (k === "web") {
      if (c.web_inward) {
        const p = this.woven,
          spoke = clip(p / 0.26) * n;
        let x = 0,
          y = 0;
        for (let j = 0; j < n; j++) {
          const f = clip(spoke - j),
            a = (j * T) / n;
          if (f > 0) {
            x = 290 * cos(a) * f;
            y = 290 * sin(a) * f;
            line(g, 0, 0, x, y, "#64829a", 2);
          }
        }
        if (p > 0.26) {
          const total = n * c.rings,
            v = clip((p - 0.26) / 0.74) * total;
          x = 283;
          y = 0;
          for (let i = 0; i < v; i++) {
            const a = ((i + 1) * T) / n,
              r = 283 * (1 - (i + 1) / (total + 1)),
              f = min(1, v - i);
            const u = x + (r * cos(a) - x) * f,
              w = y + (r * sin(a) - y) * f;
            line(g, x, y, u, w, "#e3ecf4", 2.5);
            x = u;
            y = w;
          }
        }
        for (let j = 0; j < 8; j++)
          line(
            g,
            x,
            y,
            x + 26 * cos((j * T) / 8),
            y + 26 * sin((j * T) / 8),
            "#fb729e",
            3,
          );
        disk(g, x, y, 16, "#f96998");
        disk(g, x - 5, y - 4, 3, "white");
        disk(g, x + 5, y - 4, 3, "white");
        return;
      }
      const v = this.woven * n * c.rings;
      for (let j = 0; j < n; j++)
        line(
          g,
          0,
          0,
          290 * cos((j * T) / n),
          290 * sin((j * T) / n),
          "#a4caf16b",
          2,
        );
      let x = 0,
        y = 0;
      for (let i = 0; i < v; i++) {
        const a = ((i + 1) * T) / n,
          r = 284 * ((i + 1) / (n * c.rings)) ** (1 + 0.45 * this.variant),
          t = min(1, v - i);
        const u = x + (r * cos(a) - x) * t,
          w = y + (r * sin(a) - y) * t;
        line(g, x, y, u, w, p[floor(i / n) % p.length], 2);
        x = u;
        y = w;
      }
      for (let j = 0; j < 8; j++)
        line(
          g,
          x,
          y,
          x + 26 * cos((j * T) / 8),
          y + 26 * sin((j * T) / 8),
          "#f28065",
        );
      disk(g, x, y, 15, "#fc996c");
      disk(g, x - 5, y - 4, 3, "white");
      disk(g, x + 5, y - 4, 3, "white");
    } else if (k === "doors") {
      g.save();
      g.beginPath();
      g.rect(-275, -275, 550, 550);
      g.clip();
      if (this.finite && q >= c.rounds - 1) {
        disk(g, 0, 0, 116, gold);
        if (c.door_eyes) {
          for (const x of [-48, 48]) {
            disk(g, x, 0, 42, "white");
            disk(g, x + 6 * sin(this.a), 0, 20, "#121426");
            disk(g, x - 5, -8, 6, "white");
          }
        } else text(g, 0, 0, "EXIT", c.background, 42);
      }
      for (
        let j = 0;
        j <= (this.finite ? min(c.rings, c.rounds - 1 - floor(q)) : c.rings);
        j++
      ) {
        const d = 280 * (0.61 + 0.14 * this.variant) ** (j - f);
        const left = (floor(q) + j) % 2 === 0;
        const width = j === 0 ? 2 * d * (1 - ease(f * 2)) : d * 2;
        g.fillStyle = p[(floor(q) + j) % p.length];
        g.fillRect(left ? -d : d - width, -d, width, 2 * d);
        g.strokeStyle = c.background;
        g.lineWidth = 3;
        g.strokeRect(left ? -d : d - width, -d, width, 2 * d);
        disk(
          g,
          (left ? -1 : 1) * (d - width * 0.895),
          0,
          d * 0.035,
          c.background,
        );
      }
      g.restore();
    } else if (k === "zero") {
      const a = 2.45 * cos(T * f + this.variant * PI) * (1 - this.settle);
      ring(g, 0, 0, 244, p[1] + "77", 3, -PI / 2 - 2.45, -PI / 2 + 2.45);
      for (let j = -30; j <= 30; j++) {
        const u = (j * 2.45) / 30,
          d = j % 5 ? 224 : 205;
        line(
          g,
          d * sin(u),
          -d * cos(u),
          241 * sin(u),
          -241 * cos(u),
          p[1],
          j % 5 ? 3 : 6,
        );
      }
      const gap = c.gap / 260;
      ring(g, 0, 0, 245, p[0], 12, -PI / 2 - gap, -PI / 2 + gap);
      line(g, 0, 0, 222 * sin(a), -222 * cos(a), "#ff6559", 8);
      disk(g, 0, 0, 19, "white");
      text(
        g,
        0,
        120,
        String(Math.round((a * 30) / 2.45)),
        abs(a) < gap ? p[0] : "white",
        56,
      );
      text(g, 0, 268, "PAUSE AT ZERO");
    } else if (k === "straws") {
      const target = this.secret % n,
        up = ease((f - 0.38) * 3);
      for (let i = 0; i < n; i++) {
        const x = 420 * ((i + 0.5) / n - 0.5),
          y = -44 - 210 * up;
        line(
          g,
          x,
          y,
          x,
          y + (i === target ? 107 : 185 + 53 * this.noise[i]),
          p[i % p.length],
          min(26, 232 / n),
        );
        text(g, x, y - 34, String(i + 1));
        if (f > 0.8 && i === target) ring(g, x, y - 34, 22, gold, 4);
      }
      polygon(g, "#336294", [-249, 0], [249, 0], [195, 247], [-195, 247]);
      line(g, -253, 0, 253, 0, p[1], 15);
      text(g, 0, 115, f > 0.8 ? "NUMBER " + (target + 1) : "PICK THE SHORTEST");
    } else if (k === "combination") {
      const word = this.word;
      for (let i = 0; i < 4; i++) {
        const x = 131 * (i - 1.5),
          locked = f >= (i + 1) * 0.19;
        const letter = locked
          ? word[i]
          : String.fromCharCode(65 + ((floor(this.a * 14) + i * 7) % 26));
        g.fillStyle = locked ? p[0] + "28" : "#293850";
        g.fillRect(x - 59, -148, 118, 180);
        text(g, x, -54, letter, locked ? p[0] : "white", 65);
      }
      ring(g, 0, 152, 69, gold, 5);
      for (let i = 0; i < 6; i++) {
        const a = (T * i) / 6 + PI * ease((f - 0.76) * 5);
        line(g, 0, 152, 64 * cos(a), 152 + 64 * sin(a), gold, 5);
      }
      text(g, 0, -216, f > 0.8 ? "UNLOCKED" : "GUESS THE WORD");
    } else if (k === "wrap") {
      const size = 510 / m;
      for (let j = 0; j < m * m; j++) {
        const index = this.bubble(j),
          x = ((index % m) + 0.5 - m / 2) * size,
          y = (floor(index / m) + 0.5 - m / 2) * size,
          age = (f / 0.94) * m * m - j - 1;
        if (age < 0) {
          disk(g, x, y, size * 0.45, p[1] + "97");
          ring(g, x, y, size * 0.4, p[0], size * 0.06);
          disk(g, x - size * 0.14, y - size * 0.18, size * 0.1, "white");
        } else {
          ring(g, x, y, size * 0.41, p[1] + "4f", 2);
          if (age < 1)
            ring(g, x, y, size * (0.32 + age * 0.3), "white", 4 * (1 - age));
        }
      }
    } else if (k === "sound_flower") {
      const morph = ease((f - 0.08) * 1.5);
      for (let j = 0; j < c.rings; j++) {
        g.beginPath();
        for (let i = 0; i <= 360; i++) {
          const u = (T * i) / 360,
            w = sin(
              u * n +
                j * (0.36 + 0.25 * this.variant) +
                T * q +
                this.variant * PI,
            ),
            r = 163 + 84 * w + 22 * cos(3 * u + T * q);
          g.lineTo(
            (1 - morph) * (i - 180) * 1.56 + morph * r * cos(u),
            (1 - morph) * w * 126 + morph * r * sin(u),
          );
        }
        g.strokeStyle = hue(152 + (j * 205) / c.rings);
        g.lineWidth = 3;
        g.stroke();
      }
    }
  }
  coast(g: Pen, p: string[]) {
    const k = this.kind,
      f = this.f,
      c = this.c;
    g.save();
    g.beginPath();
    if (k === "zipper" && c.roller_reveal) {
      const x = -352 + 766 * ease(f);
      const sky = g.createLinearGradient(0, -460, 0, 210);
      sky.addColorStop(0, "#48bdff");
      sky.addColorStop(1, "#fff0bb");
      g.fillStyle = sky;
      g.fillRect(-600, -430, 1200, 930);
      disk(g, 130 + this.noise[2] * 72, -242, 87, "#ffbd32");
      for (let i = -3; i <= 3; i++) {
        const px = i * 151,
          top = -176 + this.noise[i + 4] * 152;
        polygon(
          g,
          i % 2 ? "#274971" : "#162d52",
          [px - 237, 310],
          [px, top],
          [px + 237, 310],
        );
        polygon(
          g,
          "#fff9da",
          [px - 77, top + 101],
          [px, top],
          [px + 77, top + 101],
          [px + 16, top + 73],
          [px - 27, top + 116],
        );
      }
      g.fillStyle = "#33d5a1";
      g.beginPath();
      g.moveTo(-600, 500);
      for (let j = -600; j <= 600; j += 10)
        g.lineTo(j, 235 + 29 * sin(j * 0.014));
      g.lineTo(600, 500);
      g.fill();
      if (x < 360) {
        g.fillStyle = "#182244";
        g.fillRect(x, -427, 360 - x, 854);
        g.fillStyle = gold;
        g.fillRect(x - 34, -427, 68, 854);
        for (let j = 0; j < c.tiles; j++) {
          g.fillStyle = "#ff8c39";
          g.fillRect(x - 34, -427 + (854 * j) / c.tiles, 68, 427 / c.tiles);
        }
        for (const y of [-427, 427]) {
          disk(g, x, y, 36, gold);
          disk(g, x, y, 23, "#172344");
        }
      }
      g.restore();
      return;
    }
    if (k === "tide" && c.storm_crossing) g.rect(-1400, -1400, 2800, 2800);
    else g.rect(-280, -275, 560, 550);
    g.clip();
    g.fillStyle = "#142045";
    g.fillRect(-280, -275, 560, 550);
    for (let i = 0; i < 60; i++)
      disk(
        g,
        550 * (this.noise[i] - 0.5),
        410 * this.noise[i + 60] - 270,
        1.7,
        "white",
      );
    if (k === "zipper") {
      const y = -260 + 520 * ease(f),
        width = 290 * ease(f * 1.8);
      g.save();
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(-width, -275);
      g.lineTo(width, -275);
      g.clip();
      const sky = g.createLinearGradient(0, -275, 0, 245);
      sky.addColorStop(0, "#8d75d1");
      sky.addColorStop(1, "#ff9856");
      g.fillStyle = sky;
      g.fillRect(-280, -275, 560, 550);
      disk(g, 0, -137, 69, "#ffe69d");
      for (let i = -2; i <= 2; i++)
        polygon(
          g,
          "#394262",
          [130 * i - 140, 230],
          [130 * i, -79 + 102 * this.noise[i + 4]],
          [130 * i + 140, 230],
        );
      g.restore();
      for (let i = 0; i < c.tiles; i++) {
        const v = -274 + (550 * i) / c.tiles,
          d = width * clip((y - v) / (y + 275));
        for (const sign of [-1, 1])
          line(g, sign * (d + 4), v, sign * (d + 16), v, gold, 6);
      }
      g.fillStyle = gold;
      g.fillRect(-22, y - 26, 44, 50);
      ring(g, 0, y + 23, 17, gold, 9);
    } else if (k === "rain") {
      for (let i = -2; i <= 2; i++) {
        const x = 134 * i;
        polygon(g, p[1], [x - 148, 235], [x, 12], [x + 148, 235]);
        polygon(g, "white", [x - 39, 71], [x, 12], [x + 39, 71]);
      }
      if (this.settle) disk(g, 0, -164, 72, gold);
      g.globalAlpha = 1 - this.settle;
      for (let i = 0; i < c.count; i++) {
        const x = 382 * (this.noise[i] - 0.5),
          y = -161 + 416 * ((this.noise[i + 1] + 1 - cos(T * f)) % 1);
        line(g, x, y, x + 1, y + 13, p[0], 3);
      }
      for (let i = -2; i <= 2; i++)
        disk(
          g,
          i * 76,
          -147 + abs(i) * 19,
          79,
          f > 0.5 ? "#7784a8" : "#f8f7ff",
        );
      if (f > 0.68 && f < 0.76)
        polygon(
          g,
          gold,
          [8, -126],
          [-54, 7],
          [-5, 2],
          [-46, 100],
          [58, -22],
          [6, -20],
        );
      g.globalAlpha = 1;
    } else if (k === "beacon") {
      const x = 65 + 115 * cos(T * f),
        y = 105 + 21 * sin(this.a);
      const a =
        (0.55 + sin(f * T + this.variant * PI) * 0.64) * (1 - this.settle) +
        this.settle * Math.atan2(y + 110, x + 166);
      polygon(
        g,
        "#ffd66d66",
        [-166, -142],
        [-166 + 610 * cos(a - 0.14), -142 + 610 * sin(a - 0.14)],
        [-166 + 610 * cos(a + 0.14), -142 + 610 * sin(a + 0.14)],
      );
      for (let i = 0; i < 6; i++) {
        const x = 32 + i * 5,
          y = -140 + 46 * i;
        polygon(
          g,
          i % 2 ? "#ed5369" : "white",
          [-166 - x, y],
          [-166 + x, y],
          [-161 + x, y + 46],
          [-171 - x, y + 46],
        );
      }
      polygon(g, "#ed5369", [-224, -140], [-166, -191], [-108, -140]);
      disk(g, -166, -142, 13, gold);

      boat(
        g,
        x,
        y,
        0,
        0.72,
        abs(Math.atan2(y + 110, x + 166) - a) < 0.14 ? gold : p[1],
      );
    }
    if (k !== "zipper") {
      const tide = k === "tide",
        time = tide ? this.a : this.t,
        omega = tide ? 0.017 + 0.006 * this.variant : 0.01 * c.arms;
      const storm = tide && c.storm_crossing;
      const height = tide ? c.stroke * (storm ? 0.86 : 0.51) : 18;
      if (storm) {
        const sky = g.createLinearGradient(0, -600, 0, 160);
        sky.addColorStop(0, "#14284c");
        sky.addColorStop(1, "#4282bd");
        g.fillStyle = sky;
        g.fillRect(-2000, -2000, 4000, 4000);
        const sun = ease((this.progress - 0.8) / 0.18);
        disk(g, 202, -262, 72 * sun, gold);
        for (let i = 0; i < c.count; i++) {
          const x = ((i * 137 + 10000 - this.t * 95) % 830) - 415,
            y = ((i * 223 + this.t * 430) % 880) - 690;
          line(
            g,
            x,
            y,
            x - 10,
            y + 30,
            "rgba(179,226,255," + (1 - sun) * 0.5 + ")",
            2,
          );
        }
      }
      for (let j = 0; j < 3; j++) {
        const wave = (x: number) =>
          (tide ? -12 : 138) +
          j * (storm ? 75 : 48) +
          height * sin(omega * x + time + j * (storm ? 0.42 : 2.1));
        if (tide && j === 1) {
          const x = storm ? 0 : this.boatX;
          if (this.finite && !storm) {
            line(g, 198, wave(198), 198, wave(198) - 125, "white", 4);
            polygon(
              g,
              gold,
              [198, wave(198) - 125],
              [250, wave(198) - 110],
              [198, wave(198) - 95],
            );
          }
          boat(
            g,
            x,
            wave(x),
            (storm ? 0.17 : 1) * Math.atan((wave(x + 2) - wave(x - 2)) / 4),
            1.45,
            gold,
          );
        }
        g.fillStyle = ["#215da5", "#478bd0", "#71d7ea"][j];
        g.beginPath();
        const edge = storm ? 1400 : 280;
        g.moveTo(-edge, edge);
        for (let x = -edge; x <= edge; x += 3) g.lineTo(x, wave(x));
        g.lineTo(edge, edge);
        g.fill();
      }
    }
    g.restore();
  }
}
