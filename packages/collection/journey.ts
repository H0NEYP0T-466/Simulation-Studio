import { type Pen, line, disk, sin, min } from "./system";
import { Story, box, sky, poly, oval, unit } from "./story";
export class Stitch extends Story {
  ending = "SEAM CLOSED";
  beats = Array.from(
    { length: this.c.tiles },
    (_, i) => (i + 1) / this.c.tiles,
  );
  paint(g: Pen) {
    const y = -490 + 980 * this.q;
    for (const s of [-1, 1])
      poly(
        g,
        s < 0 ? "#fc405e" : "#ab6bfa",
        0,
        -1400,
        0,
        y,
        s * 97,
        y + 195,
        s * 97,
        1400,
        s * 1300,
        1400,
        s * 1300,
        -1400,
      );
    let x = 0,
      py = -490;
    for (let i = 0; i <= this.stage; i++) {
      const u = i % 2 ? 20 : -20,
        v = -490 + (980 * i) / this.c.tiles;
      line(g, x, py, u, v, "#ffcf69", 6);
      disk(g, u, v, 6, "#491841");
      x = u;
      py = v;
    }
    line(g, x, py, 0, y, "#ffcf69", 5);
    line(g, 0, y, 92 + 23 * sin(this.a * 14), y - 124, "white", 8);
    oval(g, 91 + 23 * sin(this.a * 14), y - 124, 6, 10, "#281632");
  }
}
export class Tunnels extends Story {
  ending = "TRAIN THROUGH";
  beats = [0.18, 0.35, 0.52, 0.7, 0.88];
  get exit() {
    return this.c.seed % this.c.rows;
  }
  paint(g: Pen) {
    sky(g, "#489cf2", "#f0ffff");
    disk(g, 137, -262, 87, "#ffdb58");
    for (let i = -2; i <= 2; i++) {
      const x = i * 205;
      poly(g, "#326891", x - 204, 100, x, -296, x + 204, 100);
      poly(g, "white", x - 66, -167, x, -296, x + 66, -167, x + 8, -201);
    }
    const n = this.c.rows,
      h = min(110, 427 / n),
      q = this.q;
    const y = (i: number) => (i - (n - 1) / 2) * h;
    line(g, -470, y(n - 1), -160, y(n - 1), "#152642", 8);
    for (let j = 0; j < n; j++) line(g, 0, y(j), 480, y(j), "#152642", 7);
    const width = min(56, 190 / this.c.count);
    const draw = (x: number, v: number) => {
      for (let j = 0; j < this.c.count; j++) {
        const u = x - j * width;
        box(
          g,
          u - width,
          v - h * 0.42,
          width - 3,
          h * 0.4,
          j ? "#ffcb54" : "#ff5266",
          5,
        );
        disk(g, u - width * 0.5, v, 6, "#152642");
      }
    };
    if (q < 0.45) draw(-387 + unit(q / 0.45) * 469, y(n - 1));
    box(g, -190, -255, 218, 550, "#1e3057", 38);
    for (let j = 0; j < n; j++) {
      box(g, 0, y(j) - h * 0.75, 51, h * 0.86, "#0b142c", 14);
    }
    if (q > 0.5) draw(-40 + unit((q - 0.5) * 2) * 386, y(this.exit));
    box(g, -192, -255, 195, 550, "#1e3057", 38);
    for (let x = -410; x < 480; x += 190) disk(g, x, 412, 204, "#41dca3");
  }
}
