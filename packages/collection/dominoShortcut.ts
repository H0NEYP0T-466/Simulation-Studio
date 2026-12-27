import { System, type Pen, PI, T, sin, cos, disk, line, text } from "./system";
export class DominoShortcut extends System {
  hideBodies = true;
  readonly perLane = Math.max(4, Math.floor(this.c.count / 2));
  // A small seeded cadence difference can decide closely matched routes.
  private readonly straightTime = (this.c.duration * 0.68 * 1.3) / this.c.speed;
  readonly finishTimes = [
    this.straightTime,
    (this.straightTime * this.c.path_ratio) /
      (this.c.pink_speed * (1 + 0.035 * this.variant)),
  ];
  private last = [0, 0];
  readonly timeScale = Math.min(
    1,
    (this.c.duration * 0.91) / Math.max(...this.finishTimes),
    (this.c.duration - 0.37) / Math.min(...this.finishTimes),
  );
  down(side: number) {
    return Math.min(
      this.perLane,
      Math.floor(
        (this.t / (this.finishTimes[side] * this.timeScale)) * this.perLane,
      ),
    );
  }
  step() {
    for (const side of [0, 1]) {
      const n = this.down(side);
      if (n > this.last[side]) {
        this.last[side] = n;
        this.cue(
          this.balls[(side * this.perLane + n - 1) % this.balls.length],
          3 + side * 4,
          n === this.perLane,
        );
      }
    }
    if (this.label || !this.last.includes(this.perLane)) return;
    // Compare precise crossing times even when both bells ring on one tick.
    const [green, pink] = this.finishTimes;
    if (Math.abs(green - pink) < 1e-9) this.label = "DRAW";
    else {
      this.w.winner = green < pink ? 0 : 1;
      this.label = green < pink ? "GREEN WINS" : "PINK WINS";
    }
    this.w.finish(this.label);
  }
  paint(g: Pen) {
    const bg = g.createLinearGradient(0, -640, 0, 640);
    bg.addColorStop(0, "#10162b");
    bg.addColorStop(1, "#233f5c");
    g.fillStyle = bg;
    g.fillRect(-2000, -2000, 4000, 4000);
    for (const side of [0, 1]) {
      const count = this.perLane,
        x0 = side ? 165 : -165,
        color = side ? "#ff86c3" : "#64f0b6",
        distance = this.finishTimes[side] * this.timeScale;
      for (let i = 0; i < count; i++) {
        const q = i / (count - 1),
          x = x0 + (side ? 95 * sin(T * q) * this.c.path_ratio : 0),
          y = -272 + 516 * q;
        const progress = Math.max(
          0,
          Math.min(1, ((this.t / distance) * count - i) * 1.4),
        );
        g.save();
        g.translate(x, y - 8 * progress);
        g.rotate((side ? -0.36 * sin(T * q) : 0) + PI * 0.34 * progress);
        g.fillStyle = progress >= 1 ? (side ? "#fde0f2" : "#c5ffe3") : color;
        const h = Math.min(18, 400 / count);
        g.beginPath();
        g.roundRect(-25, -h / 2, 50, h, 3);
        g.fill();
        g.restore();
      }
      const cy = 298;
      if (this.down(side) === count) {
        for (let i = 0; i < 10; i++) {
          const q = (i * T) / 10;
          line(
            g,
            x0 + 41 * cos(q),
            cy + 41 * sin(q),
            x0 + 54 * cos(q),
            cy + 54 * sin(q),
            "#ffce64",
            3,
          );
        }
      }
      g.fillStyle = "#ffd25a";
      g.beginPath();
      g.arc(x0, cy, 42, PI, 2 * PI);
      g.closePath();
      g.fill();
      disk(g, x0, cy + 7, 7, "#ffd25a");
    }
    if (this.label) {
      const lane = this.w.winner;
      text(
        g,
        lane === undefined ? 0 : lane ? 165 : -165,
        -318,
        lane === undefined ? "DRAW" : lane ? "PINK" : "GREEN",
        lane === undefined ? "#ffffff" : lane ? "#ff86c3" : "#73f0b1",
        24,
      );
    }
  }
}
