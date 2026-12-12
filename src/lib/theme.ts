/**
 * The site's light/dark switch. The theme lives on the `.site` wrapper ((site)/layout.tsx renders it from the `theme`
 * cookie, so a reload never flashes the other one) and CSS takes the light tokens from there (globals.css,
 * `html:has(.site[data-theme="light"])`). Admin and login sit outside the wrapper and stay dark.
 */
import { RETENTION_SECONDS } from "./retention";

export type Theme = "dark" | "light";

export const THEME_COOKIE = "theme";
const EVENT = "site:theme";

export const themeFrom = (value: string | undefined): Theme => (value === "light" ? "light" : "dark");

export function currentTheme(): Theme {
  return themeFrom(document.querySelector<HTMLElement>(".site")?.dataset.theme);
}

export function setTheme(theme: Theme) {
  const site = document.querySelector<HTMLElement>(".site");
  if (!site) return;
  site.dataset.theme = theme;
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${RETENTION_SECONDS}; samesite=lax${secure}`;
  window.dispatchEvent(new Event(EVENT));
}

export function onThemeChange(fn: () => void) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
