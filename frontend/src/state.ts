import { create } from "zustand";
import { useQuery, QueryClient } from "@tanstack/react-query";
import { catalog, parse, type Scene } from "../../packages/core";
export const base = "/api/v1/";
export const client = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});
export async function api<T>(
  url: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
): Promise<T> {
  const r = await fetch(base + url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error((await r.text()).slice(0, 300));
  return r.json();
}
export function useRead<T>(url: string) {
  return useQuery({ queryKey: [url], queryFn: () => api<T>(url) });
}
export interface Project {
  id: string;
  config: Scene;
  created: number;
}
export interface Job extends Project {
  frame: number;
  status: string;
  elapsed: number;
  size: number;
  file: string;
  error: string;
  worker: string;
  priority: number;
  report: unknown;
  info: {
    favorite: boolean;
    category: string;
    tags: string[];
    description: string;
  };
}
export type Settings = Pick<
  Scene,
  "duration" | "width" | "height" | "audio" | "fps"
> & { workers: number };
type Store = {
  c: Scene;
  id: string;
  dirty: boolean;
  past: Scene[];
  future: Scene[];
  edit: (change: Partial<Scene>) => void;
  open: (c: Scene, id?: string) => void;
  undo: (forward?: boolean) => void;
  message: string;
};
function initial() {
  try {
    return parse(JSON.parse(localStorage.draft));
  } catch {
    return catalog[0].defaults;
  }
}
export const useStudio = create<Store>((set, get) => ({
  c: initial(),
  id: localStorage.project || "",
  dirty: !!localStorage.draft,
  past: [],
  future: [],
  message: "",
  open(c, id = "") {
    set({ c: parse(c), id, dirty: !id, past: [], future: [] });
  },
  edit(change) {
    const { c, past } = get();
    try {
      if (
        c.question_order &&
        (
          [
            "template",
            "variation",
            "seed",
            "region",
            "distinct_flags",
            "difficulty",
            "rounds",
            "countries",
          ] as const
        ).some((k) => k in change && c[k] !== change[k])
      )
        change = { ...change, question_order: "" };
      set({
        c: parse({ ...c, ...change }),
        past: [...past.slice(-79), c],
        future: [],
        dirty: true,
      });
    } catch (e) {
      notify(String(e));
    }
  },
  undo(forward = false) {
    const { past, future, c } = get(),
      next = (forward ? future : past).at(-1);
    if (next)
      set({
        c: next,
        dirty: true,
        past: forward ? [...past, c] : past.slice(0, -1),
        future: forward ? future.slice(0, -1) : [...future, c],
      });
  },
}));
let timer = 0;
export function notify(message: string) {
  useStudio.setState({ message });
  clearTimeout(timer);
  timer = window.setTimeout(() => useStudio.setState({ message: "" }), 4200);
}
window.addEventListener("unhandledrejection", (e) => notify(String(e.reason)));
useStudio.subscribe((s) => {
  localStorage.draft = JSON.stringify(s.c);
  localStorage.project = s.id;
});
export async function save() {
  const { id, c } = useStudio.getState();
  const row = await api<Project>(
    "projects" + (id ? "/" + id : ""),
    c,
    id ? "PATCH" : "POST",
  );
  if (useStudio.getState().id === id)
    useStudio.setState({ id: row.id, dirty: c !== useStudio.getState().c });
  client.invalidateQueries();
  notify("Project saved");
}
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function json(c: Scene) {
  download(new Blob([JSON.stringify(c, null, 2)]), "scene-" + c.seed + ".json");
}
export async function pack(ids: string[]) {
  const r = await fetch(base + "content/export", {
    method: "POST",
    body: JSON.stringify(ids),
    headers: { "Content-Type": "application/json" },
  });
  if (!r.ok) throw Error("Pack failed");
  download(await r.blob(), "content-pack.zip");
}
