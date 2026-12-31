import type { World } from "../core";
import { System, type Pen, min, floor, line, text, disk } from "./system";
import { cards, cutPicture } from "./cutPictures";
import { subjectDeck } from "./inkScene";

export class PixelCuts extends System {
  hideBodies = true;
  readonly edge = Number(this.c.cut_grid);
  readonly total = 2 * (this.edge - 1);
  last = 0;
  private art?: HTMLCanvasElement;
  private miniature?: HTMLCanvasElement;
  private painted = -1;
  private roundArt = -1;
  private phases: boolean[] = [];
  constructor(w: World) {
    super(w);
    const { cut_subject, rounds, seed } = this.c;
    const group = cards[cut_subject]?.[0] ?? cut_subject;
    const pool = Object.keys(cards).filter(
      (k) => group === "Seeded" || cards[k][0] === group,
    );
    this.cards = subjectDeck(pool, cut_subject, seed, rounds);
    this.phases = Array.from(
      { length: rounds * this.edge },
      () => w.rng() < 0.5,
    );
  }
  get round() {
    return floor(this.cycle);
  }
  get subject() {
    return this.cards[this.round];
  }
  get q() {
    return min(1, (this.cycle - this.round) / 0.84);
  }
  get cuts() {
    return min(this.total, floor((1 + this.total) ** this.q - 1 + 1e-7));
  }
  get vertical() {
    return this.c.cut_pattern === "Seeded"
      ? this.phases[this.round * this.edge + floor(this.cuts / 2)]
      : this.c.cut_pattern === "Vertical first";
  }
  get columns() {
    return 1 + floor((this.cuts + Number(this.vertical)) / 2);
  }
  get rows() {
    return this.cuts + 2 - this.columns;
  }
  get pixels() {
    return this.columns * this.rows;
  }
  get answer() {
    return (
      !["Landmarks", "Cars"].includes(cards[this.subject][0])
        ? this.subject
        : cards[this.subject][1]
    ).toUpperCase();
  }
  get hint() {
    return (
      {
        Landmarks: "COUNTRY",
        Cars: "CAR BRAND",
        Animals: "ANIMAL",
        Fruit: "FRUIT",
        Games: "GAME",
        Cricket: "CRICKETER",
        Football: "FOOTBALLER",
      } as Record<string, string>
    )[cards[this.subject][0]];
  }
  step() {
    const total = this.round * this.total + this.cuts;
    if (total !== this.last) {
      this.last = total;
      this.cue(this.balls[0], this.cuts % 12);
    }
    this.label = this.q < 1 ? "GUESS THE " + this.hint : this.answer;
    if (this.q === 1 && this.round === this.c.rounds - 1)
      this.w.finish(this.answer);
  }
  paint(g: Pen) {
    if (this.roundArt !== this.round || !this.art) {
      this.art = cutPicture(this.subject, this.c.seed + this.round);
      this.roundArt = this.round;
      this.painted = -1;
    }
    const m = (this.miniature ??= document.createElement("canvas"));
    if (this.painted !== this.cuts) {
      m.width = this.columns;
      m.height = this.rows;
      const ctx = m.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(this.art, 0, 0, m.width, m.height);
      this.painted = this.cuts;
    }
    g.save();
    g.fillStyle = "#b78b5e";
    g.fillRect(-365, -268, 730, 536);
    for (let i = 0; i < 45; i++)
      line(g, -365, -259 + 12 * i, 365, -259 + 12 * i, "#ffe9b129", 6);
    g.fillStyle = "#382735";
    g.fillRect(-250, -250, 500, 508);
    g.imageSmoothingEnabled = this.q === 1;
    g.drawImage(this.q === 1 ? this.art : m, -240, -240, 480, 480);
    if (this.q < 1) {
      const color = "rgba(6,14,26," + min(0.74, 16 / m.width) + ")";
      for (let i = 1; i < m.width; i++) {
        const x = -240 + (480 * i) / m.width;
        line(g, x, -240, x, 240, color, 1.5);
      }
      for (let i = 1; i < m.height; i++) {
        const y = -240 + (480 * i) / m.height;
        line(g, -240, y, 240, y, color, 1.5);
      }
      const nextVertical = this.vertical !== (this.cuts % 2 === 1);
      const count = nextVertical ? m.width : m.height;
      const position =
        -240 +
        (480 *
          (1 +
            floor(
              count * ((this.cuts * 0.618034 + this.c.seed * 0.3725) % 1),
            ))) /
          (count + 1);
      g.save();
      if (nextVertical) g.rotate(Math.PI / 2);
      // Draw a full sweep on slow cuts and shorten travel as cuts accelerate.
      const exponent = Math.log1p(this.total);
      const phase =
        (this.q * exponent - Math.log1p(this.cuts)) /
        Math.log1p(1 / (this.cuts + 1));
      const travel = 106 / (1 + this.cuts * 0.12);
      g.translate(-travel * Math.sin(Math.PI * phase), 0);
      const y = nextVertical ? -position : position;
      line(g, -279, y, 256, y, "#4a4040", 13);
      line(g, -279, y - 2, 256, y - 2, "#ecf3ff", 9);
      line(g, 243, y, 312, y, "#111526", 22);
      disk(g, 249, y, 10, "#ffd762");
      disk(g, 282, y, 4, "#fff");
      g.restore();
    }
    g.restore();
    if (!this.c.hud) {
      text(g, 0, -304, this.label, this.q === 1 ? "#ffdb8a" : "#fff", 25);
      const clue = !["Landmarks", "Cars"].includes(cards[this.subject][0])
        ? cards[this.subject][1]
        : this.subject;
      text(
        g,
        0,
        -279,
        this.q === 1
          ? clue.toUpperCase()
          : "BEFORE CUT " + floor(this.total * 0.79),
        "#8bdff1",
        15,
      );
    }
    text(
      g,
      0,
      301,
      this.cuts + " CUTS    " + this.pixels + " PIXELS",
      "#fff",
      21,
    );
  }
}
