import type { Machine } from "./machines";
import { disk, type Pen } from "./system";

// Axial hex coordinates. Each successive shell has six more sites.
const spacing = 18;
const sites = [{ x: 0, y: 0, layer: 0 }];
for (let layer = 1; layer <= 5; layer++) {
  let q = layer,
    r = 0;
  for (const [dq, dr] of [
    [-1, 1],
    [-1, 0],
    [0, -1],
    [1, -1],
    [1, 0],
    [0, 1],
  ]) {
    for (let i = 0; i < layer; i++) {
      sites.push({
        x: spacing * (q + r / 2),
        y: (spacing * Math.sqrt(3) * r) / 2,
        layer,
      });
      q += dq;
      r += dr;
    }
  }
}
export function latticeSize(m: Machine) {
  const start = m.chamber?.initial ?? m.active;
  const splits = Math.max(0, m.active - start);
  return (
    7 +
    Math.floor(((sites.length - 7) * splits) / Math.max(1, m.c.count - start))
  );
}
// An equal-area circular contact boundary grows with the occupied sites.
export function latticeRadius(m: Machine) {
  return spacing * Math.sqrt((latticeSize(m) * Math.sqrt(3)) / (2 * Math.PI));
}
export function drawLattice(m: Machine, g: Pen) {
  g.save();
  g.rotate(m.a);
  for (let i = 0; i < latticeSize(m); i++) {
    const { x, y, layer } = sites[i];
    disk(g, x, y, 9, "#072b3c");
    disk(
      g,
      x,
      y,
      8.4,
      layer === 0 ? "#ffd440" : "hsl(" + (202 - 10 * layer) + " 84% 53%)",
    );
    disk(g, x - 2, y - 2, 2.5, "#efffffaa");
  }
  g.restore();
}
