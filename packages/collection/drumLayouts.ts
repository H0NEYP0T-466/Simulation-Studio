import { isWorkshop, workshop, paintTool } from "./workshop";
import type { Machine } from "./machines";
import type { Segment } from "./drives";
import { paddle } from "./paddles";
import {
  type Pen,
  T,
  PI,
  sin,
  cos,
  min,
  max,
  disk,
  line,
  ring,
  hue,
  text,
} from "./system";

const blue = "#77dcff",
  pink = "#ff809f",
  gold = "#ffbd54",
  mint = "#6fffd2",
  ice = "#cce8ff",
  white = "#fff7eb";
const colors: Record<string, string> = {
  Ice: blue,
  Violet: "#cc8cff",
  Gold: gold,
  Mint: mint,
  Coral: pink,
};
type Style = { color: string; kind: string; key: number };
const modes = new Set([
  "Armor",
  "Bowling",
  "Breach",
  "Bridge",
  "Crescent",
  "Cups",
  "Dam",
  "Dipole shield",
  "Fuse",
  "Iris",
  "Keys",
  "Ladders",
  "Peg racks",
  "Press jaws",
  "Shock hub",
  "Solar charge",
  "Spike gears",
  "Sunburst",
  "Sweep",
  "Tiers",
  "Duet",
  "Shutters",
  "Jet fans",
  "Satellites",
  "Bending shelves",
  "Pendulums",
  "Beam",
  "Cracks",
  "Slats",
  "Bricks",
  "Clocks",
  "Cradle",
  "Shells",
  "Cells",
  "Stack",
  "Divider",
]);
export function drumLayout(name: string) {
  return modes.has(name) || isWorkshop(name);
}
// Capsules carry both the translational velocity of their pivot and angular
// velocity about it. The same segments supply collisions and painted geometry.
export class DrumLayout {
  readonly broken = new Set<number>();
  readonly flashes = new Map<number, number>();
  readonly styles: Style[] = [];
  contacts = 0;
  countdown?: number;
  ignited?: number;
  readonly m: Machine;
  constructor(m: Machine) {
    this.m = m;
  }
  hit(index: number) {
    const s = this.styles[index - 20];
    if (!s) return;
    if (
      s.kind === "shield" &&
      this.m.t - (this.flashes.get(s.key) ?? -1) > 0.03
    )
      this.contacts++;
    if (s.kind === "fuse") this.ignited ??= this.m.t;
    this.flashes.set(s.key, this.m.t);
    if (s.kind === "break") this.broken.add(s.key);
  }
  build(emit: Segment) {
    const m = this.m,
      { a, c, t } = m,
      n = c.gate_count,
      s = c.speed,
      layout = c.rotor_pins,
      shade = colors[c.paddle_color] ?? mint;
    this.styles.length = 0;
    if (m.chamber?.released) return;
    let key = 0;
    const bar = (
      x: number,
      y: number,
      u: number,
      v: number,
      r: number,
      color: string,
      kind = "rail",
      vx = 0,
      vy = 0,
      spin = 0,
    ) => {
      const id = key++;
      if (this.broken.has(id)) return;
      emit(x, y, u, v, r, this.styles.length + 20, vx, vy, spin);
      this.styles.push({ color, kind, key: id });
    };
    const pin = (x: number, y: number, color = gold, r = 13, vx = 0, vy = 0) =>
      bar(x, y, x, y, r, color, "pin", vx, vy);
    const circle = (
      k: number,
      r: number,
      color = gold,
      phase = -PI / 2,
      rate = 0,
      size = 13,
    ) => {
      for (let j = 0; j < k; j++) {
        const q = phase + (j * T) / k + t * rate,
          x = r * cos(q),
          y = r * sin(q);
        pin(x, y, color, size, -y * rate, x * rate);
      }
    };
    const rotor = (
      x: number,
      y: number,
      len: number,
      color = shade,
      rate = s,
      vx = 0,
      vy = 0,
      offset = 0,
    ) => {
      const place: Segment = (u, v, w, z, r) =>
        bar(
          x + u,
          y + v,
          x + w,
          y + z,
          r,
          color,
          "blade",
          vx + y * rate,
          vy - x * rate,
          rate,
        );
      const hub = min(30, len * 0.24);
      for (let j = 0; j < c.arms; j++)
        paddle(c, place, offset + t * rate + (T * j) / c.arms, hub, len, 5, 0);
      bar(x, y, x, y, hub, color, "hub", vx, vy);
    };
    const hinge = (
      x: number,
      y: number,
      q: number,
      len: number,
      omega: number,
      color = gold,
      weight = 0,
    ) => {
      const u = x + len * cos(q),
        v = y + len * sin(q);
      bar(
        x,
        y,
        u,
        v,
        weight ? 3 : 5,
        color,
        "hinge",
        omega * y,
        -omega * x,
        omega,
      );
      if (weight) pin(u, v, color, weight, -omega * (v - y), omega * (u - x));
    };
    const tangents = (
      count: number,
      r: number,
      width: number,
      rate: number,
      kind = "rail",
      phase = 0,
    ) => {
      for (let i = 0; i < count; i++) {
        const q = (T * i) / count + rate * t + phase,
          x = r * cos(q),
          y = r * sin(q),
          dx = -width * sin(q),
          dy = width * cos(q);
        bar(
          x - dx,
          y - dy,
          x + dx,
          y + dy,
          5,
          i % 2 ? blue : pink,
          kind,
          0,
          0,
          rate,
        );
      }
    };
    const squarePins = (r: number) => circle(4, r, blue, PI / 4);
    if (isWorkshop(layout)) return workshop(m, bar, shade);
    const load = m.active / c.count;
    switch (layout) {
      case "Peg racks":
      case "Bowling": {
        const bowling = layout === "Bowling",
          clearing = c.bowl_pins > 3 && !bowling;
        if (bowling)
          hinge(
            0,
            -210,
            PI / 2 + 0.8 * sin(a),
            233,
            0.8 * s * cos(a),
            blue,
            35,
          );
        else if (!clearing) rotor(0, -163, 67);
        const start = clearing ? Math.floor(load * n) : 0;
        for (let i = start; i < n; i++)
          for (let j = 0; j < c.bowl_pins; j++) {
            const x = 320 * ((j + 0.5 * (i % 2)) / c.bowl_pins - 0.5),
              y = 210 * (i / n - 0.32);
            if (bowling) bar(x, y - 8, x, y + 8, 9, white, "break");
            else pin(x, y, shade, 11);
          }
        if (clearing) this.countdown = n - start;
        break;
      }
      case "Shock hub": {
        rotor(0, 0, 99);
        pin(0, 0, shade, 61);
        const r = 70 + 206 * ((a * 0.4) % 1);
        for (let i = 0; i < 4 * n; i++) {
          const q = (T * i) / (4 * n);
          bar(
            r * cos(q),
            r * sin(q),
            r * cos(q + 0.09),
            r * sin(q + 0.09),
            3,
            gold,
            "rail",
            82 * s * cos(q),
            82 * s * sin(q),
          );
        }
        break;
      }
      case "Sunburst":
        for (let i = 0; i < 2 * n; i++)
          hinge(0, 0, PI / 4 + (i * PI) / n, 273, 0, hue((360 * i) / (2 * n)));
        pin(0, 0, shade, 32);
        break;
      case "Spike gears": {
        const r = c.pin_distance || 137;
        for (let j = 0; j < (c.pin_distance ? 1 : 2); j++) {
          const rate = (j ? 1 : -1) * s * 0.22,
            inner = r - 56 * j;
          for (let i = 0; i < n; i++) {
            const q = (T * i) / n + t * rate,
              tip = inner + (c.pin_distance ? 55 * load : 33);
            for (const d of [-1, 1])
              bar(
                inner * cos(q + (d * PI) / n),
                inner * sin(q + (d * PI) / n),
                tip * cos(q),
                tip * sin(q),
                4,
                j ? pink : gold,
                "rail",
                0,
                0,
                rate,
              );
          }
        }
        if (!c.pin_distance) circle(1, 216, blue, 0, s, 31);
        else pin(0, 0, shade, 88);
        break;
      }
      case "Ladders":
        for (let i = 0; i < n; i++) {
          const y = ((i - (n - 1) / 2) * 310) / n;
          for (const d of [-1, 1]) {
            const q = a + i * 0.7,
              x = d * (124 + 89 * sin(q));
            bar(d * 221, y, x, y, 7, mint, "rail", d * 89 * s * cos(q));
          }
        }
        break;
      case "Breach":
        pin(0, 0, shade, 32);
        tangents(
          n,
          max(60, c.pin_distance - 63 * load),
          max(60, c.pin_distance - 63 * load) * Math.tan(PI / max(3, n)),
          s * 0.18,
          load > 0.31 ? "break" : "rail",
        );
        break;
      case "Bridge":
      case "Dam": {
        const dam = layout === "Dam",
          open = max(0, min(1, (load - 0.4) * 5)),
          w = 232 / n;
        for (const d of [-1, 1]) {
          const q = d === -1 && dam ? 0 : open * 1.28;
          const point = (i: number) => [
            d * (232 - i * w * cos(q)),
            50 + i * w * sin(q),
          ];
          for (let i = 0; i < n; i++) {
            const [x, y] = point(i),
              [u, v] = point(i + 1);
            bar(x, y, u, v, 8, open ? pink : shade);
            if (!dam)
              bar(x, y - (i % 2) * 43, u, v - ((i + 1) % 2) * 43, 4, ice);
          }
          pin(d * 232, 50, white, 15);
          if (!dam) bar(d * 177, 50, d * 177, 188, 7, ice);
        }
        break;
      }
      case "Sweep":
        hinge(0, 0, a, 228, s, shade, 17);
        for (let i = 0; i < 3 * n; i++) {
          const q = (T * (i + 1)) / (3 * n);
          if (q > a * 0.25) pin(184 * cos(q), 184 * sin(q), white, 9);
        }
        break;
      case "Armor":
      case "Dipole shield": {
        const opposite = layout === "Dipole shield",
          layers = opposite || c.pin_distance ? 1 : min(4, c.bowl_pins);
        const hp = c.pin_distance ? 100 : 15,
          total = this.contacts;
        this.countdown = total >= hp * layers ? 0 : hp - (total % hp);
        pin(0, 0, shade, 48);
        if (opposite) circle(2, 183, pink, 0, s * 0.36, 29);
        for (let i = Math.floor(total / hp); i < layers; i++) {
          const radius = (c.pin_distance || 208) - 37 * i,
            k = opposite ? 12 : max(3, n);
          tangents(k, radius, radius * Math.tan(PI / k), s * 0.15, "shield");
        }
        break;
      }
      case "Crescent":
        if (load < 0.78) tangents(14, 148, 32, s * 0.16);
        for (let i = 0; i < n; i++) {
          const q = a * 0.4 + (PI * i) / n;
          bar(
            207 * cos(q),
            207 * sin(q),
            207 * cos(q + PI / n),
            207 * sin(q + PI / n),
            9,
            shade,
            "rail",
            0,
            0,
            s * 0.4,
          );
        }
        break;
      case "Fuse":
        circle(2, 192, gold, 0, s * 0.5, 17);
        for (let i = 0; i < n; i++) {
          const y = ((i - (n - 1) / 2) * 214) / n;
          if (this.ignited === undefined || t - this.ignited < i * 0.36 + 0.32)
            bar(
              -112,
              y,
              112,
              y,
              12,
              this.ignited !== undefined && t - this.ignited > i * 0.36
                ? white
                : pink,
              "fuse",
            );
        }
        break;
      case "Keys": {
        const k = c.pin_distance ? n : 3 * n;
        for (let i = Math.floor(load * k); i < k; i++) {
          const y = (0.5 - (i + 0.5) / k) * 352;
          bar(
            -96,
            y,
            c.pin_distance || 96,
            y,
            142 / k,
            c.pin_distance ? hue((360 * i) / k) : i % 3 ? ice : blue,
          );
        }
        break;
      }
      case "Iris":
        rotor(0, 0, 87);
        if (load < 0.72)
          for (const sign of [-1, 1])
            tangents(n, 160 + 41 * sign + 34 * sin(a), 42, s * sign * 0.4);
        break;
      case "Solar charge":
        pin(0, 0, pink, 82 + load * 65);
        circle(n, 218, gold, a * 0.1, s * 0.12);
        break;
      case "Press jaws":
        for (const sign of [-1, 1]) {
          const x = sign * (153 + 71 * cos(a));
          bar(x, -132, x, 132, 16, shade, "rail", -sign * 71 * s * sin(a));
          bar(x, 0, sign * 277, 0, 11, white);
        }
        break;
      case "Cups":
        for (let i = 0; i < n; i++)
          for (const sign of [-1, 1]) {
            const q = n === 1 ? max(0, load - 0.25) * 2.6 : 0,
              len = n === 1 ? 186 : 118;
            hinge(
              sign * (n === 1 ? 0 : 19),
              280 * ((i + 0.5) / n - 0.5),
              q + (sign === 1 ? -0.52 : PI + 0.52),
              len,
              0,
              shade,
            );
          }
        break;
      case "Tiers":
        circle(2, 218, blue, 0, s * 0.5, 15);
        for (let i = 0; i < n; i++) {
          const pressure = load * n - i,
            y = 280 * ((i + 0.5) / n - 0.5),
            width = 153 - (i * 112) / n;
          if (pressure < 0.91)
            bar(-width, y, width, y, 27, pressure > 0.5 ? pink : shade);
        }
        break;

      case "Duet":
        for (const side of [-1, 1]) {
          const col = side < 0 ? pink : blue;
          rotor(side * 145, 0, 97, col, s * side);
          for (const sign of [-1, 1])
            bar(side * 90, sign * 72, side * 222, sign * 126, 4, col);
        }
        pin(0, 0, white, 31);
        break;
      case "Shutters": {
        rotor(0, 0, 113);
        const radius = c.pin_distance || 182,
          rate = s * 0.23;
        const k = n === 8 ? 18 : n;
        for (let i = 0; i < k; i++) {
          const q = (T * i) / k + rate * t,
            x = radius * cos(q),
            y = radius * sin(q),
            angle = q + PI / 2 + (n === 8 ? sin(a + q) : 0),
            dx = (n === 8 ? 24 : 56) * cos(angle),
            dy = (n === 8 ? 24 : 56) * sin(angle);
          bar(x - dx, y - dy, x + dx, y + dy, 5, gold, "rail", 0, 0, rate);
        }
        if (!c.pin_distance) circle(c.bowl_pins, 240, blue, PI / 4);
        break;
      }
      case "Jet fans":
        for (const side of [-1, 1]) rotor(side * 102, 138, 70, blue, side * s);
        pin(0, 0, mint);
        pin(0, -173, mint);
        for (const sign of [-1, 1]) pin(sign * 131, -88, mint);
        break;
      case "Satellites":
        squarePins(225);
        for (let i = 0; i < n; i++) {
          const q = a * 0.62 + (i * T) / n,
            r = c.pin_distance || 115,
            x = r * cos(q),
            y = r * sin(q);
          pin(x, y, i % 2 ? blue : gold, 29, -y * s * 0.62, x * s * 0.62);
        }
        break;
      case "Bending shelves":
        for (let i = 0; i < n; i++) {
          const q = a * 0.77 + i * 2.5,
            x = 131 * sin(q),
            y = 328 * (i / (n - 1 || 1) - 0.5),
            dx = 131 * s * 0.77 * cos(q);
          const slope = 17 * sin(q),
            v = s * 0.77 * 17 * cos(q);
          bar(x - 56, y, x, y + slope, 5, mint, "rail", dx, v / 2);
          bar(x, y + slope, x + 56, y + 6, 5, mint, "rail", dx, v / 2);
        }
        pin(-218, -21);
        pin(218, -21);
        break;
      case "Pendulums":
        for (let i = 0; i < n; i++) {
          const q = a * 0.7 + 2.13 * i,
            angle = ((i === n - 1 ? -1 : 1) * PI) / 2 + 0.78 * sin(q);
          const x = i === n - 1 ? 0 : Math.min(1, i * 2 - 1) * 84,
            y = i === n - 1 ? 187 : -176;
          hinge(x, y, angle, 191, 0.78 * 0.7 * s * cos(q), white, 24);
        }
        pin(212, 0, blue);
        pin(-212, 0, blue);
        break;
      case "Beam":
        circle(c.bowl_pins, 216, blue, PI / 4);
        rotor(0, 0, 151);
        bar(
          0,
          0,
          284 * cos(-a * 0.56),
          284 * sin(-a * 0.56),
          3,
          pink,
          "rail",
          0,
          0,
          -s * 0.56,
        );
        break;
      case "Cracks":
        rotor(0, 0, 112);
        tangents(n, 181, 48, 0, "break");
        break;
      case "Slats":
        for (let i = 0; i < n * 3; i++) {
          const q = (T * i) / (3 * n),
            x = 103 * sin(1.5 * q + a * 0.3),
            y = 170 * cos(q + a * 0.52);
          const angle = q + a * 0.8,
            dx = 59 * cos(angle),
            dy = 59 * sin(angle),
            rate = s * 0.8;
          bar(
            x - dx,
            y - dy,
            x + dx,
            y + dy,
            7,
            pink,
            "rail",
            31 * s * cos(1.5 * q + a * 0.3) + rate * y,
            -88.4 * s * sin(q + a * 0.52) - rate * x,
            rate,
          );
        }
        circle(2, 191, blue, -PI / 2, 0.32 * s, 17);
        break;
      case "Bricks": {
        const m = c.bowl_pins;
        for (let row = -m; row <= m; row++)
          for (let j = -m; j <= m; j++) {
            const x = (j * 128) / m,
              y = (row * (n === 2 ? 128 : 94)) / m,
              r = 61 / m;
            if (n === 2 && (Math.hypot(x, y) > 136 || Math.hypot(x, y) < 32))
              continue;
            bar(
              x - r * 0.3,
              y,
              x + r * 0.3,
              y,
              r * 0.8,
              n === 2 ? hue((row + j) * 69) : "#ee8854",
              "break",
            );
          }
        circle(2, 205, blue, -PI / 2, s * 0.24, 17);
        break;
      }
      case "Clocks":
        for (let row = 1; row <= 2; row++)
          for (let i = 0; i < n; i++) {
            const q = (T * i) / n - PI / 2,
              rate = s * (row === 1 ? 1 : -1);
            hinge(
              row * 99 * cos(q),
              row * 99 * sin(q),
              q + t * rate,
              52,
              rate,
              white,
            );
          }
        break;
      case "Cradle": {
        const width = 255 / (n - 1 || 1);
        for (let i = 0; i < n; i++) {
          const phase = a + i * 0.14,
            sign = i === 0 ? -1 : i === n - 1 ? 1 : 0;
          const angle = PI / 2 - sign * max(0, sign * sin(phase)) * 0.61;
          hinge(
            width * (i - (n - 1) / 2),
            -176,
            angle,
            162,
            sign * sin(phase) > 0 ? -s * 0.61 * cos(phase) : 0,
            ice,
            min(19, width * 0.45),
          );
        }
        break;
      }
      case "Shells":
        for (let i = 0; i < n; i++) {
          const d = 1.6 * a + i * 0.73,
            open = max(0, sin(d)),
            r = 158 + 70 * open,
            dr = open ? 70 * 1.6 * s * cos(d) : 0;
          for (let j = 0; j < 4; j++) {
            const q = (T * (i + j / 4)) / n + a * 0.32,
              q2 = q + (T / (4 * n)) * 0.97;
            bar(
              r * cos(q),
              r * sin(q),
              r * cos(q2),
              r * sin(q2),
              5,
              open > 0.4 ? pink : blue,
              "rail",
              dr * cos(q),
              dr * sin(q),
              s * 0.32,
            );
          }
        }
        break;
      case "Cells":
        for (let i = 0; i < n; i++) {
          const u = (T * i) / n,
            x = 100 * cos(u),
            y = 100 * sin(u);
          for (let j = 0; j < 6; j++) {
            const q = (T * j) / 6;
            bar(
              x + 51 * cos(q),
              y + 51 * sin(q),
              x + 51 * cos(q + PI / 3),
              y + 51 * sin(q + PI / 3),
              4,
              gold,
              "break",
            );
          }
        }
        circle(2, 221, blue, 0, s * 0.3, 15);
        break;
      case "Stack":
        for (let i = 0; i < n; i++) {
          const y = 149 - 75 * i,
            w = 130 - 12 * i;
          bar(-w, y, w, y, 8, gold);
          for (let j = 0; j < max(2, 4 - i); j++) {
            const x = (j / (max(2, 4 - i) - 1) - 0.5) * w * 1.53;
            bar(x, y - 9, x, y - 67, 7, ice, "break");
          }
        }
        circle(2, 216, blue, 0, s * 0.3, 15);
        break;
      case "Divider":
        rotor(0, -151, 72);
        for (let i = 0; i < 2 * n + 1; i++) {
          const w = 543 / (2 * n + 1),
            x = -271 + w * i;
          bar(x + 3, 104, x + w - 3, 104, 10, ice, "break");
        }
        break;
    }
  }
  paint(g: Pen) {
    const m = this.m;
    if (m.chamber?.released) return;
    if (m.c.rotor_pins === "Jet fans")
      for (let j = 0; j < 3; j++)
        for (let i = -3; i <= 3; i++) {
          const x = 99 * (j - 1),
            y = i * 57 - 32 * ((m.a * 1.7) % 1);
          line(g, x - 10, y, x, y - 6, "#84ffab77", 2);
          line(g, x, y - 6, x + 10, y, "#84ffab77", 2);
        }
    if (m.c.rotor_pins === "Cradle") line(g, -145, -176, 145, -176, white, 4);
    if (this.countdown !== undefined)
      text(g, 0, -324, String(this.countdown), white, 28);
    for (const o of m.bars) {
      const st = this.styles[o.index - 20];
      if (!st) continue;
      const lit = m.t - (this.flashes.get(st.key) ?? -1) < 0.16;
      if (
        isWorkshop(m.c.rotor_pins) &&
        paintTool(m, g, st.kind, o, st.color, lit)
      )
        continue;
      if (st.kind === "hub" || st.kind === "pin") {
        disk(g, o.x, o.y, o.r, lit ? white : "#0e1623");
        ring(g, o.x, o.y, o.r, st.color, 3);
      } else {
        line(g, o.x, o.y, o.u, o.v, lit ? white : st.color, o.r * 1.65);
        if (st.kind === "hinge") disk(g, o.x, o.y, 6, white);
      }
    }
  }
}
