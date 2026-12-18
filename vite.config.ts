import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig(({ mode }) =>
  mode === "runtime"
    ? {
        build: {
          emptyOutDir: false,
          lib: {
            entry: "packages/runtime.ts",
            formats: ["iife"],
            name: "Studio",
            fileName: () => "runtime.js",
          },
        },
      }
    : {
        plugins: [react(), tailwindcss()],
        server: {
          host: "127.0.0.1",
          proxy: {
            "/api": "http://127.0.0.1:" + (process.env.STUDIO_PORT || 8118),
          },
        },
      },
);
