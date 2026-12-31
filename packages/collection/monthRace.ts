import type { World } from "../core";
import {
  System,
  type Pen,
  disk,
  line,
  text,
  floor,
  min,
  max,
  sin,
} from "./system";
import { polygon } from "./inkScene";

const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
const colors = [
  "#ff818b",
  "#ffae59",
  "#ffed7e",
  "#aaf06a",
  "#4de5af",
  "#5be2ff",
  "#89abff",
  "#c4a2ff",
  "#ff99df",
  "#f4f6ff",
  "#ffce9f",
  "#62fff2",
];
const courses: Record<string, string[]> = {
  "Grand Prix": ["#1c3049", "#382449"],
  Stadium: ["#883d32", "#5b2c40"],
  Drill: ["#594137", "#aa4d28"],
  Ocean: ["#144868", "#082744"],
  Rocket: ["#171f40", "#373560"],
  Downhill: ["#486985", "#254760"],
  Buggy: ["#78502e", "#54321c"],
  Penguin: ["#36577b", "#172e4b"],
  Bike: ["#33384e", "#1a1931"],
  Meteor: ["#351e50", "#984129"],
};
const ink = "#081223";
function pill(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  g.fill();
}
export class MonthRace extends System {
  hideBodies = true;
  style: string;
  boosts: number[] = [];
  lanes = months.map(() => [0]);
  distance = months.map(() => 0);
  ranking: number[] = [];
  stalls: number[] = [];
  leader = 0;
  stage = -1;
  target: number;
  constructor(w: World) {
    super(w);
    const keys = Object.keys(courses);
    this.style =
      this.c.sprint_style === "Seeded"
        ? keys[floor(w.rng() * keys.length)]
        : this.c.sprint_style;
    // Integrate per-stage velocities once. Scale the common finish distance to
    // the slowest lane's travel budget so the podium fits the chosen duration.
    let last = -1;
    for (let n = 0; n < this.c.sprint_boosts; n++) {
      const boost = (last + 1 + floor(w.rng() * (last < 0 ? 12 : 11))) % 12;
      this.boosts.push(boost);
      last = boost;
      // A jam or an overheat costs one lane most of this segment.
      const stalled = this.c.sprint_hazards
        ? (boost + 1 + floor(w.rng() * 11)) % 12
        : -1;
      this.stalls.push(stalled);
      this.lanes.forEach((lane, i) =>
        lane.push(
          lane[n] +
            (0.52 + 0.86 * w.rng() + (i === boost ? 0.94 : 0)) *
              (i === stalled ? 0.14 : 1),
        ),
      );
    }
    this.target = min(...this.lanes.map((l) => l.at(-1)!));
  }
  get phase() {
    // Keep the countdown and podium readable even at the speed extremes.
    const raceDuration = 0.74 - (this.c.speed - 1.8) * 0.05;
    return min(1, max(0, (this.progress - 0.07) / raceDuration));
  }
  step() {
    if (this.stage === this.boosts.length || this.progress < 0.07) return;
    const p = this.phase * this.boosts.length,
      n = min(this.boosts.length - 1, floor(p));
    if (n !== this.stage) {
      this.stage = n;
      this.cue(this.balls[this.boosts[n]] ?? this.balls[0], this.boosts[n]);
    }
    const passed: { id: number; time: number }[] = [];
    this.lanes.forEach((l, i) => {
      const speed = l[n + 1] - l[n];
      const d = this.phase === 1 ? l[n + 1] : l[n] + speed * (p - n);
      this.distance[i] = min(1, d / this.target);
      if (d >= this.target && !this.ranking.includes(i))
        passed.push({ id: i, time: (this.target - l[n]) / speed });
      const b = this.balls[i];
      if (b) {
        b.x = (i - 5.5) * 50;
        b.y = -222 + 452 * this.distance[i];
      }
    });
    for (const { id } of passed.sort((a, b) => a.time - b.time)) {
      this.ranking.push(id);
      this.cue(this.balls[id] ?? this.balls[0], 18 - this.ranking.length, true);
    }
    this.w.score = this.ranking.length;
    this.leader =
      this.ranking[0] ?? this.distance.indexOf(max(...this.distance));
    if (this.ranking.length === 12) {
      this.stage = this.boosts.length;
      this.w.winner = this.leader;
      this.w.finish(
        months[this.leader] + " WINS",
        true,
        this.balls[this.leader] ?? this.balls[0],
      );
    }
  }
  racer(g: Pen, i: number) {
    const k = this.style,
      c = colors[i],
      b = this.stage >= 0 && this.boosts[this.stage] === i,
      scale = min(1.16, 0.65 + 0.028 * this.c.radius),
      t = this.a;
    g.save();
    g.translate((i - 5.5) * 50, -222 + 452 * this.distance[i]);
    g.save();
    g.scale(scale, scale);
    if (b)
      for (const s of [-1, 1])
        line(g, 6 * s, -12, 7 * s, -38 + sin(t * 19) * 4, "#ffdc64", 4);
    if (k === "Grand Prix" || k === "Buggy") {
      for (const s of [-1, 1])
        for (const j of [-1, 1])
          pill(g, 14 * s, 10 * j, k === "Buggy" ? 10 : 7, 14, ink);
      pill(g, 0, 0, 27, 42, c);
      pill(g, 0, -8, 21, 7, ink);
      pill(g, 0, 5, 23, 9, ink);
      for (const s of [-1, 1]) disk(g, s * 6, 15, 3, "white");
    } else if (k === "Stadium" || k === "Bike") {
      if (k === "Bike") pill(g, 0, 0, 12, 46, ink);
      for (const s of [-1, 1]) {
        const d = k === "Bike" ? 0 : sin(10 * t + i) * 12 * s;
        line(g, 4 * s, 0, 14 * s, d, "#ffcfac", 6);
        line(g, 3 * s, -3, 5 * s, -15 - d / 2, "white", 5);
      }
      pill(g, 0, 0, 18, 30, c);
      disk(g, 0, 7, 7, ink);
    } else if (k === "Drill") {
      polygon(g, "white", -13, 9, 13, 9, 0, 25);
      for (let j = 0; j < 3; j++)
        line(
          g,
          -11 + 3 * j,
          11 + j * 4,
          10 - 3 * j,
          10 + j * 4 + sin(t * 10) * 2,
          ink,
          2,
        );
      pill(g, 0, -3, 27, 33, c);
      pill(g, 0, -4, 21, 6, ink);
    } else if (k === "Meteor") {
      polygon(g, "#ffbe55", -15, 4, 0, -27 + 4 * sin(t * 11), 15, 4);
      disk(g, 0, 6, 15, c);
      disk(g, -5, 4, 5, ink);
      disk(g, 5, 10, 3, ink);
    } else if (k === "Penguin" || k === "Downhill") {
      for (const s of [-1, 1]) pill(g, 13 * s, 0, 5, 41, c);
      pill(g, 0, 0, 22, 36, ink);
      disk(g, 0, 0, 8, "white");
      disk(g, 0, 11, 9, c);
      if (k === "Penguin") {
        for (const s of [-1, 1]) disk(g, 4 * s, 10, 2, ink);
        polygon(g, "orange", -4, 14, 4, 14, 0, 21);
      }
    } else {
      for (const s of [-1, 1])
        line(
          g,
          s * 8,
          -6,
          s * 14,
          -26 + sin(t * 8) * 4,
          k === "Ocean" ? "white" : "#ffd152",
          4,
        );
      polygon(g, c, -15, -14, 15, -14, 11, 7, 0, 23, -11, 7);
      disk(g, 0, -1, 9, ink);
      disk(g, 0, -1, 6, "white");
    }
    g.restore();
    if (this.stalls[this.stage] === i) {
      pill(g, 0, 25, 46, 16, "#fb4c45");
      text(g, 0, 25, this.stage % 2 ? "HOT" : "JAM", "white", 13);
    }
    pill(g, 0, -38, 45, 21, c);
    text(g, 0, -38, months[i], ink, 17);
    g.restore();
  }
  paint(g: Pen) {
    g.save();
    if (this.ranking.length === 12) {
      text(g, 0, -280, months[this.leader] + " WINS!", colors[this.leader], 44);
      this.ranking.forEach((id, j) => {
        const x = j % 2 ? 146 : -146,
          y = -190 + 74 * floor(j / 2);
        pill(g, x, y, 262, 55, colors[id]);
        text(
          g,
          x,
          y,
          "#" + String(j + 1).padStart(2, "0") + "   " + months[id],
          ink,
          27,
        );
      });
      text(g, 0, 290, "WHERE DID YOU FINISH?", "white", 20);
    } else {
      const { style: k, phase: q } = this;
      const road = k === "Grand Prix" || k === "Bike";
      const scroll = this.a * 105;
      const strata = [
          "SOIL",
          "WATER",
          "GRANITE",
          "MAGMA",
          "MANTLE",
          "OUTER CORE",
          "INNER CORE",
        ],
        stratum = min(strata.length - 1, floor(strata.length * q)),
        digging = k === "Drill" && this.c.sprint_hazards;
      g.fillStyle = digging
        ? [
            "#663e30",
            "#1f619b",
            "#645471",
            "#ad4133",
            "#be3726",
            "#d68424",
            "#ffd66a",
          ][stratum]
        : courses[k][q < 0.55 ? 0 : 1];
      g.fillRect(-300, -286, 600, 552);
      for (let i = 0; i < 12; i++) {
        const x = (i - 6) * 50;
        if (k === "Drill") {
          g.fillStyle = ink;
          g.fillRect(x + 5, -286, 40, 64 + 452 * this.distance[i]);
        }
        line(g, x, -286, x, 266, "#09132975", 2);
        for (let j = 0; j < 8; j++) {
          const y =
            -285 +
            ((((j * 68 + 5500 - scroll + (road ? 0 : i * 71)) % 550) + 550) %
              550);
          if (road || k === "Stadium")
            line(g, x, y, x, min(y + 18, 266), "#ffffff60", 2);
          else disk(g, x + 7 + ((j * 19 + i * 43) % 36), y, 1.7, "#ffffff80");
        }
      }
      for (let j = 0; j < 60; j++) {
        g.fillStyle = j % 2 ? "white" : ink;
        g.fillRect(j * 10 - 300, 251, 10, 7);
      }
      for (let i = 0; i < 12; i++) this.racer(g, i);
      text(
        g,
        0,
        -317,
        this.stage < 0
          ? "PICK YOUR MONTH"
          : digging
            ? strata[stratum] + "   /   " + floor(q * 6371) + " KM"
            : this.style.toUpperCase() + "   /   " + floor(q * 100) + "%",
        "#ffe284",
        22,
      );
      text(
        g,
        0,
        301,
        this.stage < 0
          ? "12 MONTHS    /    1 WINNER"
          : "LEAD  " +
              months[this.leader] +
              "    /    " +
              months[this.boosts[this.stage]] +
              " BOOST",
        colors[this.leader],
        21,
      );
      line(g, -275, 330, 275, 330, "#33435e", 6);
      line(g, -275, 330, -275 + 550 * q, 330, colors[this.leader], 6);
    }
    g.restore();
  }
}
