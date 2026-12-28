import type { Machine } from "./machines";
import type { Segment } from "./drives";
import { T, cos, sin, line, disk, type Pen } from "./system";

// A red gate participates in contact resolution. Its dashed green counterpart
// is drawn from the same pose but leaves no segment in the collision list.
export function checkpoints(m: Machine, bar?: Segment, g?: Pen) {
  if (m.chamber?.released) return;
  const n = m.c.gate_count,
    spin = -0.32 * m.c.speed;
  for (let i = 0; i < n; i++) {
    const a = (T * i) / n - 0.32 * m.a,
      dx = cos(a),
      dy = sin(a);
    const open =
      n === 1
        ? Math.floor(m.t * 1.6) % 2 === 0
        : (Math.floor(m.t * 1.6) + i + m.c.seed) % n < Math.ceil(n / 2);
    if (bar && !open)
      bar(102 * dx, 102 * dy, 301 * dx, 301 * dy, 4, 2, 0, 0, spin);
    if (g) {
      const col =
        n === 1 ? (open ? "#fff4c9" : "#ffb939") : open ? "#55e5be" : "#ff6076";
      g.save();
      if (open) g.setLineDash([14, 11]);
      line(g, 102 * dx, 102 * dy, 301 * dx, 301 * dy, col, open ? 4 : 8);
      g.restore();
      disk(g, 102 * dx, 102 * dy, 6, col);
    }
  }
}
