import { useCallback, useEffect, useState } from "react";
import { portalConfig } from "@/config/portal";
import { probeFence, readCoords, type FencePhase } from "@/lib/portal/geo";
import type { Coords } from "@/lib/portal/types";

export function useGeofence(bypass: boolean) {
  const [phase, setPhase] = useState<FencePhase>(bypass ? { kind: "bypass" } : { kind: "checking" });

  useEffect(() => {
    if (bypass) {
      setPhase({ kind: "bypass" });
      return;
    }
    let cancel = false;
    setPhase({ kind: "checking" });
    void probeFence().then((next) => {
      if (!cancel) setPhase(next);
    });
    return () => {
      cancel = true;
    };
  }, [bypass]);

  const recheck = useCallback(async () => {
    if (bypass) {
      setPhase({ kind: "bypass" });
      return;
    }
    setPhase({ kind: "checking" });
    setPhase(await probeFence());
  }, [bypass]);

  const confirm = useCallback(async (): Promise<{ allowed: boolean; coords: Coords | null }> => {
    if (bypass) {
      const coords = await readCoords(portalConfig.geo.confirmTimeoutMs);
      return { allowed: true, coords };
    }
    const next = await probeFence(portalConfig.geo.confirmTimeoutMs);
    setPhase(next);
    if (next.kind === "inside") return { allowed: true, coords: next.coords };
    return { allowed: false, coords: null };
  }, [bypass]);

  return { phase, recheck, confirm };
}
