import profiles from "../impact-tones.json";
import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  T,
  cos,
  sin,
  line,
  ring,
  disk,
  min,
  max,
  hypot,
  type Marble,
  type Pen,
} from "./system";

const original = new Set([
  "Bells",
  "Marimba",
  "Singing bowl",
  "Glass",
  "Kalimba",
]);
export function orchestral(style: string) {
  return Object.hasOwn(profiles, style) && !original.has(style);
}
const cool = ["#5bc9fa", "#c1a3ff", "#e8f7ff", "#70e2d4", "#4f86eb"];
const warm = ["#ffb937", "#f47155", "#ffdc78", "#bd6930", "#fff2cc"];
const mixed = [
  "#26d4d5",
  "#ffc333",
  "#f974a8",
  "#c7ebff",
  "#54e38e",
  "#829fff",
];
export function orchestraPalette(style: string) {
  if (!orchestral(style)) return;
  if (
    [
      "Glockenspiel",
      "Celesta",
      "Tuning fork",
      "Wind chimes",
      "Goblets",
      "Music box",
    ].includes(style)
  )
    return cool;
  if (
    [
      "Chime tubes",
      "Guitar",
      "Forge",
      "Crotales",
      "Xylophone",
      "Bass marimba",
    ].includes(style)
  )
    return warm;
  return mixed;
}
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
export function noteAt(style: string, tip: number, n: number) {
  if (style === "Chime tubes") return scale[n - 1 - tip];
  if (style === "Tuning fork") return tip % 2 ? 19 : 12;
  return scale[tip];
}
// Collider indices 10+ preserve the actual note on eccentric mounts, where
// angle alone cannot identify a struck key. Keys share the chamber split rule.
export function instrumentBars(m: Machine, bar: Segment) {
  const {
    arms: n,
    wake_style: s,
    speed,
    rotor_pins,
    paddle,
    pin_distance,
  } = m.c;
  if (
    !orchestral(s) ||
    !["Wake spokes", "Wake rim"].includes(rotor_pins) ||
    (rotor_pins === "Wake spokes" && !["Original", "Straight"].includes(paddle))
  )
    return false;
  const reach = max(38, pin_distance || 115);
  if (s === "Symphony") {
    for (let band = 0; band < 3; band++) {
      const r = reach * (0.46 + 0.27 * band),
        omega = speed * [1, -0.68, 0.46][band];
      for (let i = 0; i < n; i++) {
        const q = m.t * omega + (T * i) / n,
          step = (T * 0.72) / n,
          parts = Math.ceil(8 / n);
        for (let j = 0; j < parts; j++) {
          const a = q + (step * j) / parts,
            b = a + step / parts;
          bar(
            r * cos(a),
            r * sin(a),
            r * cos(b),
            r * sin(b),
            6,
            10 + i + n * band,
            0,
            0,
            omega,
          );
        }
      }
    }
    return true;
  }
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1),
      id = 10 + i;
    if (s === "Xylophone") {
      const x = reach * (2 * u - 1),
        angle = m.a + 4 * u,
        y = 43 * sin(angle),
        w = min(17, reach / (n + 1));
      bar(x - w, y, x + w, y, 10, id, 0, 43 * speed * cos(angle));
      continue;
    }
    if (s === "Bass marimba") {
      const center = i === Math.floor(n / 2) && n % 2 === 1;
      const x = center ? 0 : (i % 2 === 0 ? -1 : 1) * reach * 0.55,
        y = reach * (u - 0.5);
      const q = 0.27 * sin(m.a + 2 * i),
        omega = 0.27 * speed * cos(m.a + 2 * i),
        w = reach * 0.42;
      bar(
        x - w * cos(q),
        y - w * sin(q),
        x + w * cos(q),
        y + w * sin(q),
        10,
        id,
        omega * y,
        -omega * x,
        omega,
      );
      continue;
    }
    const spiral = s === "Chime tubes" || s === "Crotales";
    const r =
      reach *
      (spiral
        ? 0.34 + 0.66 * u
        : s === "Rainstick" && i % 2
          ? 0.5
          : s === "Bamboo" && i % 2
            ? 0.78
            : 1);
    const q = m.a + (T * i) / n,
      x = r * cos(q),
      y = r * sin(q);
    if (rotor_pins === "Wake spokes")
      bar(0, 0, x, y, s === "Bamboo" ? 6 : 3, id, 0, 0, speed);
    if (s === "Music box") {
      bar(x * 0.63, y * 0.63, x, y, 5, id, 0, 0, speed);
      const radius = min(229, reach * 1.45);
      for (let j = 0; j < 2; j++) {
        const angle = ((i + j / 2) * T) / n;
        bar(
          radius * cos(angle),
          radius * sin(angle),
          radius * cos(angle),
          radius * sin(angle),
          5,
          id,
        );
      }
    } else if (
      [
        "Glockenspiel",
        "Vibraphone",
        "Forge",
        "Wind chimes",
        "Lithophone",
      ].includes(s)
    ) {
      const d = s === "Wind chimes" || s === "Lithophone" ? q : q + T / 4;
      const dx = 11 * cos(d),
        dy = 11 * sin(d);
      bar(x - dx, y - dy, x + dx, y + dy, 10, id, 0, 0, speed);
    } else bar(x, y, x, y, s === "Crotales" ? 18 - 7 * u : 13, id, 0, 0, speed);
  }
  if (s === "Celesta") {
    const inner = max(2, Math.round((n * 2) / 3));
    for (let j = 0; j < inner; j++) {
      const angle = -m.a + (T * j) / inner,
        x = 0.46 * reach * cos(angle),
        y = 0.46 * reach * sin(angle);
      bar(0, 0, x, y, 3, 10 + j, 0, 0, -speed);
      bar(x, y, x, y, 12, 10 + j, 0, 0, -speed);
    }
  }
  if (["Carillon", "Handpan", "Forge", "Music box"].includes(s))
    bar(0, 0, 0, 0, min(40, reach * 0.41), 10);
  return true;
}

