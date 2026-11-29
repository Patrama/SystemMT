import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vite";
import { portalConfig } from "./src/config/portal.ts";
import { themeBootScript } from "./src/lib/portal/theme.ts";

const root = dirname(fileURLToPath(import.meta.url));

function pagesExtras(): Plugin {
  return {
    name: "pages-extras",
    transformIndexHtml(html) {
      return html.replace("%THEME_BOOT%", themeBootScript());
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: ".nojekyll", source: "" });
    },
  };
}

export default defineConfig({
  root: resolve(root, "pages"),
  publicDir: resolve(root, "public"),
  base: portalConfig.pages.repoBase,
  plugins: [pagesExtras(), tailwindcss(), viteReact()],
  resolve: {
    alias: { "@": resolve(root, "src") },
  },
  build: {
    outDir: resolve(root, "dist-pages"),
    emptyOutDir: true,
  },
  server: {
    fs: { allow: [root] },
  },
});
