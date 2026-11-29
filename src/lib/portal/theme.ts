import { portalConfig, type ThemeChoice } from "../../config/portal";

export function resolveTheme(choice: ThemeChoice): "light" | "dark" {
  if (choice !== "auto") return choice;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(choice: ThemeChoice): "light" | "dark" {
  const resolved = resolveTheme(choice);
  if (typeof document === "undefined") return resolved;
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      resolved === "dark" ? portalConfig.themeColor.dark : portalConfig.themeColor.light,
    );
  }
  return resolved;
}

/** Runs before first paint. Key and colors come from portalConfig so they cannot drift. */
export function themeBootScript(): string {
  const key = JSON.stringify(portalConfig.storageKeys.theme);
  const fallback = JSON.stringify(portalConfig.defaultTheme);
  const dark = JSON.stringify(portalConfig.themeColor.dark);
  const light = JSON.stringify(portalConfig.themeColor.light);
  return `(function(){try{var stored=localStorage.getItem(${key})||${fallback};var isDark=stored==="dark"||(stored==="auto"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var theme=isDark?"dark":"light";var root=document.documentElement;root.setAttribute("data-theme",theme);root.style.colorScheme=theme;var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",isDark?${dark}:${light});}catch(e){}})();`;
}