function stringPosition(i: number, n: number) {
  return (i - (n - 1) / 2) * min(53, 390 / (n - 1));
}
export function pluck(m: Machine, b: Marble, oldX: number, oldY: number) {
  const { wake_style: s, arms } = m.c;
  const n = s === "Laser harp" ? min(12, 2 * arms) : arms;
  if (s !== "Laser harp" && s !== "Guitar") return;
  const old = s === "Guitar" ? oldY : oldX,
    current = s === "Guitar" ? b.y : b.x;
  if (m.t - (m.wakeHits.at(-1)?.at ?? -1) < 0.035) return;
  for (let i = 0; i < n; i++) {
    const v = stringPosition(i, n);
    if (old < v === current < v) continue;
    if (m.wakeHits.length >= 32) m.wakeHits.shift();
    m.wakeHits.push({
      x: b.x,
      y: b.y,
      at: m.t,
      angle: 0,
      tip: i,
      string: true,
    });
    m.cue(b, scale[i]);
    return;
  }
}

function keyDetail(g: Pen, s: string, r: number, color: string, u: number) {
  if (
    ["Granite", "Ceramic", "Lithophone", "Wind chimes", "Forge"].includes(s)
  ) {
    const width =
      s === "Forge" ? 20 : s === "Wind chimes" || s === "Lithophone" ? 43 : 25;
    const height = s === "Forge" ? 38 : 23;
    g.fillStyle =
      s === "Granite" || s === "Lithophone"
        ? "#534f52"
        : s === "Ceramic"
          ? color
          : "#354354";
    g.strokeStyle = "#eee9dd";
    g.lineWidth = 2;
    g.fillRect(-width / 2, -height / 2, width, height);
    g.strokeRect(-width / 2, -height / 2, width, height);
    disk(g, 0, 0, 4, s === "Ceramic" ? "white" : color);
  } else if (s === "Goblets") {
    g.fillStyle = color + "96";
    g.fillRect(-12, -10 + 14 * u, 24, 20 - 14 * u);
    g.strokeStyle = "white";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(0, -12, 13, 4, 0, 0, T);
    g.stroke();
    g.beginPath();
    g.moveTo(-13, -12);
    g.lineTo(-13, 2);
    g.bezierCurveTo(-13, 16, 13, 16, 13, 2);
    g.lineTo(13, -12);
    g.stroke();
    line(g, 0, 12, 0, 22, "white", 2);
    line(g, -8, 22, 8, 22, "white", 2);
  } else if (s === "Rainstick" || s === "Tongue drum") {
    g.beginPath();
    g.moveTo(-1.75 * r, 0);
    g.lineTo(r, -r);
    if (s === "Tongue drum") g.lineTo(2 * r, 0);
    g.lineTo(r, r);
    g.closePath();
    g.fillStyle = color + "75";
    g.fill();
    g.strokeStyle = "white";
    g.lineWidth = 2;
    g.stroke();
    disk(g, 0, 0, 3, color);
  } else if (s === "Tuning fork") {
    for (const sign of [-1, 1]) line(g, -12, sign * 9, 21, sign * 9, color, 4);
    ring(g, -12, 0, 9, color, 4, T / 4, (3 * T) / 4);
    disk(g, 0, 0, 5, "white");
  } else if (s === "Glockenspiel" || s === "Vibraphone") {
    line(g, 0, -11, 0, 11, color, 20);
    disk(g, 0, 0, 3, "white");
  } else if (s === "Handpan" || s === "Celesta") {
    g.beginPath();
    g.ellipse(0, 0, 12, 18, 0, 0, T);
    g.fillStyle = color + "55";
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "white";
    g.stroke();
    disk(g, 0, 0, 6, color);
  } else {
    disk(g, 0, 0, r, color);
    disk(
      g,
      0,
      0,
      r * 0.53,
      ["Chime tubes", "Bamboo", "Guitar"].includes(s) ? "#161625" : "#ffffdd",
    );
    if (s === "Crotales") ring(g, 0, 0, r + 1, "#fff9c3", 2);
  }
}

