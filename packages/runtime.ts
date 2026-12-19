import { preload } from "./flags";
import { World, parse, preflight } from "./core";
import { draw } from "./draw";
const canvas = document.createElement("canvas");
let w: World;
Object.assign(window, {
  check: (input: unknown) => preflight(parse(input)),
  load: async (input: unknown) => {
    const c = parse(input);
    await preload(c);
    w = new World(c);
    canvas.width = c.width;
    canvas.height = c.height;
  },
  frame: (i: number) => {
    w.advance(i / w.c.fps);
    draw(canvas, w);
    return canvas.toDataURL("image/jpeg", 0.965).split(",")[1];
  },
  cues: () => w.events,
});
