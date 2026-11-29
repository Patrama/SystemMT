import { useEffect } from "react";
import { useSessionWatcher, useThemeSync } from "@/components/portal/useSessionWatcher";
import { usePortalStore } from "@/lib/portal/store";

export function PortalRuntime() {
  const hydrate = usePortalStore((state) => state.hydrate);
  useEffect(() => {
    hydrate();
  }, [hydrate]);
  useSessionWatcher();
  useThemeSync();
  return null;
}