export function drawOrchestra(m: Machine, g: Pen) {
  const { wake_style: s, arms: n } = m.c,
    colors = orchestraPalette(s);
  if (!colors) return false;
  if (m.chamber?.burstAt != null) {
    const phase = min(1, (m.t - m.chamber.burstAt) / 1.1);
    g.save();
    g.globalAlpha = (1 - phase) ** 2;
    for (let i = 0; i < 3; i++)
      ring(g, 0, 0, 40 + i * 48 + phase * 390, colors[i], 3);
    g.restore();
    return true;
  }
  const reach = max(38, m.c.pin_distance || 115);
  g.save();
  g.lineCap = "round";
  const wires = s === "Laser harp" ? min(12, n * 2) : n;
  const flashes = new Array(n).fill(0),
    strings = new Array(wires).fill(0);
  for (const h of m.wakeHits) {
    const strength = max(0, 1 - (m.t - h.at) * 3.5);
    if (h.string || s === "Pipe organ") strings[h.tip] = strength;
    else flashes[h.tip] = strength;
  }
  for (let i = 0; i < wires; i++) {
    const q = (i * T) / wires + m.a,
      ink = colors[i % colors.length];
    ring(g, 0, 0, 293, ink, 3, q, q + (T * 0.84) / wires);
    if (["Guitar", "Laser harp", "Pipe organ"].includes(s)) {
      const x = stringPosition(i, wires),
        pipe = s === "Pipe organ",
        length = pipe ? 230 - 0.58 * Math.abs(x) : Math.sqrt(284 * 284 - x * x);
      g.save();
      if (s === "Guitar") g.rotate(T / 4);
      line(g, x, -length, x, length, ink + "54", pipe ? 21 : 2);
      if (strings[i]) {
        g.globalAlpha = strings[i];
        line(g, x, -length, x, length, ink, pipe ? 20 : 7);
        line(g, x, -length, x, length, "white", 2);
      }
      g.restore();
    }
    if (s === "Steelpan") {
      for (const angle of [q, q + T / (2 * n)])
        ring(g, 0, 0, 225, ink + "30", 29, angle, angle + (0.32 * T) / n);
    }
  }
  if (
    ["Glockenspiel", "Vibraphone", "Handpan", "Celesta", "Guitar"].includes(s)
  )
    ring(g, 0, 0, reach, "#bfe8ff59", 2);
  const tips = m.bars.filter((b) => b.x === b.u && b.y === b.v && (b.x || b.y));
  if (
    [
      "Steelpan",
      "Chime tubes",
      "Ceramic",
      "Laser harp",
      "Carillon",
      "Granite",
      "Rainstick",
      "Crotales",
    ].includes(s)
  ) {
    tips.forEach(({ x, y }, i) => {
      if ((s === "Chime tubes" || s === "Crotales") && i === tips.length - 1)
        return;
      const next = tips[(i + 1) % tips.length];
      line(g, x, y, next.x, next.y, "#e1ebff60", 2);
    });
  }
  for (const [j, b] of m.bars.entries()) {
    const { x, y, u, v, r, index } = b,
      tip = index >= 10 ? (index - 10) % n : j % n,
      ink = colors[tip % colors.length];
    const cx = (x + u) / 2,
      cy = (y + v) / 2;
    if (index < 10 || (!x && !y && (u || v))) {
      line(
        g,
        x,
        y,
        u,
        v,
        s === "Bamboo" ? (tip % 2 ? "#808798" : "#91c353") : "#ddecff6a",
        r * 1.7,
      );
      continue;
    }
    if (s === "Symphony") {
      const band = Math.floor((index - 10) / n);
      line(g, x, y, u, v, ["#edaa43", "#3addda", "#85bcef"][band], 12);
      if (flashes[tip]) line(g, x, y, u, v, "#ffffffba", 7);
      continue;
    }
    if (!cx && !cy) {
      disk(g, 0, 0, r, flashes[0] ? "#fff877" : "#c4853b");
      ring(g, 0, 0, r * 0.8, "#ffe392", 3);
      disk(g, 0, 0, 7, "white");
      continue;
    }
    if (s === "Music box") {
      if (x === u && y === v) line(g, x, y, x * 1.23, y * 1.23, "#abfffb", 6);
      else line(g, x, y, u, v, "#fac857", 11);
      continue;
    }
    if (s === "Xylophone" || s === "Bass marimba") {
      const bass = s === "Bass marimba",
        w = hypot(x - u, y - v) / 2;
      g.save();
      g.translate(cx, cy);
      g.rotate(Math.atan2(v - y, u - x));
      for (const p of bass ? [-0.55, 0, 0.55] : [0])
        line(
          g,
          p * w,
          7,
          p * w,
          bass ? 42 : 112 + 34 * cos(tip),
          "#dfad4e99",
          bass ? 11 : 17,
        );
      g.fillStyle = flashes[tip] ? "#ffffc4" : "#8d502c";
      g.fillRect(-w - 4, -9, 2 * w + 8, 18);
      g.strokeStyle = ink;
      g.lineWidth = 3;
      g.strokeRect(-w - 4, -9, 2 * w + 8, 18);
      for (const sign of [-1, 1]) disk(g, sign * w * 0.68, 0, 2.5, "white");
      g.restore();
      continue;
    }
    g.save();
    g.translate(cx, cy);
    if (s !== "Goblets") g.rotate(Math.atan2(cy, cx));
    if (flashes[tip]) disk(g, 0, 0, 18 + 14 * flashes[tip], ink + "66");
    keyDetail(g, s, r, ink, tip / (n - 1));
    g.restore();
  }
  for (const h of m.wakeHits) {
    const t = (m.t - h.at) / 0.4;
    if (t < 0 || t > 1) continue;
    g.globalAlpha = (1 - t) ** 2;
    ring(g, h.x, h.y, 6 + 47 * t, "#fff7c4", 3);
  }
  g.restore();
  return true;
}
