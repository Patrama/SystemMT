import { portalConfig } from "@/config/portal";
import { SurfaceCard } from "@/components/ui/surface";

export function BootScreen() {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md items-center">
      <SurfaceCard className="w-full text-center">
        <p className="text-sm font-semibold text-subtle">{portalConfig.appName}</p>
        <p className="mt-2 text-base text-fg" role="status">
          Loading…
        </p>
      </SurfaceCard>
    </div>
  );
}
