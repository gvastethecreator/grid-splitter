import path from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

const rootDir = fileURLToPath(new URL(".", import.meta.url));
const repoSlug = "grid-splitter";
const isPagesBuild = process.env.GITHUB_PAGES === "true";

export default defineConfig({
  base: isPagesBuild ? `/${repoSlug}/` : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 13234,
  },
  preview: {
    host: "0.0.0.0",
    port: 26333,
    strictPort: true,
  },
});
