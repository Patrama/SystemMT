import { AttendancePanel } from "@/components/portal/AttendancePanel";
import { BootScreen } from "@/components/portal/BootScreen";
import { GuestOnly, RequireSession } from "@/components/portal/gates";
import { LoginForm } from "@/components/portal/LoginForm";
import { NoticeDialog } from "@/components/portal/NoticeDialog";
import { PortalRuntime } from "@/components/portal/PortalRuntime";
import { TaskBoard } from "@/components/portal/TaskBoard";
import { HashPortalNav, PortalRedirect, portalPaths, usePortalNav } from "@/lib/portal/nav";
import { usePortalStore } from "@/lib/portal/store";

function PagesScreen() {
  const { path } = usePortalNav();
  const hydrated = usePortalStore((state) => state.hydrated);
  const user = usePortalStore((state) => state.user);
  if (!hydrated) return <BootScreen />;
  if (path === portalPaths.home) {
    return <PortalRedirect to={user ? portalPaths.tasks : portalPaths.login} />;
  }
  if (path === portalPaths.login) {
    return (
      <GuestOnly>
        <LoginForm />
      </GuestOnly>
    );
  }
  if (path === portalPaths.attendance) {
    return (
      <RequireSession>
        <AttendancePanel />
      </RequireSession>
    );
  }
  return (
    <RequireSession>
      <TaskBoard />
    </RequireSession>
  );
}

export function PagesApp() {
  return (
    <HashPortalNav>
      <PortalRuntime />
      <PagesScreen />
      <NoticeDialog />
    </HashPortalNav>
  );
}
