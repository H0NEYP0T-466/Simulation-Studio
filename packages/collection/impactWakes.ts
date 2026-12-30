import { noteAt, orchestral, orchestraPalette } from "./orchestra";
import type { Machine } from "./machines";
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

const warm = ["#ffd76c", "#e8662f", "#f9edd2", "#8f422c", "#27c8a1"];
const jewel = [
  "#f9df64",
  "#66ffc0",
  "#f6f7ff",
  "#6fd8ff",
  "#db8cff",
  "#fb818b",
];
const palettes: Partial<Record<string, string[]>> = {
  "Smoke rings": ["#5cafff", "#cfddff", "#ff9135", "#67d8ff"],
  "Glow leak": ["#94f034", "#54dfb7", "#fff375", "#64eb6c"],
  Thermal: ["#5171ff", "#9349ff", "#ff4487", "#ff8435", "#fff7b1", "#ffffff"],
  Supernova: jewel,
  Frost: ["#adeeff", "#78a4ff", "#ecfcff", "#6477dc"],
  Bells: jewel,
  Marimba: warm,
  "Singing bowl": ["#ffd960", "#f39036", "#8b5aff", "#8fd4fa"],
  Glass: ["#83e7ef", "#80b4ff", "#a5facc", "#e6bbff", "#f2f9ff"],
  Kalimba: warm,
};
const tuned = new Set(["Bells", "Marimba", "Singing bowl", "Glass", "Kalimba"]);
export type StrikeBloom = {
  x: number;
  y: number;
  angle: number;
  at: number;
  tip: number;
  string?: boolean;
};
export function recordWakeHit(m: Machine, b: Marble, index = 0) {
  const { wake_style: style, arms } = m.c;
  if (!palettes[style] && !orchestral(style)) return;
  const angle = Math.atan2(b.y, b.x);
  const tip =
    index >= 10
      ? (index - 10) % arms
      : ((Math.round(((angle - m.a) * arms) / T) % arms) + arms) % arms;
  const hits = m.wakeHits;
  if (m.t - (hits.at(-1)?.at ?? -1) < 0.018) return;
  hits.push({ x: b.x, y: b.y, angle, at: m.t, tip });
  if (hits.length > 32) hits.shift();
  if (tuned.has(style) || orchestral(style)) m.cue(b, noteAt(style, tip, arms));
}

export function impactHue(style: string, b: Marble) {
  const colors = palettes[style] ?? orchestraPalette(style);
  if (!colors) return;
  const i =
    style === "Thermal"
      ? min(5, Math.floor(hypot(b.vx, b.vy) / 165))
      : b.id % colors.length;
  return colors[i];
}
export function impactRotor(m: Machine, g: Pen) {
  const { wake_style: style, arms } = m.c;
  const palette = palettes[style];
  if (!palette) return false;
  const burst = m.chamber?.burstAt;
  if (burst != null) {
    if (style === "Supernova") {
      const phase = (m.t - burst) / max(0.01, m.c.duration - burst);
      g.globalAlpha = max(0, 1 - phase);
      for (let j = 0; j < 520; j++) {
        const q = j * 2.39996 + (m.c.seed % 31);
        const d = ((j % 60) / 60) * 270 + phase * (140 + ((j * 73) % 320));
        disk(g, d * cos(q), d * sin(q), 1.8 + (j % 3), jewel[j % 6]);
      }
      g.globalAlpha = 1;
    }
    return true;
  }
  const instrument = tuned.has(style);
  const tips = m.bars.filter((o) => o.x === o.u && o.y === o.v);
  const hue = style === "Glass" ? "#aeedff" : "#ffc565";
  if (instrument) {
    for (let i = 0; i < arms; i++) {
      const q = (i * T) / arms + m.a;
      g.beginPath();
      g.arc(0, 0, 292, q, q + (0.84 * T) / arms);
      g.strokeStyle = i % 2 ? hue : "#75caff";
      g.lineWidth = 3;
      g.stroke();
    }
  }
  for (const b of m.bars) {
    if (b.x === b.u && b.y === b.v) continue;
    line(
      g,
      b.x,
      b.y,
      b.u,
      b.v,
      style === "Kalimba" ? "#cfd8f7" : "#ddedff6c",
      b.r * 1.2,
    );
  }
  const reach = tips.length ? hypot(tips[0].x, tips[0].y) : 0;
  if (style === "Singing bowl" && reach) ring(g, 0, 0, reach, hue + "7a", 2);
  if (style === "Kalimba") ring(g, 0, 0, 51, "#f6f5fe99", 3);
  tips.forEach(({ x, y, r }, i) => {
    const ink = palette[i % palette.length];
    if (instrument && style !== "Kalimba") {
      const next = tips[(i + 1) % tips.length];
      line(g, x, y, next.x, next.y, "#f1fbff68", 2);
    }
    if (style === "Marimba") {
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(y, x));
      g.lineCap = "round";
      line(g, 0, -14, 0, 14, "#c77d37", 18);
      for (const side of [-1, 1]) disk(g, 0, side * 9, 3, "#ffd488");
      g.restore();
    } else if (style === "Glass") {
      disk(g, x, y, 22, ink + "44");
      ring(g, x, y, 22, ink, 4);
    } else {
      disk(g, x, y, r + 8, ink + "4d");
      disk(g, x, y, r + 2, ink);
      disk(g, x, y, r * 0.55, "#ffffff");
    }
  });
  disk(g, 0, 0, style === "Kalimba" ? 18 : 6, "#445974");
  for (const hit of m.wakeHits) {
    const f = (m.t - hit.at) / 0.58;
    if (f < 0 || f >= 1) continue;
    const { x, y, angle, tip } = hit;
    g.globalAlpha = (1 - f) ** 2;
    if (style === "Smoke rings") {
      g.save();
      g.translate(x + 105 * f * cos(angle), y + 105 * f * sin(angle));
      g.rotate(angle);
      g.beginPath();
      g.ellipse(0, 0, 6 + 18 * f, 16 + 45 * f, 0, 0, T);
      g.strokeStyle = "#bcf6ff";
      g.lineWidth = 3;
      g.stroke();
      g.restore();
    } else if (style === "Frost") {
      for (let j = 0; j < 6; j++) {
        const a = angle + (j * T) / 6,
          d = 10 + 68 * f;
        line(g, x, y, x + d * cos(a), y + d * sin(a), "#bffaff", 2);
        for (const side of [-1, 1])
          line(
            g,
            x + d * 0.5 * cos(a),
            y + d * 0.5 * sin(a),
            x + d * 0.5 * cos(a) + d * 0.29 * cos(a + side),
            y + d * 0.5 * sin(a) + d * 0.29 * sin(a + side),
            "#ebffff",
            1.6,
          );
      }
    } else if (style === "Glow leak") {
      for (let j = 0; j < 5; j++)
        disk(
          g,
          x + f * 24 * cos(angle + j),
          y + f * (26 * sin(angle + j) - 60),
          8 + f * 14,
          "#caff6550",
        );
    } else if (instrument) {
      const pole = tips[tip];
      const px = pole?.x ?? x,
        py = pole?.y ?? y;
      disk(g, px, py, 32, "#fff5747f");
      ring(g, px, py, 18 + 65 * f, "#fff4c7", 2);
      if (style === "Singing bowl")
        ring(g, 0, 0, reach + f * 153, "#ffc455a0", 2);
    }
  }
  g.globalAlpha = 1;
  return true;
}
