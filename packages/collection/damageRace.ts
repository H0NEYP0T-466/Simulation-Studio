import type { World } from "../core";
import {
  System,
  type Marble,
  type Pen,
  dt,
  floor,
  min,
  max,
  abs,
  disk,
  hue,
  line,
  text,
} from "./system";

const rules = [
  "Fibonacci",
  "Double",
  "Square",
  "Triple",
  "Cube",
  "Factorial",
  "Prime square",
  "Combo",
];
const cap = 10_000_000;
function sequence(rule: string) {
  let previous = 0,
    current = 1,
    prime = 1;
  const values = [1];
  for (let n = 1; n <= 420; n++) {
    if (rule === "Fibonacci")
      [previous, current] = [current, min(cap, previous + current)];
    else if (rule === "Double") current *= 2;
    else if (rule === "Triple") current *= 3;
    else if (rule === "Square") current = (n + 1) ** 2;
    else if (rule === "Cube") current = (n + 1) ** 3;
    else if (rule === "Factorial") current *= n + 1;
    else if (rule === "Prime square") {
      for (;;) {
        prime++;
        let isPrime = true;
        for (let j = 2; j * j <= prime; j++)
          if (prime % j === 0) {
            isPrime = false;
            break;
          }
        if (isPrime) break;
      }
      current = prime * prime;
    } else current = n * (n % 4 === 0 ? 120 : 12);
    current = min(cap, Math.round(current));
    values.push(current);
    if (current === cap) break;
  }
  return values;
}
const height = 234,
  bar = 34,
  left = -290,
  top = [-264, 78];
const format = (n: number) => n.toLocaleString("en-US");
export class DamageRace extends System {
  hideBodies = true;
  rule: string;
  damage: number[];
  solo: Marble;
  initial: number[];
  lanes: { hp: number[]; hits: number; broken: number; flash: number }[];
  colors: string[];
  constructor(w: World) {
    super(w);
    const c = w.c;
    this.rule =
      c.damage_rule === "Seeded"
        ? rules[floor(w.rng() * rules.length)]
        : c.damage_rule;
    this.damage = sequence(this.rule);
    this.initial = [c.first_hp, c.second_hp, c.third_hp];
    this.lanes = [0, 1].map(() => ({
      hp: [...this.initial],
      hits: 0,
      broken: 0,
      flash: -1,
    }));
    const angle = 360 * w.rng();
    this.colors = [hue(angle), hue(angle + 165)];
    this.solo = { ...this.balls[0], id: c.count, trail: [] };
    // Normalize for the growth rates at the standard wall sizes. Exponential
    // damage needs fewer contacts than polynomial damage. Launch variation
    // then lets either lane win without changing the actual hit values.
    const pace: Record<string, number> = {
      Fibonacci: 0.735,
      Double: 0.6,
      Square: 0.81,
      Triple: 0.45,
      Cube: 0.84,
      Factorial: 0.33,
      "Prime square": 0.7,
      Combo: 1,
    };
    const speed = (3950 * c.speed) / c.duration;
    for (const b of [...this.balls, this.solo]) {
      const solo = b === this.solo;
      b.size = solo ? c.radius * 1.6 : c.radius * 0.74;
      b.x = solo ? 0 : (w.rng() - 0.5) * 530;
      b.y = top[+solo] + 30 + 65 * w.rng();
      b.vx = speed * (w.rng() - 0.5) * 1.8;
      b.vy =
        speed *
        (solo
          ? pace[this.rule] * (0.76 + 0.22 * w.rng())
          : 0.62 + 0.55 * w.rng()) *
        (w.rng() < 0.5 ? -1 : 1);
    }
  }
  get next() {
    return this.damage[min(this.lanes[1].hits, this.damage.length - 1)];
  }
  moveInLane(b: Marble, side: number) {
    const lane = this.lanes[side],
      r = b.size!,
      roof = top[side] + r,
      limit = top[side] + height - (3 - lane.broken) * bar - r;
    b.x += dt * b.vx;
    b.y += dt * b.vy;
    if (abs(b.x) > 290 - r) {
      b.x = Math.sign(b.x) * (2 * (290 - r) - abs(b.x));
      b.vx *= -1;
    }
    if (b.y < roof) {
      b.y = 2 * roof - b.y;
      b.vy *= -1;
    }
    if (b.y < limit) return;
    b.y = 2 * limit - b.y;
    b.vy *= -1;
    if (this.label || lane.broken === 3) return;
    const index = lane.broken;
    lane.hp[index] = max(
      0,
      lane.hp[index] - (side ? this.next : this.c.swarm_damage),
    );
    lane.hits++;
    lane.flash = this.t;
    const cleared = !lane.hp[index];
    if (cleared) lane.broken++;
    this.cue(b, side * 7 + index * 2, cleared);
  }
  step() {
    for (const b of this.balls) this.moveInLane(b, 0);
    this.moveInLane(this.solo, 1);
    if (this.label) return;
    const [a, b] = this.lanes;
    if (a.broken === 3 || b.broken === 3) {
      this.label =
        a.broken === b.broken
          ? "DRAW"
          : a.broken === 3
            ? "SWARM WINS"
            : this.rule.toUpperCase() + " WINS";
      this.w.finish(
        this.label,
        true,
        b.broken === 3 ? this.solo : this.balls[0],
      );
    } else if (this.w.closing) {
      const diff = a.hp.reduce((sum, h, i) => sum + h - b.hp[i], 0);
      this.label = !diff
        ? "DRAW AT TIME"
        : (diff < 0 ? "SWARM" : this.rule.toUpperCase()) + " LEADS AT TIME";
      this.w.finish(this.label, true, diff > 0 ? this.solo : this.balls[0]);
    }
  }
  paint(g: Pen) {
    g.save();
    for (const side of [0, 1]) {
      const lane = this.lanes[side],
        y = top[side],
        color = this.colors[side];
      g.fillStyle = "#0e1422";
      g.fillRect(left, y, 580, height);
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.strokeRect(left, y, 580, height);
      text(
        g,
        -134,
        y - 26,
        side ? this.rule.toUpperCase() + " BALL" : this.c.count + " BALLS",
        color,
        23,
      );
      text(
        g,
        160,
        y - 26,
        format(side ? this.next : this.c.swarm_damage) + " / HIT",
        "white",
        19,
      );
      for (let i = lane.broken; i < 3; i++) {
        const p = y + height - (3 - i) * bar;
        g.fillStyle = color;
        g.globalAlpha = 0.17;
        g.fillRect(left, p, 580, bar - 2);
        g.globalAlpha = 0.62;
        g.fillRect(left, p, (580 * lane.hp[i]) / this.initial[i], bar - 2);
        g.globalAlpha = 1;
        text(g, 0, p + bar / 2, format(lane.hp[i]), "white", 21);
        if (i === lane.broken && this.t - lane.flash < 0.035)
          line(g, left, p, 290, p, "white", 2);
      }
      for (let k = 0; k < 40; k++) {
        g.fillStyle = k % 2 ? "#596284" : "#f4f7ff";
        g.fillRect(left + k * 14.5, y + height, 15, 6);
      }
      for (const b of side ? [this.solo] : this.balls) {
        disk(g, b.x, b.y, b.size!, color);
        disk(
          g,
          b.x - b.size! * 0.28,
          b.y - b.size! * 0.28,
          b.size! * 0.24,
          "#ffffffc0",
        );
      }
    }
    text(g, 0, 6, this.label || "FIRST TO CLEAR ALL THREE", "#ffdc72", 24);
    g.restore();
  }
}
