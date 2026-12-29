import { type Pen, line, disk, ring, sin, cos, T, PI } from "./system";
import { Story, box, sky, poly, oval, ease } from "./story";
export class IceTrail extends Story {
  ending = "AWAKE";
  beats = [0.15, 0.4, 0.65, 0.85];
  skate(u: number) {
    return 275 * this.c.spread * sin(T * u * this.c.rounds + this.variant);
  }
  paint(g: Pen) {
    const q = this.q;
    sky(g, "#7ad5eb", "#286eac");
    g.save();
    g.globalAlpha = 0.13 + 0.87 * ease((q - 0.5) * 3);
    oval(g, 0, 0, 282, 223, "#182949");
    for (const s of [-1, 1]) {
      poly(g, "#182949", s * 117, -176, s * 220, -287, s * 263, -77);
      const h = 2 + 22 * ease((q - 0.8) * 6);
      oval(g, 102 * s, 0, 52, h, "#ffd257");
      oval(g, 102 * s, 0, 16, h, "#171635");
    }
    ring(g, -17, 98, 18, "#071832", 5, 0, PI);
    ring(g, 17, 98, 18, "#071832", 5, 0, PI);
    g.restore();
    g.beginPath();
    for (let i = 0; i <= 180; i++) {
      const u = (q * i) / 180;
      g.lineTo(this.skate(u), -387 + 734 * u);
    }
    g.strokeStyle = "#e1ffff";
    g.lineWidth = 4;
    g.stroke();
    g.save();
    g.translate(this.skate(q), -387 + 734 * q);
    g.scale(cos(T * q * this.c.rounds + this.variant) >= 0 ? 1 : -1, 1);
    box(g, -50, -14, 104, 12, "#424877", 5);
    box(g, -39, -75, 49, 61, "#ff4777", 6);
    box(g, -39, -43, 82, 29, "#ff4777", 8);
    line(g, -26, -60, -4, -60, "white", 4);
    g.restore();
  }
}
export class IslandRise extends Story {
  ending = "ISLAND FORMED";
  beats = [0.18, 0.32, 0.43, 0.5, 0.59, 0.66, 0.78];
  sparks = Array.from({ length: this.c.count }, () => [
    this.w.rng() - 0.5,
    this.w.rng(),
    this.w.rng(),
  ]);
  paint(g: Pen) {
    const q = this.q,
      y = 155 - 249 * ease(q * 1.4);
    sky(g, "#599ac7", "#ffbb8a");
    disk(g, 164, -310, 80, "#ffcf55");
    for (const [dx, v, offset] of this.sparks) {
      const age = (q * 3 + offset) % 1;
      if (q > 0.3 && q < 0.73)
        disk(
          g,
          dx * age * 600 * this.c.spread,
          y - 450 * (0.5 + v) * age * (1 - age),
          6,
          "#ffb332",
        );
      if (q > 0.55 && age < (q - 0.55) * 3)
        disk(
          g,
          dx * age * 175 + 72 * age,
          y - 450 * age,
          14 + 47 * age,
          "#40567777",
        );
    }
    poly(g, "#182e52", -320, y + 301, -79, y, 79, y, 320, y + 301);
    poly(
      g,
      "#ff7737",
      -79,
      y,
      79,
      y,
      119,
      y + 51,
      46,
      y + 23,
      21,
      y + 78,
      -20,
      y + 17,
      -62,
      y + 46,
    );
    for (let j = 0; j < 3; j++) {
      g.beginPath();
      g.moveTo(-900, 900);
      for (let x = -900; x <= 900; x += 12)
        g.lineTo(x, 139 + j * 42 + 18 * sin(x * 0.021 + this.a * (j + 1)));
      g.lineTo(900, 900);
      g.fillStyle = ["#76d3ff", "#3389ba", "#174e82"][j];
      g.fill();
    }
  }
}
