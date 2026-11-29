import { createFileRoute } from "@tanstack/react-router";
import { BootScreen } from "@/components/portal/BootScreen";
import { PortalRedirect, portalPaths } from "@/lib/portal/nav";
import { usePortalStore } from "@/lib/portal/store";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const hydrated = usePortalStore((state) => state.hydrated);
  const user = usePortalStore((state) => state.user);
  if (!hydrated) return <BootScreen />;
  return <PortalRedirect to={user ? portalPaths.tasks : portalPaths.login} />;
}
