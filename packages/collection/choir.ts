import {
  System,
  T,
  cos,
  sin,
  type Pen,
  line,
  ring,
  disk,
  hue,
  min,
  max,
} from "./system";

export class SolarChoir extends System {
  hideBodies = true;
  orbit = Array.from({ length: this.c.rings }, (_, i) => {
    const u = i / max(1, this.c.rings - 1);
    return {
      radius: 44 + 246 * u,
      color: hue(174 + 222 * u),
      turns: this.c.rings - i + Math.round(this.c.speed),
      angle: 0,
      crossings: 0,
    };
  });
  step() {
    // Adjacent paths differ by one revolution over the common cycle.
    const phase = this.finite ? min(1, this.progress / 0.92) : this.progress;
    for (const [i, o] of this.orbit.entries()) {
      const b = this.balls[i % this.balls.length];
      const laps = phase * o.turns;
      o.angle = T * laps;
      b.x = sin(o.angle) * o.radius;
      b.y = -cos(o.angle) * o.radius;
      if (Math.floor(laps) > o.crossings) {
        o.crossings = Math.floor(laps);
        this.cue(b, i, phase === 1);
      }
    }
    this.label = "WATCH THE SPOKES";
    if (
      phase === 1 &&
      this.orbit.every((o) => Math.abs(sin(o.angle)) < 1e-6 && cos(o.angle) > 0)
    ) {
      this.label = "ALL " + this.orbit.length + " ALIGNED";
      this.w.finish(this.label);
    }
  }
  paint(g: Pen) {
    g.save();
    g.lineCap = "round";
    for (const o of this.orbit) {
      const a = o.angle - T / 4;
      ring(g, 0, 0, o.radius, "#8fa9ff36", 1.5);
      const span = min(1.45, 0.33 + o.turns * 0.055);
      for (let j = 0; j < 18; j++) {
        g.globalAlpha = 0.74 * (1 - j / 18);
        ring(
          g,
          0,
          0,
          o.radius,
          o.color,
          5,
          a - ((j + 1) * span) / 18,
          a - (j * span) / 18,
        );
      }
      g.globalAlpha = 1;
      const x = o.radius * cos(a),
        y = o.radius * sin(a);
      disk(g, x, y, 11, o.color);
      disk(g, x - 3, y - 4, 3, "#ffffffb0");
    }
    g.restore();
  }
}

type Point = [number, number];
export class Skyline extends System {
  hideBodies = true;
  width = 580 / this.c.tiles;
  stars = Array.from({ length: 28 }, () => ({
    x: 600 * this.w.rng() - 300,
    y: 325 * this.w.rng() - 348,
    r: 1 + this.w.rng() * 2,
  }));
  towers = Array.from({ length: this.c.tiles }, (_, i) => {
    const x = -290 + this.width * i;
    const height =
      108 + this.w.rng() * 260 + (i === Math.floor(this.c.tiles / 2) ? 94 : 0);
    const y = 178 - height;
    const w = this.width;
    const points: Point[] = [
      [x, 178],
      [x + w * 0.09, 178],
      [x + w * 0.09, y],
      [x + w * 0.4, y],
      [x + w * 0.5, y - w * 0.67],
      [x + w * 0.6, y],
      [x + w * 0.91, y],
      [x + w * 0.91, 178],
      [x + w, 178],
    ];
    let length = 0;
    const segments = points.slice(1).map(([u, v], j) => {
      const [a, b] = points[j];
      const start = length;
      length += Math.hypot(a - u, b - v);
      return { a, b, u, v, start, end: length };
    });
    return { x, y, segments, length };
  });
  total = this.towers.reduce((sum, t) => sum + t.length, 0);
  drawn = 0;
  done = 0;
  step() {
    this.drawn = min(1, this.progress / 0.94) * this.total;
    let remaining = this.drawn;
    for (const [i, t] of this.towers.entries()) {
      remaining -= t.length;
      if (remaining < -1e-6) break;
      if (this.done <= i) {
        const b = this.balls[i % this.balls.length];
        b.x = t.x + this.width;
        b.y = 178;
        this.cue(b, Math.round((178 - t.y) / 26), true);
        this.done++;
      }
    }
    this.label = this.done + " / " + this.c.tiles + " TOWERS";
    if (this.done === this.c.tiles) this.w.finish(this.done + " TOWERS");
  }
  paint(g: Pen) {
    g.save();
    for (const s of this.stars) {
      const r = s.r * (0.76 + 0.24 * sin(s.x + this.t * 2));
      line(g, s.x - r, s.y, s.x + r, s.y, "#d3ecff", 1.4);
      line(g, s.x, s.y - r * 1.6, s.x, s.y + r * 1.6, "#d3ecff", 1.4);
    }
    // Trace only the two intersecting arcs of the crescent.
    g.beginPath();
    g.arc(138, -224, 60, 0.365, 4.347);
    g.arc(158, -244, 55, 3.854, 0.859, true);
    g.closePath();
    g.fillStyle = "#fff0be";
    g.fill();
    for (let j = 0; j < 18; j++) {
      const x = ((j * 123) % 550) - 275 + 10 * sin(j + this.a);
      const y = 206 + ((j * 29) % 102);
      line(g, x - 20, y, x + 20, y, "#6bceff80", 2);
    }
    let remaining = this.drawn,
      x = -290,
      y = 178;
    g.beginPath();
    g.moveTo(x, y);
    for (const tower of this.towers) {
      if (remaining <= 0) break;
      for (const s of tower.segments) {
        if (remaining <= s.start) break;
        const f = min(1, (remaining - s.start) / (s.end - s.start));
        x = s.a + (s.u - s.a) * f;
        y = s.b + (s.v - s.b) * f;
        g.lineTo(x, y);
      }
      if (remaining >= tower.length / 2) {
        g.fillStyle = "#ffd26e";
        for (let row = tower.y + 14; row < 170; row += 18) {
          for (const col of [0.28, 0.62])
            g.fillRect(tower.x + col * this.width, row, this.width * 0.11, 6);
        }
      }
      remaining -= tower.length;
    }
    g.lineJoin = "round";
    g.strokeStyle = "#46cdfb60";
    g.lineWidth = 10;
    g.stroke();
    g.strokeStyle = "#d1f9ff";
    g.lineWidth = 3;
    g.stroke();
    disk(g, x, y, 25, "#26c6ff40");
    disk(g, x, y, 14, "#66dbffa0");
    disk(g, x, y, 8, "#fff8ca");
    g.restore();
  }
}
