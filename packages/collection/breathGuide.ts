import {
  System,
  type Pen,
  T,
  sin,
  cos,
  min,
  floor,
  ring,
  disk,
  line,
  text,
} from "./system";

const areas = [
  ["JAW", "SOFTEN YOUR JAW"],
  ["SHOULDERS", "LET SHOULDERS DROP"],
  ["HANDS", "UNCLENCH YOUR HANDS"],
  ["FOREHEAD", "REST YOUR BROW"],
  ["NECK", "RELAX YOUR NECK"],
];
export class BreathGuide extends System {
  hideBodies = true;
  phase = T * this.w.rng();
  last = -1;
  get q() {
    return (
      min(
        1,
        this.t / (this.c.duration - Math.max(0.4, 0.06 * this.c.duration)),
      ) * this.c.rounds
    );
  }
  get round() {
    return min(this.c.rounds - 1, floor(this.q));
  }
  get part() {
    return this.q - this.round;
  }
  step() {
    const release = this.c.breath_mode === "Release";
    const beat = floor(this.q * (release ? 1 : 2));
    if (beat !== this.last) {
      this.cue(this.balls[0], beat % 2 ? 3 : 10);
      this.last = beat;
    }
    this.label = release
      ? areas[this.round % areas.length][1]
      : this.part < 0.5
        ? "BREATHE IN"
        : "BREATHE OUT";
    if (this.q >= this.c.rounds)
      this.w.finish(
        release ? "RELEASE COMPLETE" : this.c.rounds + " BREATHS COMPLETE",
      );
  }
  paint(g: Pen) {
    const { arms, radius, breath_mode: mode } = this.c;
    const f = (1 - cos(T * this.part)) * 0.5;
    const tint =
      mode === "Ocean" ? "#70d8ff" : mode === "Meter" ? "#56efc4" : "#ff9ebb";
    g.save();
    if (mode === "Ocean") {
      const y = 165 - 300 * f;
      for (let j = 0; j < arms * 4; j++) {
        g.beginPath();
        for (let x = -300; x <= 300; x += 5)
          g.lineTo(
            x,
            y +
              j * 1.8 +
              radius * 3.6 * sin(x / 72 + this.phase + this.q * T + j * 0.058),
          );
        g.strokeStyle = tint;
        g.globalAlpha = 0.86 * (1 - j / (arms * 4));
        g.lineWidth = 2;
        g.stroke();
      }
      g.globalAlpha = 1;
      disk(g, 0, y - 106, 54, "#ffcf5033");
      disk(g, 0, y - 106, 47, "#ffcf50");
      disk(g, -13, y - 120, 12, "#fff6ac");
    } else if (mode === "Release") {
      const relax = (1 - this.part) ** 2;
      for (let j = 0; j < 22; j++) {
        g.beginPath();
        for (let i = 0; i <= 240; i++) {
          const a = (i * T) / 240,
            r =
              181 +
              j * 2.9 +
              relax * radius * 4.8 * cos(arms * a + this.phase + this.q * T);
          g.lineTo(r * cos(a), r * sin(a));
        }
        g.strokeStyle = tint;
        g.globalAlpha = 0.82 - j * 0.03;
        g.lineWidth = 1.8;
        g.stroke();
      }
      g.globalAlpha = 1;
      text(g, 0, 0, areas[this.round % areas.length][0], "#fff", 32);
    } else {
      for (let j = 0; j < arms * 3; j++) {
        g.globalAlpha = (1 - j / (arms * 3)) ** 2;
        ring(g, 0, -35, 77 + 130 * f + j * 1.95, tint, radius / 2);
      }
      g.globalAlpha = 1;
      text(g, 0, -35, min(8, 1 + floor(this.part * 8)) + " / 8", "#fff", 38);
      line(g, -265, 252, 265, 252, "#223444", 15);
      line(g, -265, 252, -265 + 530 * f, 252, tint, 15);
      disk(g, -265 + 530 * f, 252, 15, "white");
    }
    g.restore();
    if (!this.c.hud)
      text(g, 0, 311, this.w.result?.label ?? this.label, tint, 27);
  }
}
