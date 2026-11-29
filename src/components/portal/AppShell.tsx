import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardList, Clock, LogOut, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { portalConfig } from "@/config/portal";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { usePortalStore } from "@/lib/portal/store";

function NavLink({ to, children }: { to: "/tasks" | "/attendance"; children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const active = pathname === to;
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cn(buttonClass({ variant: active ? "primary" : "ghost" }), "w-full min-w-0 sm:w-auto")}
    >
      {children}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const user = usePortalStore((state) => state.user);
  const resolvedTheme = usePortalStore((state) => state.resolvedTheme);
  const setTheme = usePortalStore((state) => state.setTheme);
  const logout = usePortalStore((state) => state.logout);
  const sessionWarning = usePortalStore((state) => state.sessionWarning);
  const [signingOut, setSigningOut] = useState(false);
  const dark = resolvedTheme === "dark";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <nav className="nav-sticky flex flex-col gap-2 rounded-card border border-border bg-surface p-2.5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <NavLink to="/tasks">
            <ClipboardList className="size-4 shrink-0" aria-hidden="true" />
            Tasks
          </NavLink>
          <NavLink to="/attendance">
            <Clock className="size-4 shrink-0" aria-hidden="true" />
            Attendance
          </NavLink>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            className={cn(buttonClass({ variant: "secondary" }), "w-full min-w-0 sm:w-auto")}
            aria-label="Switch color theme"
            onClick={() => setTheme(dark ? "light" : "dark")}
          >
            {dark ? <Sun className="size-4 shrink-0" aria-hidden="true" /> : <Moon className="size-4 shrink-0" aria-hidden="true" />}
            <span className="truncate">
              {portalConfig.greeting} - {user?.name}
            </span>
          </button>
          {portalConfig.enableLogout ? (
            <button
              type="button"
              className={cn(buttonClass({ variant: "ghost" }), "w-full sm:w-auto")}
              disabled={signingOut}
              onClick={() => {
                setSigningOut(true);
                void logout();
              }}
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              {signingOut ? "Signing out…" : "Logout"}
            </button>
          ) : null}
        </div>
      </nav>
      {sessionWarning ? (
        <p className="rounded-control border border-warn-line bg-warn-soft px-3 py-2 text-sm leading-6 text-warn" role="status">
          {sessionWarning}
        </p>
      ) : null}
      {children}
    </div>
  );
}
