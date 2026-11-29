import { createFileRoute } from "@tanstack/react-router";
import { AttendancePanel } from "@/components/portal/AttendancePanel";
import { RequireSession } from "@/components/portal/gates";

export const Route = createFileRoute("/attendance")({
  component: AttendanceRoute,
});

function AttendanceRoute() {
  return (
    <RequireSession>
      <AttendancePanel />
    </RequireSession>
  );
}
