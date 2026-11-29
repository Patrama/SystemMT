import type { ReactNode } from "react";
import { AppShell } from "@/components/portal/AppShell";
import { BootScreen } from "@/components/portal/BootScreen";
import { PortalRedirect, portalPaths } from "@/lib/portal/nav";
import { usePortalStore } from "@/lib/portal/store";

export function RequireSession({ children }: { children: ReactNode }) {
  const hydrated = usePortalStore((state) => state.hydrated);
  const user = usePortalStore((state) => state.user);
  if (!hydrated) return <BootScreen />;
  if (!user) return <PortalRedirect to={portalPaths.login} />;
  return <AppShell>{children}</AppShell>;
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const hydrated = usePortalStore((state) => state.hydrated);
  const user = usePortalStore((state) => state.user);
  if (!hydrated) return <BootScreen />;
  if (user) return <PortalRedirect to={portalPaths.tasks} />;
  return children;
}
