import { useEffect } from "react";
import { portalConfig } from "@/config/portal";
import { checkSession } from "@/lib/portal/api";
import { currentSessionEpoch, syncAutoTheme, usePortalStore } from "@/lib/portal/store";

export function useSessionWatcher() {
  const hydrated = usePortalStore((state) => state.hydrated);
  const userId = usePortalStore((state) => state.user?.id ?? null);

  useEffect(() => {
    if (!hydrated || !userId) return;
    let failures = 0;
    let timer = 0;
    let cancelled = false;

    const check = async () => {
      if (cancelled || document.hidden || !navigator.onLine) return;
      const current = usePortalStore.getState().user;
      if (!current) return;
      const ticket = currentSessionEpoch();
      const verdict = await checkSession(current.id);
      if (cancelled || ticket !== currentSessionEpoch()) return;
      if (usePortalStore.getState().user?.id !== current.id) return;
      if (verdict.kind === "in") {
        failures = 0;
        if (verdict.user) usePortalStore.getState().applyRemoteUser(verdict.user);
        else usePortalStore.getState().setSessionWarning(null);
        return;
      }
      if (verdict.kind === "out") {
        usePortalStore.getState().endSession({
          title: "Signed out",
          body: portalConfig.copy.signedOut,
        });
        return;
      }
      failures += 1;
      if (failures === portalConfig.sessionFailuresBeforeWarn) {
        usePortalStore.getState().setSessionWarning(portalConfig.copy.sessionUnconfirmed);
      }
    };

    const arm = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => void check(), portalConfig.sessionPollMs);
    };

    const onVisibility = () => {
      if (document.hidden) {
        window.clearInterval(timer);
        return;
      }
      void check();
      arm();
    };

    document.addEventListener("visibilitychange", onVisibility);
    const onOnline = () => void check();
    window.addEventListener("online", onOnline);
    arm();

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
    };
  }, [hydrated, userId]);
}

export function useThemeSync() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => syncAutoTheme();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
}
