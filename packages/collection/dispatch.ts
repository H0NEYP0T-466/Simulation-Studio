import { System, type Pen, line, text } from "./system";

// Each trip boards up to three riders. Both cars visit the requested
// floors in ascending order and open the doors once per distinct floor.
function schedule(requests: number[], speed: number) {
  const legs = [];
  let clock = 0,
    from = 0;
  for (let i = 0; i < requests.length; i += 3) {
    const group = requests.slice(i, i + 3);
    const stops = [...new Set(group)].sort((a, b) => a - b);
    for (const to of [...stops, 0]) {
      const start = clock;
      const arrival = start + Math.abs(to - from) / speed;
      clock = arrival + 0.48;
      legs.push({ from, to, start, arrival, end: clock, group });
      from = to;
    }
  }
  return { legs, total: clock, index: 0, served: 0, floor: 0 };
}
export class DispatchRace extends System {
  hideBodies = true;
  requests = Array.from(
    { length: this.c.count },
    () => 1 + Math.floor(this.w.rng() * (this.c.rows - 1)),
  );
  mixedLeft = this.c.dispatch_mode === "Mixed left";
  sorted = schedule(
    [...this.requests].sort((a, b) => a - b),
    this.c.speed,
  );
  mixed = schedule(this.requests, this.c.speed);
  cars = this.mixedLeft ? [this.mixed, this.sorted] : [this.sorted, this.mixed];
  longest = Math.max(...this.cars.map((car) => car.total));
  step() {
    // A shared clock preserves the travel and dwell time differences.
    const now = this.longest * Math.min(1, this.progress / 0.81);
    for (const [lane, car] of this.cars.entries()) {
      const body = this.balls[lane % this.balls.length];
      body.x = lane ? 155 : -155;
      while (car.index < car.legs.length && now >= car.legs[car.index].end) {
        const leg = car.legs[car.index++];
        body.y = 160 - (410 * leg.to) / (this.c.rows - 1);
        if (!leg.to) {
          car.served += leg.group.length;
          for (let rider = 0; rider < leg.group.length; rider++)
            this.cue(body, lane ? 12 : 7, true);
        } else this.cue(body, leg.to);
      }
      const current = car.legs[car.index];
      car.floor = current
        ? current.from +
          (current.to - current.from) *
            Math.min(
              1,
              (now - current.start) / (current.arrival - current.start),
            )
        : 0;
      body.y = 160 - (410 * car.floor) / (this.c.rows - 1);
    }
    const { sorted, mixed } = this;
    if (sorted.served + mixed.served === 2 * this.c.count) {
      this.label =
        Math.abs(sorted.total - mixed.total) < 1e-8
          ? "TIE"
          : sorted.total < mixed.total
            ? "SORTED WINS"
            : "MIXED WINS";
      this.w.finish(this.label);
    } else this.label = "SAME " + this.c.count + " RIDERS";
  }
  paint(g: Pen) {
    const colors = this.mixedLeft
      ? ["#9556ff", "#ffac49"]
      : ["#edff48", "#52ceff"];
    for (const [lane, car] of this.cars.entries()) {
      const color = colors[lane],
        x = lane ? 155 : -155;
      text(g, x, -310, car === this.mixed ? "MIXED" : "SORTED", color, 26);
      for (let i = 0; i < this.c.rows; i++) {
        const y = 160 - (410 * i) / (this.c.rows - 1);
        line(g, x - 87, y, x + 87, y, "#ffffff30", 2);
        text(g, x - 105, y, String(i), "#c4ccd2", 16);
      }
      g.fillStyle = color;
      g.fillRect(
        x - 42,
        160 - (410 * car.floor) / (this.c.rows - 1) - 30,
        84,
        30,
      );
      text(g, x, 216, car.served + " / " + this.c.count, color, 27);
      text(
        g,
        x,
        266,
        car.legs[car.index]?.group.join(" + ") ?? "DONE",
        color,
        22,
      );
    }
    line(g, -267, 317, 267, 317, "#ffffff24", 5);
    line(
      g,
      -267,
      317,
      -267 + 534 * Math.min(1, this.progress / 0.81),
      317,
      colors[0],
      5,
    );
  }
}
