import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { portalConfig } from "@/config/portal";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface";
import { TaskCard } from "@/components/portal/TaskCard";
import { usePortalStore } from "@/lib/portal/store";
import { isOpenTask, taskKey } from "@/lib/portal/tasks";

export function TaskBoard() {
  const tasks = usePortalStore((state) => state.tasks);
  const tasksReady = usePortalStore((state) => state.tasksReady);
  const tasksStale = usePortalStore((state) => state.tasksStale);
  const tasksMessage = usePortalStore((state) => state.tasksMessage);
  const tasksLoading = usePortalStore((state) => state.tasksLoading);
  const collapsed = usePortalStore((state) => state.collapsed);
  const refreshTasks = usePortalStore((state) => state.refreshTasks);
  const toggleCollapsed = usePortalStore((state) => state.toggleCollapsed);

  useEffect(() => {
    void refreshTasks();
  }, [refreshTasks]);

  const active = tasks.filter(isOpenTask);
  const showSync = tasksLoading && !tasksReady && active.length === 0;
  const showError = tasksReady && active.length === 0 && Boolean(tasksMessage) && !tasksStale;
  const showEmpty = tasksReady && active.length === 0 && !tasksMessage;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Tasks</h1>
        <Button variant="secondary" aria-label="Refresh tasks" disabled={tasksLoading} onClick={() => void refreshTasks()}>
          <RefreshCw className={tasksLoading ? "size-4 motion-safe:animate-spin" : "size-4"} aria-hidden="true" />
          Refresh
        </Button>
      </div>
      {tasksStale && tasksMessage ? (
        <p className="rounded-control border border-warn-line bg-warn-soft px-3 py-2 text-sm leading-6 text-warn" role="status">
          Showing saved tasks. {tasksMessage}
        </p>
      ) : null}
      {showSync ? (
        <SurfaceCard>
          <p className="text-center text-sm leading-6 text-subtle" role="status">
            {portalConfig.copy.syncingTasks}
          </p>
        </SurfaceCard>
      ) : null}
      {showError ? (
        <SurfaceCard>
          <p className="text-center text-sm leading-6 text-warn" role="status">
            {tasksMessage}
          </p>
        </SurfaceCard>
      ) : null}
      {showEmpty ? (
        <SurfaceCard>
          <p className="text-center text-sm leading-6 text-subtle">{portalConfig.copy.emptyTasks}</p>
        </SurfaceCard>
      ) : null}
      {active.length > 0 ? (
        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
          {active.map((task) => {
            const key = taskKey(task);
            return <TaskCard key={key} task={task} collapsed={collapsed[key] === true} onToggle={() => toggleCollapsed(key)} />;
          })}
        </div>
      ) : null}
    </div>
  );
}
