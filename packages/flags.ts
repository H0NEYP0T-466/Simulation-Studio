import type { Scene } from "./core";
import { questions, threadTeams } from "./variation";

const images = new Map<string, HTMLImageElement>();
const loading = new Map<string, Promise<void>>();
function prepare(code: string) {
  if (images.has(code)) return;
  if (!loading.has(code)) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const base = location.protocol === "about:" ? "https://studio.invalid" : "";
    img.src = base + "/api/v1/flags/" + code + ".svg";
    const decoded = img
      .decode()
      .then(() => {
        images.set(code, img);
      })
      .finally(() => loading.delete(code));
    loading.set(code, decoded);
  }
  return loading.get(code);
}
export async function preload(c: Scene) {
  if (c.template === "thread" && c.team_set === "Classic" && c.flag_teams)
    await Promise.all(threadTeams(c).map(prepare));
  if (c.template === "flag" && c.variation === "Dynamic")
    await Promise.all(questions(c).map(prepare));
}
export function flagImage(code: string) {
  return images.get(code);
}
