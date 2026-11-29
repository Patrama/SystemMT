import { createFileRoute, Navigate } from "@tanstack/react-router";
import { BootScreen } from "@/components/portal/BootScreen";
import { usePortalStore } from "@/lib/portal/store";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const hydrated = usePortalStore((state) => state.hydrated);
  const user = usePortalStore((state) => state.user);
  if (!hydrated) return <BootScreen />;
  return <Navigate to={user ? "/tasks" : "/login"} />;
}
