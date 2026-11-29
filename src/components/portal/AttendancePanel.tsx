import { useEffect, useRef, useState } from "react";
import { portalConfig, type AttendanceType } from "@/config/portal";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface";
import { useGeofence } from "@/components/portal/useGeofence";
import { submitAttendance } from "@/lib/portal/api";
import { fenceAllows, fenceCopy } from "@/lib/portal/geo";
import { usePortalStore } from "@/lib/portal/store";
import { clientStamp } from "@/lib/portal/time";
import { isBypassActive } from "@/lib/portal/user";
import { cn } from "@/lib/cn";

const toneClass = {
  neutral: "text-subtle",
  ok: "text-ok",
  warn: "text-warn",
} as const;

export function AttendancePanel() {
  const user = usePortalStore((state) => state.user);
  const notify = usePortalStore((state) => state.notify);
  const bypass = isBypassActive(user);
  const { phase, confirm, recheck } = useGeofence(bypass);
  const [pending, setPending] = useState(false);
  const [locked, setLocked] = useState(false);
  const [override, setOverride] = useState<{ text: string; tone: "neutral" | "ok" | "warn" } | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!locked) return;
    const timer = window.setTimeout(() => setLocked(false), portalConfig.attendanceCooldownMs);
    return () => window.clearTimeout(timer);
  }, [locked]);

  if (!user) return null;

  const view = override ?? fenceCopy(phase);
  const allowed = fenceAllows(phase) && !pending && !locked;
  const showRecheck = phase.kind === "outside" || phase.kind === "denied" || phase.kind === "unsupported";

  const submit = async (type: AttendanceType) => {
    if (busy.current || locked || !fenceAllows(phase)) return;
    busy.current = true;
    setPending(true);
    setOverride({ text: "Processing…", tone: "neutral" });
    try {
      const gate = await confirm();
      if (!gate.allowed) {
        setOverride(null);
        return;
      }
      const stamp = clientStamp();
      const result = await submitAttendance({
        type,
        userName: user.name,
        date: stamp.date,
        time: stamp.time,
        coordinates: gate.coords,
      });
      setOverride({ text: result.message, tone: result.ok ? "ok" : "warn" });
      notify({
        title: result.ok ? (type === "in" ? "Check-in" : "Check-out") : "Not recorded",
        body: result.message,
      });
      setLocked(true);
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  return (
    <SurfaceCard className="mx-auto w-full max-w-md">
      <h1 className="text-center text-xl font-semibold leading-6">Online check-in</h1>
      <p className={cn("mt-3 text-center text-sm leading-6", toneClass[view.tone])} role="status" aria-live="polite">
        {view.text}
      </p>
      {bypass ? (
        <p className="mt-3 text-center text-sm font-semibold text-ok">Bypass active</p>
      ) : null}
      <div className="mt-5 flex flex-col gap-2">
        <Button variant="success" disabled={!allowed} onClick={() => void submit("in")}>
          Check in
        </Button>
        <Button variant="secondary" disabled={!allowed} onClick={() => void submit("out")}>
          Check out
        </Button>
        {showRecheck ? (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setOverride(null);
              void recheck();
            }}
          >
            Check location again
          </Button>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
