import {
  type Marble,
  type Pen,
  type System,
  T,
  PI,
  cos,
  sin,
  line,
  disk,
  ring,
  text,
} from "./system";
import { flagImage } from "../flags";
import { teamName } from "../variation";
export function orientation(n: number, degrees: number) {
  return (n === 4 ? PI / 4 : PI / 2) - (degrees * PI) / 180;
}
export function endpoint(n: number, angle: number, degrees = 0) {
  const step = T / Math.max(n, 3);
  const off =
    ((((angle + orientation(n, degrees)) % step) + step) % step) - step / 2;
  const r = n < 3 ? 300 : (300 * cos(step / 2)) / cos(off);
  return [r * cos(angle), r * sin(angle)];
}
export function rebound(s: System, b: Marble) {
  const n = s.c.arena_sides;
  if (n < 3) return s.contain(b, 300);
  const apothem = 300 * cos(PI / n) - s.c.radius;
  let hit = false;
  for (let j = 0; j < n; j++) {
    const a = ((j + 0.5) * T) / n - orientation(n, s.c.arena_turn),
      x = cos(a),
      y = sin(a);
    const excess = b.x * x + b.y * y - apothem;
    if (excess > 0) {
      b.x -= excess * x;
      b.y -= excess * y;
      hit = s.bounce(b, -x, -y) || hit;
    }
  }
  return hit;
}
function badge(
  g: Pen,
  x: number,
  y: number,
  code: string,
  r: number,
  color: string,
) {
  disk(g, x, y, r + 2, color);
  if (code.includes(" ")) {
    disk(g, x, y, r, "#141932");
    text(g, x, y, code.split(" ")[1], "white", r * 1.4);
    return;
  }
  const img = flagImage(code);
  if (img) {
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, T);
    g.clip();
    g.drawImage(img, x - r * 1.34, y - r, r * 2.68, r * 2);
    g.restore();
  } else text(g, x, y, code.toUpperCase(), "white", r);
}
export function paintTeams(
  g: Pen,
  s: System,
  teams: string[],
  lives: number[],
  anchors: number[][],
) {
  const n = s.c.arena_sides;
  g.save();
  g.scale(0.87, 0.87);
  g.translate(0, -50);
  if (n < 3) ring(g, 0, 0, 300, "#effaff", 4);
  else
    for (let i = 0; i < n; i++) {
      const a = (T * i) / n - orientation(n, s.c.arena_turn),
        b = a + T / n;
      line(
        g,
        300 * cos(a),
        300 * sin(a),
        300 * cos(b),
        300 * sin(b),
        "#effaff",
        4,
      );
    }
  const color = (i: number) => "hsl(" + ((137 * i + 148) % 360) + " 95% 64%)";
  for (const b of s.balls) {
    if (b.hidden) continue;
    for (const angle of anchors[b.id]) {
      const [x, y] = endpoint(n, angle, s.c.arena_turn);
      line(g, b.x, b.y, x, y, color(b.id), 2);
      disk(g, x, y, 3, color(b.id));
    }
  }
  for (const b of s.balls) {
    const i = b.id,
      code = teams[i];
    if (!b.hidden) badge(g, b.x, b.y, code, s.c.radius, color(i));
    const x = ((i % 3) - 1) * 207,
      y = 336 + Math.floor(i / 3) * 43;
    g.globalAlpha = b.hidden ? 0.28 : 1;
    badge(g, x - 75, y, code, 15, color(i));
    const name = teamName(code);
    text(
      g,
      x + 12,
      y - 5,
      name.length > 13 ? code.toUpperCase() : name,
      "white",
      17,
    );
    line(g, x - 53, y + 10, x + 82, y + 10, "#364252", 5);
    if (lives[i])
      line(
        g,
        x - 53,
        y + 10,
        x - 53 + (135 * lives[i]) / s.c.arms,
        y + 10,
        color(i),
        5,
      );
    g.globalAlpha = 1;
  }
  const { result, winner } = s.w;
  if (result) {
    const elapsed = s.t - result.at;
    disk(g, 0, 0, 235, "#0b1024ed");
    if (winner !== undefined) {
      const code = teams[winner];
      badge(g, 0, -54, code, 85, color(winner));
      text(
        g,
        0,
        85,
        teamName(code).toUpperCase(),
        "white",
        Math.min(36, 640 / teamName(code).length),
      );
      text(g, 0, 132, "WINNER", color(winner), 28);
      for (let j = 0; j < 64; j++) {
        const x = 260 * sin(j * 13 + s.c.seed + elapsed * 0.4);
        const y = ((elapsed * (90 + (j % 7) * 18) + j * 113) % 520) - 260;
        if (x * x + y * y > 190 ** 2)
          line(g, x, y, x + 6 * cos(j + elapsed * 5), y + 7, color(j), 5);
      }
    } else text(g, 0, 0, result.label, "white", 27);
  }
  g.restore();
}
