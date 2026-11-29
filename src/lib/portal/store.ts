import { create } from "zustand";
import { portalConfig, type ThemeChoice } from "@/config/portal";
import { checkSession, fetchTasks, loginRequest, logoutRequest } from "@/lib/portal/api";
import {
  clearLocalSession,
  readCollapsed,
  readSession,
  readTaskCache,
  readThemeChoice,
  writeCollapsed,
  writeSession,
  writeTaskCache,
  writeThemeChoice,
} from "@/lib/portal/storage";
import { applyTheme, resolveTheme } from "@/lib/portal/theme";
import type { Notice, PortalUser, TaskRecord } from "@/lib/portal/types";

let sessionEpoch = 0;

export function currentSessionEpoch(): number {
  return sessionEpoch;
}

type PortalState = {
  hydrated: boolean;
  user: PortalUser | null;
  themeChoice: ThemeChoice;
  resolvedTheme: "light" | "dark";
  tasks: TaskRecord[];
  tasksReady: boolean;
  tasksStale: boolean;
  tasksMessage: string | null;
  tasksLoading: boolean;
  collapsed: Record<string, boolean>;
  notice: Notice | null;
  sessionWarning: string | null;
  hydrate: () => void;
  login: (userId: string, pin: string) => Promise<string | null>;
  logout: () => Promise<void>;
  endSession: (notice: Notice | null) => void;
  applyRemoteUser: (user: PortalUser | null) => void;
  refreshTasks: () => Promise<void>;
  toggleCollapsed: (key: string) => void;
  notify: (notice: Notice) => void;
  dismissNotice: () => void;
  setSessionWarning: (warning: string | null) => void;
  setTheme: (choice: Exclude<ThemeChoice, "auto">) => void;
};

export const usePortalStore = create<PortalState>((set, get) => ({
  hydrated: false,
  user: null,
  themeChoice: portalConfig.defaultTheme,
  resolvedTheme: "light",
  tasks: [],
  tasksReady: false,
  tasksStale: false,
  tasksMessage: null,
  tasksLoading: false,
  collapsed: {},
  notice: null,
  sessionWarning: null,

  hydrate: () => {
    if (get().hydrated) return;
    const themeChoice = readThemeChoice();
    const resolvedTheme = applyTheme(themeChoice);
    const session = readSession();
    if (!session) {
      set({ hydrated: true, themeChoice, resolvedTheme });
      return;
    }
    const cached = readTaskCache();
    set({
      hydrated: true,
      user: session.user,
      themeChoice,
      resolvedTheme,
      tasks: cached ?? [],
      tasksReady: Boolean(cached),
      collapsed: readCollapsed(session.user.name),
    });
    const ticket = ++sessionEpoch;
    const userId = session.user.id;
    void (async () => {
      const verdict = await checkSession(userId);
      if (ticket !== sessionEpoch) return;
      if (verdict.kind === "out") {
        get().endSession(null);
        return;
      }
      if (verdict.kind === "in" && verdict.user) get().applyRemoteUser(verdict.user);
    })();
  },

  login: async (userId, pin) => {
    const ticket = ++sessionEpoch;
    const result = await loginRequest(userId, pin);
    if (ticket !== sessionEpoch) return portalConfig.copy.authFailed;
    if (!result.ok) return result.message;
    writeSession(result.user, Date.now(), result.token);
    const cached = readTaskCache();
    set({
      user: result.user,
      tasks: cached ?? [],
      tasksReady: Boolean(cached),
      tasksStale: false,
      tasksMessage: null,
      collapsed: readCollapsed(result.user.name),
      sessionWarning: null,
    });
    return null;
  },

  logout: async () => {
    if (!portalConfig.enableLogout) return;
    const userId = get().user?.id;
    sessionEpoch += 1;
    if (userId) await logoutRequest(userId);
    clearLocalSession();
    set({
      user: null,
      tasks: [],
      tasksReady: false,
      tasksStale: false,
      tasksMessage: null,
      tasksLoading: false,
      collapsed: {},
      sessionWarning: null,
      notice: null,
    });
  },

  endSession: (notice) => {
    sessionEpoch += 1;
    clearLocalSession();
    set({
      user: null,
      tasks: [],
      tasksReady: false,
      tasksStale: false,
      tasksMessage: null,
      tasksLoading: false,
      collapsed: {},
      sessionWarning: null,
      notice,
    });
  },

  applyRemoteUser: (user) => {
    const current = get().user;
    if (!current || !user) return;
    const next: PortalUser = { ...current, ...user, id: user.id || current.id };
    const existing = readSession();
    if (existing) writeSession(next, existing.timestamp);
    set({ user: next, sessionWarning: null });
  },

  refreshTasks: async () => {
    const user = get().user;
    if (!user || get().tasksLoading) return;
    set({ tasksLoading: true });
    try {
      const result = await fetchTasks(user);
      if (get().user?.id !== user.id) return;
      if (result.ok) {
        writeTaskCache(result.tasks);
        set({
          tasks: result.tasks,
          tasksReady: true,
          tasksStale: false,
          tasksMessage: null,
        });
        return;
      }
      set({
        tasksReady: true,
        tasksStale: get().tasks.length > 0,
        tasksMessage: result.message,
      });
    } finally {
      if (get().user?.id === user.id) set({ tasksLoading: false });
    }
  },

  toggleCollapsed: (key) => {
    const user = get().user;
    if (!user) return;
    const collapsed = { ...get().collapsed, [key]: !get().collapsed[key] };
    writeCollapsed(user.name, collapsed);
    set({ collapsed });
  },

  notify: (notice) => set({ notice }),
  dismissNotice: () => set({ notice: null }),
  setSessionWarning: (sessionWarning) => set({ sessionWarning }),

  setTheme: (choice) => {
    writeThemeChoice(choice);
    set({ themeChoice: choice, resolvedTheme: applyTheme(choice) });
  },
}));

export function syncAutoTheme() {
  const { themeChoice } = usePortalStore.getState();
  if (themeChoice !== "auto") return;
  usePortalStore.setState({ resolvedTheme: resolveTheme("auto") });
  applyTheme("auto");
}
