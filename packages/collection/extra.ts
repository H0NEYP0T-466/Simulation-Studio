import type { Machine } from "./machines";
import type { Segment } from "./drives";
import {
  type Pen,
  T,
  cos,
  sin,
  min,
  max,
  hypot,
  disk,
  line,
  ring,
} from "./system";

export function extra(m: Machine, bar: Segment) {
  const { kind: k, c, a } = m;
  const n = c.arms,
    s = c.speed;
  if (k === "curl_iris") {
    if (m.chamber?.burstAt != null) return true;
    // Each leaf rotates about a pivot carried around the drum. Split the
    // bowed profile into rigid segments, all with the same angular velocity.
    const carrier = s * 0.53,
      swing = 0.55 * (1 + cos(2 * a)),
      hinge = -1.1 * s * sin(2 * a);
    for (let i = 0; i < n; i++) {
      const t = a * 0.53 + (i * T) / n,
        px = 221 * cos(t),
        py = 221 * sin(t);
      let x = px,
        y = py;
      for (let j = 1; j <= 8; j++) {
        const f = j / 8,
          theta = t + swing + c.bend * (f - 0.5) * 0.66;
        const u = x - (c.stroke / 8) * cos(theta),
          v = y - (c.stroke / 8) * sin(theta);
        bar(x, y, u, v, 4, i, py * hinge, -px * hinge, carrier + hinge);
        x = u;
        y = v;
      }
    }
  } else if (k === "tri_rotor" || k === "twin_cams" || k === "clover_cam") {
    const hubs = k === "tri_rotor" ? 3 : k === "twin_cams" ? 2 : 1;
    if (m.rounded) m.bin = { width: m.edge, height: m.edge };
    for (let i = 0; i < hubs; i++) {
      const x =
          hubs === 3 ? [0, -123, 123][i] : hubs === 2 ? (i ? 124 : -124) : 0,
        y = hubs === 3 ? (i ? 77 : -135) : 0,
        direction = i ? 1 : -1,
        spin = direction * s,
        length =
          hubs === 3
            ? min(116, c.stroke)
            : hubs === 2
              ? 36 + c.stroke * 0.21
              : 60 + c.stroke * 0.32,
        r = hubs === 3 ? 6 : hubs === 2 ? 53 : 82;
      for (let j = 0; j < n; j++) {
        const t = a * direction + ((j + (i ? 0.5 : 0)) * T) / n;
        bar(
          x,
          y,
          x + length * cos(t),
          y + length * sin(t),
          r,
          i,
          y * spin,
          -x * spin,
          spin,
        );
      }
      if (hubs === 3) bar(x, y, x, y, 16, i);
    }
  } else if (k === "sickle") {
    let u = 0,
      v = 0;
    for (let i = 1; i <= 15; i++) {
      const t = i / 15,
        angle = a + c.bend * t,
        x = t * 237 * cos(angle),
        y = t * 237 * sin(angle);
      bar(u, v, x, y, 12 - 7 * t, 1, 0, 0, s);
      u = x;
      v = y;
    }
    bar(0, 0, -64 * cos(a), -64 * sin(a), 8, 1, 0, 0, s);
    bar(0, 0, 0, 0, 32, 0);
  } else if (k === "petal_drive") {
    for (let i = 0; i < n; i++) {
      const t = a + (T * i) / n;
      bar(
        74 * cos(t),
        74 * sin(t),
        c.stroke * cos(t),
        c.stroke * sin(t),
        min(40, 206 / n),
        i,
        0,
        0,
        s,
      );
    }
    bar(0, 0, 0, 0, 77);
  } else if (k === "four_bar") {
    // Circle intersection closes the coupler between crank and rocker.
    const crank = 30 + c.stroke * 0.1;
    const point = (t: number) => {
      const x = -65 + crank * cos(t),
        y = 50 + crank * sin(t),
        dx = 65 - x,
        dy = 50 - y;
      const d = hypot(dx, dy),
        h = Math.sqrt(max(0, 158 ** 2 - (d * d) / 4)) / d;
      return [x, y, x + dx / 2 - dy * h, y + dy / 2 + dx * h];
    };
    const [x, y, u, v] = point(a),
      [x2, y2, u2, v2] = point(a + 0.001 * s);
    const omega =
      (((u - x) * (v2 - y2) - (v - y) * (u2 - x2)) * 1000) / 158 ** 2;
    const rocker =
      (((u - 65) * (v2 - v) - (v - 50) * (u2 - u)) * 1000) / 158 ** 2;
    bar(-65, 50, x, y, 12, 0, 50 * s, 65 * s, s);
    bar(65, 50, u, v, 11, 2, 50 * rocker, -65 * rocker, rocker);
    bar(
      x,
      y,
      u + (u - x) * 0.26,
      v + (v - y) * 0.26,
      12,
      1,
      (x2 - x) * 1000 + omega * y,
      (y2 - y) * 1000 - omega * x,
      omega,
    );
  } else if (k === "polygon_lock") {
    const r = 183,
      d = T / n;
    for (let i = 0; i < n; i++) {
      const t = a + i * d;
      const g = c.gap * 0.002;
      bar(
        r * cos(t + g),
        r * sin(t + g),
        r * cos(t + d - g),
        r * sin(t + d - g),
        14,
        i,
        0,
        0,
        s,
      );
      bar(
        45 * cos(-a + i * d),
        45 * sin(-a + i * d),
        96 * cos(-a + i * d),
        96 * sin(-a + i * d),
        6,
        i,
        0,
        0,
        -s,
      );
    }
    bar(0, 0, 0, 0, 46);
  } else return false;
  return true;
}

export function drawExtra(m: Machine, g: Pen, p: string[]) {
  if (m.kind === "curl_iris" && m.bars.length) {
    ring(g, 0, 0, 221, "#86b8cc55", 2);
    for (let j = 0; j < m.bars.length; j += 8) {
      const { x, y } = m.bars[j];
      disk(g, x, y, 11, p[0]);
    }
  }
  if (m.rounded && m.chamber?.burstAt == null) {
    const e = m.edge;
    g.beginPath();
    g.roundRect(-e, -e, e * 2, e * 2, 128);
    g.strokeStyle = p[0];
    g.lineWidth = 5;
    g.stroke();
  }
  if (m.kind === "twin_cams" || m.kind === "clover_cam") {
    g.save();
    g.lineCap = "round";
    for (const width of [6, 0])
      for (const b of m.bars)
        line(
          g,
          b.x,
          b.y,
          b.u,
          b.v,
          width ? p[b.index] : "#18293c",
          2 * b.r + width,
        );
    for (const b of m.bars) {
      disk(g, b.u, b.v, 4, p[b.index]);
      disk(g, b.x, b.y, 11, p[b.index]);
      ring(g, b.x, b.y, 18, "#adc7df", 2);
    }
    g.restore();
  }
  if (m.kind === "four_bar") {
    line(g, -65, 50, 65, 50, "#465168", 10);
    for (const b of m.bars) {
      disk(g, b.x, b.y, 20, "#18263e");
      ring(g, b.x, b.y, 20, p[0], 4);
    }
  }
}
