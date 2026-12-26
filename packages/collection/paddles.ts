import type { Scene } from "../core";
import type { Segment } from "./drives";
import { cos, sin, PI } from "./system";

const shapes = [
  "Straight",
  "Elbow",
  "Whirl",
  "Hook",
  "Ripple",
  "Fork",
] as const;
export function paddleProfile(c: Scene) {
  return c.paddle === "Seeded" ? shapes[c.seed % shapes.length] : c.paddle;
}

// Emit the very same moving capsules used for rendering and collision response.
// Keep each machine's hub, color, contact policy and release behavior.
export function paddle(
  c: Scene,
  bar: Segment,
  head: number,
  root: number,
  tip: number,
  radius: number,
  index: number,
) {
  const shape = paddleProfile(c);
  const bend = 0.55 + 0.55 * c.bend;
  const point = (u: number, angle: number) => {
    const r = root + (tip - root) * u;
    return { x: r * cos(head + angle), y: r * sin(head + angle) };
  };
  function link(from: ReturnType<typeof point>, to: ReturnType<typeof point>) {
    bar(from.x, from.y, to.x, to.y, radius, index, 0, 0, c.speed);
  }
  const start = point(0, 0);
  if (shape === "Split") {
    link(start, point(0.39, 0));
    link(point(0.66, 0), point(1, 0));
    return;
  }
  if (shape === "Straight") {
    link(start, point(1, 0));
    return;
  }
  if (shape === "Elbow" || shape === "Fork") {
    const joint = point(0.54, 0);
    link(start, joint);
    if (shape === "Fork") {
      for (const side of [-1, 1])
        link(joint, point(1, side * Math.min(0.24 * bend, 2.2 / c.arms)));
    } else link(joint, point(1, 0.52 * bend));
    return;
  }
  let prev = start;
  for (let j = 1; j <= 10; j++) {
    const u = j / 10;
    const angle =
      shape === "Whirl"
        ? bend * u
        : shape === "Hook"
          ? bend * u ** 4
          : 0.18 * bend * sin(2 * PI * u);
    const next = point(u, angle);
    link(prev, next);
    prev = next;
  }
}
