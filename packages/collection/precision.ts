import {
  System,
  type Pen,
  max,
  min,
  line,
  disk,
  ring,
  hue,
  T,
  PI,
  sin,
  cos,
  text,
} from "./system";

// Every timed puzzle shares a phase clock and a short lock window. A successful
// pass is a real contact with the target; the last pass stays available.
export class Precision extends System {
  hideBodies = true;
  get phase() {
    return (
      (min(1, this.progress / 0.91) - 1) *
      T *
      (this.c.rounds + this.variant * 0.12)
    );
  }
  get error() {
    return sin(this.phase);
  }
  get sector() {
    const x = this.error;
    return Math.round(
      100 * (0.5 + (Math.asin(x) + x * Math.sqrt(max(0, 1 - x * x))) / PI),
    );
  }
  hit = false;
  step() {
    const hit =
      this.c.alignment_mode === "Melon cut"
        ? this.sector === 50
        : Math.abs(this.error) < 0.065;
    if (hit && !this.hit) this.cue(this.balls[0], 9, true);
    this.hit = hit;
    this.label = hit ? "PERFECT" : "PAUSE";
    if (this.progress >= 0.91 && !this.w.result)
      this.w.finish(
        this.c.alignment_mode === "Melon cut" ? "50 / 50" : "PERFECT",
      );
  }
  paint(g: Pen) {
    const mode = this.c.alignment_mode,
      v = this.hit ? 0 : this.error,
      cyan = "#45d7ff",
      gold = "#ffc73a",
      mint = "#43f3b6",
      ink = this.c.background;
    if (mode === "Melon cut") {
      disk(g, 0, 0, 248, mint);
      disk(g, 0, 0, 223, "#fffac8");
      disk(g, 0, 0, 213, "#fb3b59");
      for (let i = 0; i < 28; i++) {
        const a = (T * i) / 28;
        g.beginPath();
        g.ellipse(165 * cos(a), 165 * sin(a), 5, 12, a, 0, T);
        g.fillStyle = "#47172d";
        g.fill();
      }
      line(g, v * 248, -292, v * 248, 292, this.hit ? mint : gold, 6);
      text(g, 0, 324, this.sector + " / " + (100 - this.sector), "white", 30);
    } else if (mode === "Slot brick") {
      const n = min(9, max(3, this.c.count)),
        w = 545 / n,
        mid = Math.floor(n / 2);
      for (let j = -3; j <= 3; j++)
        for (let i = 0; i < n; i++) {
          if (j === 0 && i === mid) continue;
          g.fillStyle = hue(176 + (j + 3) * 35);
          g.fillRect(-272 + i * w, 74 * j - 34, w - 6, 68);
        }
      g.fillStyle = this.hit ? mint : gold;
      g.fillRect(
        -272 + w * mid + v * (274 - w / 2 - (n % 2 ? 0 : w / 2)),
        -34,
        w - 6,
        68,
      );
    } else if (mode === "Phase match") {
      for (const s of [-1, 1]) {
        g.beginPath();
        for (let i = 0; i <= 216; i++) {
          const x = i / 216;
          g.lineTo(
            588 * (x - 0.5),
            157 * sin(2.25 * T * x + this.phase * 0.45 + 1.6 * v * s),
          );
        }
        g.strokeStyle = this.hit ? mint : s === 1 ? gold : cyan;
        g.lineWidth = 9;
        g.stroke();
      }
    } else if (mode === "Compass arms") {
      const n = min(10, max(3, this.c.count));
      disk(g, 0, 0, 22, this.hit ? mint : gold);
      for (let i = 0; i < n; i++) {
        const a = (i * T) / n,
          d = v * (i % 2 ? 0.85 : -0.85),
          x = 272 * cos(a),
          y = 272 * sin(a);
        line(
          g,
          x,
          y,
          x - 256 * cos(a + d),
          y - 256 * sin(a + d),
          this.hit ? mint : hue((i * 360) / n),
          7,
        );
        disk(g, x, y, 18, "white");
      }
    } else if (mode === "Total eclipse") {
      for (let i = 0; i < 40; i++) {
        const a = (i * T) / 40,
          r = 210 + 16 * sin(i * 4 + this.a);
        line(g, 154 * cos(a), 154 * sin(a), r * cos(a), r * sin(a), gold, 4);
      }
      disk(g, 0, 0, 166, gold);
      disk(g, 224 * v, 36 * v, 167, ink);
      ring(g, 224 * v, 36 * v, 167, this.hit ? mint : "#495072", 3);
    } else {
      const a = v * 0.57;
      g.beginPath();
      g.moveTo(-139, 220);
      g.lineTo(0, -42);
      g.lineTo(139, 220);
      g.fillStyle = "#235e8c";
      g.fill();
      line(
        g,
        -244 * cos(a),
        -42 - 244 * sin(a),
        244 * cos(a),
        -42 + 244 * sin(a),
        "#eefcff",
        10,
      );
      disk(g, 0, -42, 26, this.hit ? mint : gold);
      for (const s of [-1, 1]) {
        const x = s * 0.85 * cos(a),
          y = -42 + s * 0.85 * sin(a);
        line(g, x, y, x, y + 98, "#8b9bb7", 4);
        disk(g, x, y + 66, 32, s === 1 ? "#f393ee" : cyan);
        disk(g, x - 11, y + 55, 8, "white");
        line(g, x - 52, y + 98, x + 52, y + 98, gold, 12);
      }
    }
  }
}
