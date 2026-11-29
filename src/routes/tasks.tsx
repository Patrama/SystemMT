import { createFileRoute } from "@tanstack/react-router";
import { RequireSession } from "@/components/portal/gates";
import { TaskBoard } from "@/components/portal/TaskBoard";

export const Route = createFileRoute("/tasks")({
  component: TasksRoute,
});

function TasksRoute() {
  return (
    <RequireSession>
      <TaskBoard />
    </RequireSession>
  );
}
