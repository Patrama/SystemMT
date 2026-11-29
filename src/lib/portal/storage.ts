import { portalConfig, type ThemeChoice } from "@/config/portal";
import { normalizeUser } from "@/lib/portal/user";
import type { PortalUser, StoredSession, TaskRecord } from "@/lib/portal/types";

function local(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

function session(): Storage | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    return sessionStorage;
  } catch {
    return null;
  }
}

export function readThemeChoice(): ThemeChoice {
  const stored = local()?.getItem(portalConfig.storageKeys.theme);
  if (stored === "light" || stored === "dark" || stored === "auto") return stored;
  return portalConfig.defaultTheme;
}

export function writeThemeChoice(choice: ThemeChoice) {
  local()?.setItem(portalConfig.storageKeys.theme, choice);
}

export function readSession(): StoredSession | null {
  const store = local();
  if (!store) return null;
  const key = portalConfig.storageKeys.session;
  const raw = store.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    const user = normalizeUser(parsed.user);
    const timestamp = typeof parsed.timestamp === "number" ? parsed.timestamp : 0;
    if (!user || Date.now() - timestamp > portalConfig.sessionTtlMs) {
      store.removeItem(key);
      return null;
    }
    return {
      user,
      token: typeof parsed.token === "string" ? parsed.token : portalConfig.placeholderToken,
      timestamp,
    };
  } catch {
    store.removeItem(key);
    return null;
  }
}

export function writeSession(user: PortalUser, timestamp = Date.now(), token?: string) {
  const existing = token ? null : readSession();
  const payload: StoredSession = {
    user,
    token: token || existing?.token || portalConfig.placeholderToken,
    timestamp,
  };
  local()?.setItem(portalConfig.storageKeys.session, JSON.stringify(payload));
}

export function readTaskCache(): TaskRecord[] | null {
  const store = session();
  if (!store) return null;
  const key = portalConfig.storageKeys.tasks;
  const raw = store.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { tasks?: unknown; cachedAt?: unknown };
    const fresh =
      typeof parsed.cachedAt === "number" && Date.now() - parsed.cachedAt <= portalConfig.taskCacheTtlMs;
    if (!fresh || !Array.isArray(parsed.tasks)) {
      store.removeItem(key);
      return null;
    }
    return parsed.tasks.filter(
      (item): item is TaskRecord => Boolean(item) && typeof item === "object" && !Array.isArray(item),
    );
  } catch {
    store.removeItem(key);
    return null;
  }
}

export function writeTaskCache(tasks: TaskRecord[]) {
  try {
    session()?.setItem(
      portalConfig.storageKeys.tasks,
      JSON.stringify({ tasks, cachedAt: Date.now() }),
    );
  } catch {
    /* sessionStorage full or blocked */
  }
}

export function readCollapsed(userName: string): Record<string, boolean> {
  const raw = local()?.getItem(portalConfig.storageKeys.collapsePrefix + userName);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const collapsed: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (value === true) collapsed[key] = true;
    }
    return collapsed;
  } catch {
    return {};
  }
}

export function writeCollapsed(userName: string, collapsed: Record<string, boolean>) {
  local()?.setItem(portalConfig.storageKeys.collapsePrefix + userName, JSON.stringify(collapsed));
}

export function clearLocalSession() {
  local()?.removeItem(portalConfig.storageKeys.session);
  session()?.removeItem(portalConfig.storageKeys.tasks);
}
