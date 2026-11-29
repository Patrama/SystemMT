import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";

export const portalPaths = {
  home: "/",
  login: "/login",
  tasks: "/tasks",
  attendance: "/attendance",
} as const;

export type PortalPath = (typeof portalPaths)[keyof typeof portalPaths];

type NavApi = {
  path: PortalPath;
  go: (to: PortalPath) => void;
};

const NavContext = createContext<NavApi | null>(null);

export function usePortalNav(): NavApi {
  const value = useContext(NavContext);
  if (!value) throw new Error("Portal navigation is not mounted.");
  return value;
}

function normalizePath(value: string): PortalPath {
  const path = value.startsWith("/") ? value : `/${value}`;
  if (path === portalPaths.login || path === portalPaths.tasks || path === portalPaths.attendance) return path;
  return portalPaths.home;
}

export function TanstackPortalNav({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const go = useCallback(
    (to: PortalPath) => {
      void navigate({ to });
    },
    [navigate],
  );
  const value = useMemo(() => ({ path: normalizePath(pathname), go }), [pathname, go]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function pathFromHash(hash: string): PortalPath {
  const raw = hash.replace(/^#/, "").split("?")[0] || portalPaths.home;
  return normalizePath(raw);
}

export function HashPortalNav({ children }: { children: ReactNode }) {
  const [path, setPath] = useState<PortalPath>(() =>
    typeof window === "undefined" ? portalPaths.home : pathFromHash(window.location.hash),
  );

  useEffect(() => {
    const sync = () => setPath(pathFromHash(window.location.hash));
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = useCallback((to: PortalPath) => {
    const next = `#${to}`;
    if (window.location.hash !== next) window.location.hash = to;
    setPath(to);
  }, []);

  const value = useMemo(() => ({ path, go }), [path, go]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function PortalRedirect({ to }: { to: PortalPath }) {
  const { path, go } = usePortalNav();
  useEffect(() => {
    if (path !== to) go(to);
  }, [path, to, go]);
  return null;
}
