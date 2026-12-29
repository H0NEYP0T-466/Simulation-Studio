import { type Pen, line, disk, ring, sin, cos, PI, hue } from "./system";
import { Story, box, sky, poly, oval, ease, unit } from "./story";
function face(g: Pen, x: number, y: number) {
  disk(g, x, y, 44, "#ffdc51");
  for (const s of [-1, 1]) disk(g, x + s * 15, y - 10, 5, "#291735");
  ring(g, x, y, 21, "#291735", 4, 0.25, PI - 0.25);
}
export class CountSheep extends Story {
  ending = "SWITCHED";
  beats = Array.from(
    { length: this.c.rounds },
    (_, i) => (i + 1) / this.c.rounds,
  );
  stars = Array.from({ length: 65 }, () => [
    this.w.rng() * 720 - 360,
    this.w.rng() * 430 - 370,
  ]);
  paint(g: Pen) {
    const q = this.q,
      n = this.c.rounds,
      u = q === 1 ? 1 : (q * n) % 1,
      last = q * n >= n - 1;
    sky(g, "#0e1233", "#223762");
    for (const [x, y] of this.stars) disk(g, x, y, 2, "white");
    for (let x = -420; x <= 420; x += 170) disk(g, x, 258, 183, "#40d3ae");
    box(g, -312, 172, 365, 75, "#9974de", 19);
    for (const x of [-65, 65]) box(g, x, -38, 24, 167, "#a7502c");
    for (let y = -25; y < 100; y += 46) box(g, -91, y, 202, 26, "#ffcd6a", 6);
    const h = 4 * u * (1 - u) * (220 + 145 * this.c.spread);
    const x = last ? 322 - 535 * u : 440 * u * 2 - 440,
      y = 130 - h;
    for (const dx of [-39, 27])
      line(g, x + dx, y, x + dx, y + 46, "#16183b", 8);
    for (const dx of [-38, 0, 38])
      disk(g, x + dx, y - 14 + (dx ? 0 : -18), 36, "#fff9e5");
    disk(g, x + (last ? -62 : 62), y, 29, "#383854");
    for (const dx of [-10, 10])
      disk(g, x + (last ? -62 : 62) + dx, y - 6, 5, "white");
    const f = last ? u : 0,
      px = -223 + 505 * f,
      py = 131 - 4 * f * (1 - f) * 296;
    poly(g, "#9769cc", px - 40, py - 18, px, py - 100, px + 40, py - 18);
    face(g, px, py);
    g.font = "bold 49px sans-serif";
    g.textAlign = "center";
    g.fillStyle = "white";
    g.fillText(String(Math.min(n, 1 + Math.floor(n * q))), 0, -303);
  }
}
export class FloatRoom extends Story {
  ending = "WEIGHTLESS";
  beats = [0.16, 0.31, 0.5, 0.76];
  paint(g: Pen) {
    const q = ease(this.q);
    sky(g, "#d67667", "#ffcc92");
    box(g, -440, 226, 880, 155, "#603739");
    box(g, -245, -319, 295, 277, "#5ac2fb");
    for (const x of [-245, -98, 50]) line(g, x, -319, x, -42, "white", 10);
    for (const y of [-319, -180, -42]) line(g, -245, y, 50, y, "white", 10);
    for (const x of [-174, -108, -49])
      disk(g, x, -216 + (x === -108 ? -22 : 0), 46, "#fff9dd");
    const ink = "#192b43";
    for (let i = 0; i < this.c.count + 2; i++) {
      g.save();
      g.translate(
        i === 0 ? -190 : i === 1 ? 0 : 206,
        155 -
          (i > 1 ? (i - 2) * 31 - 54 : 0) -
          q * this.c.spread * (185 + 72 * cos(i + this.variant)),
      );
      g.rotate(
        q * (i === 0 ? -1.38 : i === 1 ? 1.76 : 0.35 * sin(i + this.variant)),
      );
      if (i === 0) {
        line(g, 0, -130, 0, 66, ink, 10);
        line(g, -52, 66, 52, 66, ink, 12);
        poly(g, "#ffcb46", -55, -106, -31, -183, 31, -183, 55, -106);
      } else if (i === 1) {
        box(g, -76, -53, 152, 21, ink, 6);
        for (const x of [-58, 58]) line(g, x, -45, x, 70, ink, 13);
        line(g, -58, -45, -58, -149, ink, 11);
      } else box(g, -72, -15 - q * (i - 2) * 16, 144, 27, hue(i * 69), 4);
      g.restore();
    }
  }
}
export class JoinDrops extends Story {
  ending = "MERGED";
  beats = [0.5, 0.64, 0.87];
  mist = Array.from({ length: 118 }, () => [
    this.w.rng() * 860 - 430,
    this.w.rng() * 1100 - 550,
    this.w.rng() * 32,
  ]);
  paint(g: Pen) {
    sky(g, "#0c213a", "#3d799a");
    for (const [x, y, r] of this.mist) disk(g, x, y, r, "#88ddff2a");
    const q = this.q,
      v = ease((q - 0.45) / 0.19),
      fall = unit((q - 0.62) / 0.38),
      r = this.c.radius * 4;
    for (const s of [-1, 1]) {
      if (v === 1 && s === 1) continue;
      const x = s * 251 * this.c.spread * (1 - ease(q / 0.62)),
        y = -235 + 232 * ease(q / 0.65) + fall * fall * 506;
      if (fall) line(g, 0, 0, x, y, "#81ddff88", 13);
      const size = r * Math.sqrt(1 + v);
      disk(g, x, y, size, "#6ccaff50");
      ring(g, x, y, size, "#9de6ff", 3);
      oval(
        g,
        x - size * 0.4,
        y - size * 0.48,
        size * 0.23,
        size * 0.1,
        "white",
        -0.6,
      );
    }
  }
}
