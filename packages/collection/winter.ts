import {
  type Pen,
  line,
  disk,
  ring,
  sin,
  cos,
  T,
  PI,
  hue,
  min,
  max,
  floor,
  text,
} from "./system";
import { Story, box, sky, poly, oval, ease } from "./story";
function smile(g: Pen, x: number, y: number, r: number) {
  disk(g, x, y, r, "#ffca45");
  for (const d of [-1, 1])
    disk(g, x + d * r * 0.38, y - r * 0.15, r * 0.1, "#312244");
  ring(g, x, y, r * 0.58, "#312244", 4, 0.25, PI - 0.25);
}
export class UpSteps extends Story {
  ending = "TOP STEP";
  beats = Array.from(
    { length: this.c.rounds },
    (_, i) => (i + 1) / this.c.rounds,
  );
  paint(g: Pen) {
    const v = this.q * this.c.rounds,
      x = v % 1;
    for (let i = 0; i <= this.stage; i++) {
      const d = v - i;
      box(g, -d * 94 - 43, d * 59, 86, 21, hue(162 + i * 21), 4);
      if (d < 0.35)
        for (let k = 0; k < 9; k++)
          disk(
            g,
            -d * 94 + 130 * d * cos(k),
            -170 * d * Math.abs(sin(k)),
            4,
            "white",
          );
    }
    g.save();
    g.translate(0, -33 - 430 * x * (1 - x));
    g.rotate(x * PI);
    box(g, -31, -31, 62, 62, "#ffca46", 5);
    disk(g, 0, 0, this.c.radius, "#282442");
    g.restore();
  }
}
export class GlobeEscape extends Story {
  ending = "OUT OF THE GLOBE";
  beats = [0.34, 0.51, 0.68, 0.82];
  snow = this.balls.map(() => [this.w.rng() * 588 - 294, this.w.rng() * 586]);
  paint(g: Pen) {
    const q = this.q;
    disk(g, 0, 0, 295, "#386883");
    ring(g, 0, 0, 295, "#e6faff", 6);
    for (const [x, y] of this.snow) {
      const h = ((y + q * 540) % 585) - 293;
      if (x * x + h * h < 79000) disk(g, x, h, 3, "white");
    }
    box(g, -249, 210, 498, 78, "#a65138", 14);
    box(g, -252, 208, 504, 20, "#ffcf81", 5);
    box(g, 178, 17, 126, 191, "#111d36", 18);
    const d = ease((q - 0.23) / 0.32);
    box(g, 178 + 119 * d, 17, 125 - 110 * d, 191, "#50bfff", 9);
    const u = ease((q - 0.49) / 0.49),
      x = 312 * u,
      y = 145 - 13 * Math.abs(sin(15 * u));
    disk(g, x, y, 63, "#fff7da");
    disk(g, x, y - 99, 46, "#fff7da");
    box(g, x - 52, y - 69, 104, 16, "#f55", 5);
    box(g, x - 36, y - 187, 72, 47, "#0e1421");
    box(g, x - 53, y - 148, 106, 12, "#0e1421");
    disk(g, x + 17, y - 108, 6, "#17173a");
    poly(g, "orange", x + 30, y - 99, x + 65, y - 94, x + 30, y - 85);
  }
}
export class LastLight extends Story {
  ending = "NIGHTFALL";
  beats = [0.2, 0.46, 0.72, 0.91];
  paint(g: Pen) {
    const q = this.q;
    sky(g, "#14304b", "#273955");
    box(g, -76, 235, 152, 121, "#f17c43", 12);
    box(g, -92, 223, 184, 31, "#ef5c34", 7);
    for (let i = 0; i < this.c.tiles; i++) {
      const h = 480 / this.c.tiles;
      box(
        g,
        -212,
        -240 + i * h,
        424,
        h * ease(((i + 1) / this.c.tiles) * 6 - q * 6),
        "#ffd957",
      );
    }
    for (const x of [-216, 216]) line(g, x, -244, x, 244, "white", 8);
    for (const y of [-244, 244]) line(g, -216, y, 216, y, "white", 8);
    const x = 70 * sin(q * 8 + this.variant),
      y = -150 + 314 * q;
    line(g, 0, 230, x, y, "#38cd8f", 19);
    for (const s of [-1, 1])
      oval(g, x + s * 46, y - 27, 66, 22, "#50ed9c", -s * 0.54);
  }
}
export class StripeKeys extends Story {
  ending = "ALL KEYS";
  beats = this.balls.map((b) => (b.id + 1) / this.c.count);
  paint(g: Pen) {
    sky(g, "#65969c", "#ffdb9a");
    oval(g, -60, -80, 211, 106, "#fff8e5");
    for (const x of [-215, -158, 59, 107])
      line(g, x, -34, x, 128, "#fff8e5", 27);
    oval(g, 133, -149, 61, 121, "#fff8e5", 0.46);
    oval(g, 204, -208, 86, 51, "#fff8e5");
    disk(g, 264, -201, 36, "#1c1826");
    disk(g, 177, -212, 8, "black");
    box(g, -345, 176, 690, 204, "#151832");
    const n = this.c.count;
    for (const b of this.balls) {
      const i = b.id,
        order = (i + ((this.c.seed - 42) % n) + n) % n,
        f = ease(this.q * n - order),
        x = (i + 0.5) / n - 0.5;
      box(
        g,
        -60 * (1 - f) + x * (350 + 229 * f) - 108 / n,
        -132 + 332 * f,
        216 / n,
        120,
        hue(228, 10 + 86 * f),
        3,
      );
    }
  }
}
export class MoonMail extends Story {
  ending = "DELIVERED";
  beats = [0.12, 0.48, 0.86];
  paint(g: Pen) {
    const q = this.q;
    for (let i = 0; i < 90; i++)
      disk(g, 370 * sin(i * 4.7), 470 * cos(i * 2.3), 2, "#aacfff");
    disk(g, -174, 174, 106, "#3cb8ff");
    disk(g, 146, -155, 104, "#fff6d5");
    for (let i = 0; i < 6; i++)
      disk(g, 146 + 67 * sin(7 * i), -155 + 48 * cos(i * 5), 15, "#c7bcaa");
    const phase = (((this.c.seed - 42) % 12) * PI) / 6,
      r = 170 * sin(q * PI),
      x = -174 + 320 * q + r * sin(q * T * this.c.rounds + phase),
      y = 174 - 329 * q + r * cos(q * T * this.c.rounds + phase);
    box(g, x - 55, y - 30, 110, 68, "#ff4863", 7);
    poly(g, "#ff9d9d", x - 55, y - 30, x, y + 9, x + 55, y - 30);
  }
}
export class SplitFace extends Story {
  ending = "TWO EXPRESSIONS";
  beats = Array.from(
    { length: this.c.rounds },
    (_, i) => (i + 1) / this.c.rounds,
  );
  paint(g: Pen) {
    sky(g, "#524496", "#c1a1db");
    for (const s of [-1, 1]) {
      const v = sin(
        T * this.c.rounds * this.q * (s === 1 ? 0.5 : 1) + this.variant,
      );
      g.save();
      g.beginPath();
      g.rect(s < 0 ? -285 : 0, -285, 285, 570);
      g.clip();
      disk(g, 0, 0, 258, s === 1 ? "#ffcc46" : "#ff8ac2");
      oval(g, s * 96, -38, 52, 62 + 17 * v, "white");
      disk(g, s * 95, -40 + 16 * v, 24, "#281932");
      line(g, s * 38, -142, s * 161, -137 + 48 * v, "#281932", 13);
      g.beginPath();
      g.moveTo(0, 94);
      g.quadraticCurveTo(s * 105, 94 + 65 * v, s * 155, 94 - 28 * v);
      g.stroke();
      g.restore();
    }
    line(g, 0, -281, 0, 281, "white", 6);
  }
}
export class LadderLoop extends Story {
  ending = "FULL CIRCUIT";
  beats = Array.from(
    { length: this.c.tiles * 4 },
    (_, i) => (i + 1) / (this.c.tiles * 4),
  );
  paint(g: Pen) {
    const n = this.c.tiles,
      q = this.q * 4,
      start = (this.c.seed - 42) % 4;
    for (let i = 0; i < 4; i++) {
      g.save();
      g.rotate(((i + start) * PI) / 2);
      const c = hue(27 + 76 * i);
      for (const x of [-276, -203]) line(g, x, -276, x, 276, c, 9);
      for (let j = 0; j < n; j++) {
        const y = 240 - (480 * j) / n;
        line(g, -276, y, -203, y, c, 7);
      }
      if (i === min(3, floor(q))) smile(g, -240, 240 - 480 * (q - i), 36);
      g.restore();
    }
    text(g, 0, 0, this.stage + " STEPS", "white", 42);
  }
}
export class TreeAge extends Story {
  ending = "FULL GROWN";
  beats = this.balls.map((b) => (b.id + 1) / this.c.count);
  paint(g: Pen) {
    sky(g, "#133c38", "#09151c");
    for (let i = this.stage; i > 0; i--) {
      g.beginPath();
      for (let j = 0; j <= 96; j++) {
        const a = (T * j) / 96,
          r =
            ((258 * i) / this.c.count) *
            (1 +
              this.c.spread *
                (0.034 * sin(a * 11 + this.variant) + 0.05 * cos(a * 5)));
        g.lineTo(r * cos(a), r * sin(a));
      }
      g.fillStyle =
        i === this.stage ? "#502c24" : hue(26, 39 + 17 * sin(2 * i));
      g.fill();
    }
    disk(g, 0, 0, 10, "#ffcf6b");
    text(g, 0, 322, this.stage + " YEARS", "white", 33);
  }
}
export class WishLamp extends Story {
  ending = "WISH GRANTED";
  beats = [0.29, 0.55, 0.81];
  paint(g: Pen) {
    const q = this.q;
    ring(g, -190, 109, 48, "#efb541", 14);
    oval(g, -52, 126, 154, 55, "#ffb83c");
    poly(g, "#ffca41", 0, 96, 228, 48, 61, 162);
    box(g, -149, 160, 163, 35, "#e79321", 14);
    const f = ease((q - 0.13) / 0.51);
    let x = 218,
      y = 49;
    for (let i = 1; i <= 38; i++) {
      const t = (i / 38) * f,
        u =
          218 -
          189 * t +
          (this.c.seed % 2 ? -1 : 1) *
            (57 + 4 * ((this.c.seed % 5) - 2)) *
            sin(T * this.c.rounds * t),
        v = 49 - 281 * t;
      line(g, x, y, u, v, "#9971ee", 9 + 39 * t);
      x = u;
      y = v;
    }
    if (f > 0.08) {
      disk(g, x, y, 69 * f, "#b58af6");
      for (const s of [-1, 1]) disk(g, x + s * 23 * f, y, 12 * f, "white");
      oval(g, x, y - 53 * f, 76 * f, 24 * f, "#ff86a1");
    }
    if (q > 0.78) {
      for (const s of [-1, 1]) disk(g, s * 19, -69, 23, "#ff536c");
      poly(g, "#ff536c", -40, -59, 0, -23, 40, -59);
    }
  }
}
export class AntBridge extends Story {
  ending = "CROSSED";
  beats = Array.from(
    { length: this.c.rounds },
    (_, i) => (i + 1) / this.c.rounds,
  );
  paint(g: Pen) {
    sky(g, "#37807e", "#0d1830");
    const d = this.q * this.c.rounds,
      sag = 50 + 6 * ((this.c.seed % 5) - 2);
    for (let j = -1; j <= 2; j++) {
      const x = 542 * (j - (d % 1));
      box(g, x - 135, 12, 270, 620, "#713f38");
      box(g, x - 141, 0, 282, 42, "#57d695", 11);
      for (let i = 0; i < this.c.count; i++) {
        const t = i / (this.c.count - 1 || 1),
          u = x + 135 + 272 * t,
          v = 14 + sag * sin(PI * t);
        disk(g, u, v, 7, "#091621");
        line(g, u - 6, v - 9, u + 6, v + 10, "#091621", 3);
      }
    }
    oval(g, 0, -31 + (sag - 2) * max(0, -cos(T * d)), 75, 23, "#aff452", -0.5);
  }
}
export class Theater extends Story {
  ending = "HOUSE FULL";
  beats = Array.from(
    { length: this.c.tiles },
    (_, i) => (i + 1) / this.c.tiles,
  );
  paint(g: Pen) {
    const n = this.c.tiles,
      w = 548 / n;
    for (let j = 0; j < n * n; j++) {
      const x = ((j % n) - (n - 1) / 2) * w,
        y = (floor(j / n) - (n - 1) / 2) * w;
      box(g, x - w * 0.46, y - w * 0.41, w * 0.92, w * 0.82, "#ed3952", 9);
      const seat = (j + ((this.c.seed - 42) % (n * n)) + n * n) % (n * n);
      if (seat < this.q * n * n) {
        disk(g, x, y, w * 0.28, "#4e233a");
        disk(g, x, y - w * 0.3, w * 0.16, "#ffbe69");
      }
    }
  }
}
export class ClearTiles extends Story {
  ending = "CLEARED";
  beats = Array.from(
    { length: this.c.tiles },
    (_, i) => (i + 1) / this.c.tiles,
  );
  paint(g: Pen) {
    const n = this.c.tiles,
      w = 546 / n,
      k = floor(this.q * n * n);
    for (let j = 0; j < n * n; j++) {
      const x = j % n,
        y = floor(j / n),
        rank =
          Array.from({ length: n }, (_, i) => min(n, max(0, x + y - i))).reduce(
            (a, b) => a + b,
            0,
          ) +
          x -
          max(0, x + y - n + 1);
      box(
        g,
        (x - n / 2) * w,
        (y - n / 2) * w,
        w - 2,
        w - 2,
        rank < k ? "#201d37" : hue((x + 2 * y) * 27),
        3,
      );
    }
    text(g, 0, 324, k + " / " + n * n, "white", 31);
    if (this.q === 1) text(g, 0, 0, this.c.inscription || "COOL", "white", 58);
  }
}
