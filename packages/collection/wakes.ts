import { drawOrchestra, instrumentBars } from "./orchestra";
import { impactRotor, impactHue } from "./impactWakes";
import { paddle } from "./paddles";
import type { Machine } from "./machines";
import type { Segment } from "./drives";
import type { Scene } from "../core";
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
  dt,
  type Marble,
  type Pen,
} from "./system";

export function wakeRotor(m: Machine, bar: Segment) {
  if (instrumentBars(m, bar)) return;
  const { c, a } = m,
    s = c.speed,
    polygon = c.rotor_pins === "Wake polygon",
    n = polygon ? max(3, c.arms) : c.arms,
    r =
      max(38, c.pin_distance || 115) *
      (polygon ? 1 - (0.72 * m.active) / c.count : 1);
  for (let i = 0; i < n; i++) {
    const q = a + (T * i) / n,
      x = r * cos(q),
      y = r * sin(q);
    if (polygon)
      bar(x, y, r * cos(q + T / n), r * sin(q + T / n), 4, 0, 0, 0, s);
    else {
      if (c.rotor_pins === "Wake spokes") {
        if (c.paddle !== "Original" && c.paddle !== "Straight") {
          paddle(c, bar, q, 0, r, c.wake_style === "Flux" ? 9 : 4, 0);
          continue;
        }
        if (c.wake_style === "Plankton") {
          const u = r * 0.55 * cos(q + 0.32),
            v = r * 0.55 * sin(q + 0.32);
          bar(0, 0, u, v, 4, 0, 0, 0, s);
          bar(u, v, x, y, 4, 0, 0, 0, s);
        } else bar(0, 0, x, y, c.wake_style === "Flux" ? 10 : 4, 0, 0, 0, s);
      }
      const size =
        c.rotor_pins === "Wake poles"
          ? 18
          : c.rotor_pins === "Wake rim"
            ? 7
            : 9;
      bar(x, y, x, y, size, 0, -s * y, s * x);
    }
  }
}
// Moving poles attract nearby marbles. The magnetic bar reverses the
// force at its opposite end. No force survives release of the rotor.
export function wakeForce(m: Machine, b: Marble) {
  const { c } = m;
  if (c.rotor_pins !== "Wake poles" && c.wake_style !== "Flux") return;
  for (const o of m.bars) {
    if (o.x !== o.u || o.y !== o.v) continue;
    const x = o.x - b.x,
      y = o.y - b.y,
      k =
        ((dt * c.pull * 1300) / (x * x + y * y + 3000)) *
        (c.wake_style === "Flux" && o.x * cos(m.a) + o.y * sin(m.a) < 0
          ? -1
          : 1);
    b.vx += x * k;
    b.vy += y * k;
  }
}
export function drawWakeRotor(m: Machine, g: Pen) {
  const { c, t, a } = m,
    style = c.wake_style;
  if (drawOrchestra(m, g) || impactRotor(m, g)) return;
  if (style === "Afterglow" && m.chamber?.burstAt != null) {
    const phase = min(
      1,
      max(0, (t - m.chamber.burstAt) / max(dt, c.duration - m.chamber.burstAt)),
    );
    const reach = 130 + 150 * phase;
    for (let j = 0; j < 20; j++) {
      const q = (T * j) / 20;
      line(g, 0, 0, reach * cos(q), reach * sin(q), "#81eea250", 1.8);
    }
    for (let j = 1; j <= 6; j++) ring(g, 0, 0, (reach * j) / 6, "#a3ffbf7a", 2);
    return;
  }
  if (!m.bars.length) return;
  if (style === "Spectrum" || style === "Afterglow") {
    const tips = m.bars.filter((o) => o.x === o.u && o.y === o.v);
    tips.forEach(({ x, y }, i) => {
      const tip = tips[(i + 1) % tips.length];
      line(g, x, y, tip.x, tip.y, "#cfecff92", 2);
      const angle = Math.atan2(y, x);
      if (style === "Spectrum") {
        // Clip each color to the actual radius where its ray hits the rim.
        const colors = [
          "#ff5267",
          "#ff942a",
          "#ffea58",
          "#4de484",
          "#50ddff",
          "#986fff",
          "#fc68ff",
        ];
        for (const [j, ink] of colors.entries()) {
          const q = angle + (j - 3) * 0.076 + 0.16 * sin(t * 2),
            dx = cos(q),
            dy = sin(q);
          const dot = x * dx + y * dy;
          const reach = Math.sqrt(dot * dot + 284 ** 2 - x * x - y * y) - dot;
          const u = x + reach * dx,
            v = y + reach * dy;
          line(g, x, y, u, v, ink + "3c", 11);
          line(g, x, y, u, v, ink, 2.5);
        }
      } else {
        const radius = hypot(x, y);
        for (let j = 0; j < 18; j++) {
          const f = 1 - j / 18,
            q = angle - j * 0.054;
          disk(g, radius * cos(q), radius * sin(q), 15 * f, "#c5ffff23");
        }
      }
    });
  }
  if (style === "Lattice") {
    for (let j = -6; j <= 6; j++) {
      const x = j * 44,
        h = Math.sqrt(282 ** 2 - x * x);
      const u = 0.5 + 0.5 * sin(j * 0.69 - 4 * t);
      for (const side of [-1, 1]) {
        const vertical = side === 1;
        const glow = vertical ? u : 1 - u;
        const ink = vertical ? "#45ddff" : "#ff81c8";
        for (const [color, width] of [
          [ink + "56", 6 + glow * 6],
          ["#ffffff", 1 + 3 * glow],
        ] as const) {
          if (vertical) line(g, x, -h, x, h, color, width);
          else line(g, -h, x, h, x, color, width);
        }
      }
      for (let k = -6; k <= 6; k++) {
        const y = k * 44;
        if (hypot(x, y) < 276)
          disk(
            g,
            x,
            y,
            2 + 4 * max(0, cos(k * 0.71 + j * 0.53 - 5 * t)),
            "#fff8d4",
          );
      }
    }
  }
  if (style === "Flux") {
    for (let x = -260; x <= 260; x += 20)
      for (let y = -260; y <= 260; y += 20) {
        const r = hypot(x, y);
        if (r > 277) continue;
        const q = 2 * Math.atan2(y, x) - a,
          u = 5 * cos(q),
          v = 5 * sin(q);
        line(g, x - u, y - v, x + u, y + v, "#87edff95", 2);
      }
  }
  if (style === "Vapor" || style === "Corona") {
    const lights = m.bars.filter((o) => o.x === o.u && o.y === o.v);
    lights.forEach((o, i) => {
      const next = lights[(i + 1) % lights.length];
      line(
        g,
        o.x,
        o.y,
        next.x,
        next.y,
        style === "Corona" ? "#ffad4188" : "#fafaff88",
        2,
      );
    });
    if (style === "Vapor") {
      for (let j = 0; j < 36; j++)
        disk(g, 282 * cos((T * j) / 36), 282 * sin((T * j) / 36), 2, "#ffdc8c");
    } else {
      // Limit each marble to one short arc near a pole.
      for (const b of m.balls) {
        if (b.hidden) continue;
        const pole = lights.find((o) => hypot(o.x - b.x, o.y - b.y) < 88);
        if (!pole) continue;
        g.beginPath();
        g.moveTo(b.x, b.y);
        g.quadraticCurveTo(
          (pole.x + b.x) / 2 + 24 * sin(b.id + t * 4),
          (pole.y + b.y) / 2 - 30,
          pole.x,
          pole.y,
        );
        g.strokeStyle = "#ff883486";
        g.lineWidth = 2;
        g.stroke();
      }
    }
  }
  if (style === "Laser") {
    // Equal angular steps between wall contacts preserve the incident angle.
    for (let i = 0; i < 3; i++) {
      const step = 2.25 + 0.55 * sin(t * 0.72 + i * 2),
        start = (i * T) / 3 + a * 0.13;
      for (let j = 0; j < 8; j++) {
        const q = start + j * step;
        line(
          g,
          284 * cos(q),
          284 * sin(q),
          284 * cos(q + step),
          284 * sin(q + step),
          ["#ff537999", "#59ffd599", "#e6faff99"][i],
          2,
        );
      }
    }
  }
  if (style === "Aurora") {
    for (let i = -34; i <= 34; i++) {
      const x = i * 8,
        h = Math.sqrt(280 ** 2 - x * x);
      for (let j = -1; j <= 1; j++) {
        const y = h * (0.45 * j + 0.23 * sin(x * 0.022 + t + j));
        line(
          g,
          x,
          y - 0.22 * h,
          x,
          y + 0.22 * h,
          j ? "#64ffdc29" : "#ff7ec73b",
          9,
        );
      }
    }
  }
  if (style === "Ripples")
    for (let j = -10; j <= 10; j++) {
      const d = j * 26,
        h = Math.sqrt(278 * 278 - d * d);
      line(g, d, -h, d, h, "#b095ff22", 1);
      line(g, -h, d, h, d, "#b095ff22", 1);
    }
  const color =
    {
      Gold: "#ffc340",
      Coral: "#ff4850",
      Ice: "#75ddff",
      Mint: "#47ffde",
      Violet: "#ee83ff",
      Palette: "#ffed94",
    }[c.paddle_color] ?? "#ffed94";
  for (const [i, o] of m.bars.entries()) {
    const { x, y, u, v, r } = o,
      hue =
        style === "Flux" &&
        x * cos(a) + y * sin(a) + u * cos(a) + v * sin(a) < 0
          ? "#398aff"
          : color;
    if (x === u && y === v) {
      if (style === "Ripples")
        for (let j = 0; j < 3; j++) {
          const f = (t * 0.84 + j / 3) % 1;
          g.globalAlpha = (1 - f) * 0.7;
          ring(g, x, y, f * 137, hue, 2);
        }
      g.globalAlpha = 1;
      if (style === "Stardust")
        for (let j = 0; j < 4; j++) {
          const q = (j * T) / 8 + t,
            dx = 30 * cos(q),
            dy = 30 * sin(q);
          line(g, x - dx, y - dy, x + dx, y + dy, hue, 2);
        }
      disk(g, x, y, r + 6, hue + "45");
      disk(g, x, y, r, hue);
      disk(g, x, y, r * 0.5, "#ffffff");
    } else {
      line(g, x, y, u, v, hue, r * 2);
      line(g, x, y, u, v, "#ffffffaa", 2);
    }
    if (style === "Stardust")
      for (let j = 1; j <= 42; j++) {
        const q = i + j * 2.4 + t * 0.05,
          d = 278 * Math.sqrt(j / 42);
        disk(g, d * cos(q), d * sin(q), 1.5 + sin(3 * t + j), "#dddeff88");
      }
  }
}
export function drawWake(
  g: Pen,
  b: Marble,
  c: Scene,
  p: string[],
  time: number,
) {
  const r = b.size ?? c.radius,
    style = c.wake_style,
    colors =
      style === "Afterglow"
        ? ["#baec70", "#7effbc", "#71d2a5", "#ab8cec"]
        : style === "Cavitation"
          ? ["#34daff", "#b7efee", "#8853db", "#36dbbe"]
          : style === "Corona" || style === "Embers"
            ? [
                "#ffb52b",
                "#ff6531",
                "#fff391",
                style === "Corona" ? "#4ac8ff" : "#ff3836",
              ]
            : style === "Ink" || style === "Cosmic"
              ? ["#85fffd", "#7265ff", "#27baff", "#dafaff"]
              : style === "Splash"
                ? ["#81cfff", "#52edec", "#d0ecff", "#6781e9"]
                : style === "Sparks"
                  ? ["#ff8b29", "#ff4a61", "#ffe850", "#ffdca1"]
                  : ["Prism", "Phosphor", "Spectrum", "Lattice"].includes(style)
                    ? ["#ff496f", "#ffc83c", "#30eb93", "#33ceff", "#dc51ff"]
                    : p;
  const hue = impactHue(style, b) ?? colors[b.id % colors.length],
    tail = b.trail,
    limit = min(tail.length, 10);
  if (style === "Cavitation" && b.ready && b.ready > time && !b.hidden) {
    const phase = min(1, (b.ready - time) * 1.5);
    ring(g, b.x, b.y, r * (1.6 + 0.6 * phase), "#a2ffffca", 2);
    if (phase > 0.85) {
      disk(g, b.x, b.y, 2 * r, "#deffff35");
      disk(g, b.x, b.y, 1.5 * r, "#ffffffaa");
    }
  }
  for (let j = 0; j < limit; j++) {
    const pt = tail[tail.length - 1 - j],
      prev = tail[tail.length - j] || b,
      f = 1 - j / limit;
    const q = 4 * b.id + j * 2.4 + Math.floor(time * 25);
    g.globalAlpha = 0.72 * f;
    switch (style) {
      case "Thermal":
      case "Glow leak":
        disk(g, pt.x, pt.y, r * (1.6 - f * 0.4), hue + "66");
        break;
      case "Supernova":
      case "Glass":
      case "Frost":
        line(g, pt.x, pt.y, prev.x, prev.y, hue, f * 3);
        break;
      case "Afterglow":
        line(g, pt.x, pt.y, prev.x, prev.y, hue + "51", 1.8 * r * f);
        disk(g, pt.x, pt.y, r * f, "#afffcc33");
        break;
      case "Vapor":
        line(g, pt.x, pt.y, prev.x, prev.y, "#deefff", f * 5);
        if (j % 3 === 0)
          disk(g, pt.x + 3 * sin(q), pt.y + 3 * cos(q), 2 * f, "#ffffff");
        break;
      case "Ink":
        disk(
          g,
          pt.x + 1.6 * j * sin(q * 0.1),
          pt.y + 1.6 * j * cos(q * 0.1),
          r + j * 1.7,
          hue + "55",
        );
        break;
      case "Cosmic":
        if (j === 0 && sin(time * 9 + b.id * 2) > 0.75)
          for (let k = 0; k < 5; k++) {
            const angle = (k * T) / 5 + b.id + time;
            line(
              g,
              b.x,
              b.y,
              b.x + cos(angle) * 24,
              b.y + sin(angle) * 24,
              "#97eaff",
              2,
            );
          }
        break;
      case "Embers":
        disk(g, pt.x + j * 1.5 * sin(q), pt.y - 4 * j, 3 * f, "#ffdc56");
        break;
      case "Pixels":
        g.fillStyle = hue;
        g.fillRect(
          Math.round(pt.x / 7) * 7,
          Math.round(pt.y / 7) * 7,
          7 * f,
          7 * f,
        );
        break;
      case "Aurora":
        line(
          g,
          pt.x,
          pt.y,
          prev.x,
          prev.y,
          j % 2 ? "#71ffde" : "#fc7acd",
          r * f,
        );
        break;
      case "Splash":
        if (j % 4 === 0 && b.id % 3 === 0)
          ring(g, pt.x, pt.y, 5 + 4 * j, "#80dfff", 2);
        break;
      case "Arcs":
        if (j < 4 && b.id % 3 === 0) {
          const x = (pt.x + prev.x) * 0.5 + 7 * sin(q),
            y = (pt.y + prev.y) * 0.5 + 7 * cos(q);
          line(g, pt.x, pt.y, x, y, "#ffffff", 1.8);
          line(g, x, y, prev.x, prev.y, hue, 2);
        }
        break;
      case "Smoke":
        if (j % 2 === 0) ring(g, pt.x, pt.y, r * (2 - f), hue + "80", 1.6);
        break;
      case "Prism":
        for (let k = -1; k <= 1; k++)
          line(
            g,
            pt.x + k * 3,
            pt.y,
            prev.x + k * 3,
            prev.y,
            ["#ff345a", "#ffee62", "#4eefff"][k + 1],
            2.5 * f,
          );
        break;
      case "Sparks":
      case "Plankton":
      case "Stardust": {
        const x = pt.x + j * 2 * sin(q),
          y = pt.y + j * 2 * cos(q);
        if (style === "Sparks")
          line(g, x, y, x + 8 * sin(q), y + 8 * cos(q), "#ffd256", 2 * f);
        else disk(g, x, y, 3 * f, style === "Plankton" ? "#25ffcc" : "#fff4c4");
        break;
      }
      case "Phosphor":
      case "Plasma":
        line(g, pt.x, pt.y, prev.x, prev.y, hue, 1.3 * f * r);
        line(g, pt.x, pt.y, prev.x, prev.y, "#ffffff", 2 * f);
        break;
    }
  }
  g.globalAlpha = 1;
  disk(g, b.x, b.y, r, hue);
  disk(g, b.x + 0.12 * r, b.y + 0.18 * r, r * 0.8, "#08093142");
  disk(g, b.x - 0.28 * r, b.y - 0.33 * r, r * 0.25, "#ffffffcf");
}
