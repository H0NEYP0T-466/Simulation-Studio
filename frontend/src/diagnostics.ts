import { Application, Graphics } from "pixi.js";
import type { World } from "../../packages/core";

// A separate inspection pass keeps editor marks out of final frames.
export async function overlay(host: HTMLElement, world: () => World) {
  const app = new Application();
  await app.init({
    width: 720,
    height: 720,
    backgroundAlpha: 0,
    antialias: true,
    preference: "webgl",
  });
  const marks = new Graphics();
  app.stage.addChild(marks);
  host.appendChild(app.canvas);
  app.ticker.maxFPS = 30;
  app.ticker.add(() => {
    const w = world();
    const size = 720 / Math.min(w.c.width, w.c.height);
    const width = Math.round(size * w.c.width),
      height = Math.round(size * w.c.height);
    if (width !== app.screen.width || height !== app.screen.height)
      app.renderer.resize(width, height);
    marks.clear();
    marks.position.set(width / 2, height / 2);
    marks.scale.set(w.c.zoom);
    for (const b of w.bodies) {
      marks
        .circle(b.x, b.y, w.c.radius + 4)
        .stroke({ width: 1.5, color: 0xffffff, alpha: 0.7 });
      const past = b.trail.at(-3);
      if (past)
        marks
          .moveTo(b.x, b.y)
          .lineTo(2 * b.x - past.x, 2 * b.y - past.y)
          .stroke({ width: 2, color: 0xffbe6c });
    }
  });
  return () => app.destroy(true, { children: true });
}
