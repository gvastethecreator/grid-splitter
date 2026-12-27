import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

const rootDir = fileURLToPath(new URL(".", import.meta.url));
const repoSlug = "grid-splitter";
const pagesBase = `/${repoSlug}/`;
const pagesSiteUrl = `https://gvastethecreator.github.io/${repoSlug}/`;
const defaultSiteUrl = "https://grid-splitter.gvaste.dev/";
const isPagesBuild = process.env.GITHUB_PAGES === "true";

function normalizeBase(value: string): string {
  if (!value || value === "/") {
    return "/";
  }
  return `/${value.replace(/^\/+|\/+$/g, "")}/`;
}

function normalizeSiteUrl(value: string): string {
  return value.endsWith("/") ? value : `${value}/`;
}

const base = normalizeBase(process.env.SITE_BASE ?? (isPagesBuild ? pagesBase : "/"));
const siteUrl = normalizeSiteUrl(
  process.env.SITE_URL ?? (isPagesBuild ? pagesSiteUrl : defaultSiteUrl),
);

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "site-url-html",
      transformIndexHtml(html) {
        return html.replaceAll("%SITE_URL%", siteUrl);
      },
      writeBundle(options, bundle) {
        const index = bundle["index.html"];
        if (!index || index.type !== "asset" || typeof index.source !== "string")
          throw new Error("Missing index.html");
        const es = index.source
          .replace('lang="en"', 'lang="es"')
          .replace(/<script>[^<]*navigator\.languages[^<]*<\/script>/, "")
          .replace(
            /<(?:meta|link|title)\s[^>]*data-es="([^"]+)"[^>]*>(?:[^<]*<\/title>)?/g,
            (tag: string, text: string) =>
              tag.startsWith("<title")
                ? tag.replace(/>[^<]*</, ">" + text + "<")
                : tag.replace(/(content|href)="[^"]*"/, '$1="' + text + '"'),
          );
        const dir = path.join(options.dir ?? "dist", "es");
        mkdirSync(dir, { recursive: true });
        writeFileSync(path.join(dir, "index.html"), es);
      },
    },
  ],
  build: {
    sourcemap: false,
  },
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
