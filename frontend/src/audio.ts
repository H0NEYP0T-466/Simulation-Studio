import type { Cue, Scene } from "../../packages/core";
import profiles from "../../packages/impact-tones.json";
let ctx: AudioContext | undefined;
export function unlock() {
  ctx ??= new AudioContext();
  void ctx.resume();
}
export function sound(c: Scene, e: Cue, delay = 0) {
  if (!ctx || !c.audio || e.gain === 0) return;
  const t = ctx.currentTime + delay;
  const profile = profiles[c.wake_style as keyof typeof profiles];
  if (c.template === "field_rotor" && e.kind === "impact" && profile) {
    for (const [ratio, gain, decay] of profile) {
      if (e.hz * ratio >= 20000) continue;
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = e.hz * ratio;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(c.volume * 0.18 * gain, t + 0.002);
      g.gain.setTargetAtTime(0, t + 0.002, 1 / decay);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1);
    }
    return;
  }
  if (e.sweep) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.setValueAtTime(e.hz, t);
    o.frequency.linearRampToValueAtTime(e.sweep[0], t + 0.15);
    o.frequency.linearRampToValueAtTime(e.sweep[1], t + 0.3);
    const volume = c.volume * 0.28 * (e.gain ?? 1);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.002);
    g.gain.setValueAtTime(volume, t + 0.3);
    g.gain.linearRampToValueAtTime(0, t + 1 / 3);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 1 / 3);
    return;
  }
  const burst = e.kind === "burst";
  for (const n of burst ? [145, 1200, 1800] : [1, 4.01]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = burst ? n : e.hz * n;
    if (burst && n === 145) {
      o.frequency.setValueAtTime(n, t);
      o.frequency.linearRampToValueAtTime(35, t + 1 / 3);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(
      c.volume *
        (e.gain ?? 1) *
        (burst ? (n === 145 ? 0.55 : 0.11) : n === 1 ? 0.28 : 0.073),
      t + 0.002,
    );
    g.gain.exponentialRampToValueAtTime(
      0.0001,
      t + (n === 1 || n === 145 ? 0.33 : 0.1),
    );
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.34);
  }
}
