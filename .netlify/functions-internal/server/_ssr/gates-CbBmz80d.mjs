import { i as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { a as portalConfig, n as cn, u as usePortalStore } from "./store-DcIkciIH.mjs";
import { b as Link, p as useRouterState, x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { c as LogOut, d as ClipboardList, o as Moon, r as Sun, u as Clock } from "../_libs/lucide-react.mjs";
import { r as buttonClass } from "./router-DgrGNLdp.mjs";
import { t as BootScreen } from "./BootScreen-BWx7aFMh.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/gates-CbBmz80d.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function NavLink({ to, children }) {
	const active = useRouterState({ select: (state) => state.location.pathname }) === to;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to,
		"aria-current": active ? "page" : void 0,
		className: cn(buttonClass({ variant: active ? "primary" : "ghost" }), "w-full min-w-0 sm:w-auto"),
		children
	});
}
function AppShell({ children }) {
	const user = usePortalStore((state) => state.user);
	const resolvedTheme = usePortalStore((state) => state.resolvedTheme);
	const setTheme = usePortalStore((state) => state.setTheme);
	const logout = usePortalStore((state) => state.logout);
	const sessionWarning = usePortalStore((state) => state.sessionWarning);
	const [signingOut, setSigningOut] = (0, import_react.useState)(false);
	const dark = resolvedTheme === "dark";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex w-full max-w-6xl flex-col gap-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "nav-sticky flex flex-col gap-2 rounded-card border border-border bg-surface p-2.5 shadow-card sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2 sm:flex",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(NavLink, {
						to: "/tasks",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, {
							className: "size-4 shrink-0",
							"aria-hidden": "true"
						}), "Tasks"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(NavLink, {
						to: "/attendance",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
							className: "size-4 shrink-0",
							"aria-hidden": "true"
						}), "Attendance"]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2 sm:flex",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: cn(buttonClass({ variant: "secondary" }), "w-full min-w-0 sm:w-auto"),
						"aria-label": "Switch color theme",
						onClick: () => setTheme(dark ? "light" : "dark"),
						children: [dark ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
							className: "size-4 shrink-0",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
							className: "size-4 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "truncate",
							children: [
								portalConfig.greeting,
								" - ",
								user?.name
							]
						})]
					}), portalConfig.enableLogout ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: cn(buttonClass({ variant: "ghost" }), "w-full sm:w-auto"),
						disabled: signingOut,
						onClick: () => {
							setSigningOut(true);
							logout();
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
							className: "size-4 shrink-0",
							"aria-hidden": "true"
						}), signingOut ? "Signing out…" : "Logout"]
					}) : null]
				})]
			}),
			sessionWarning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-control border border-warn-line bg-warn-soft px-3 py-2 text-sm leading-6 text-warn",
				role: "status",
				children: sessionWarning
			}) : null,
			children
		]
	});
}
function RequireSession({ children }) {
	const hydrated = usePortalStore((state) => state.hydrated);
	const user = usePortalStore((state) => state.user);
	if (!hydrated) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BootScreen, {});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/login" });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, { children });
}
function GuestOnly({ children }) {
	const hydrated = usePortalStore((state) => state.hydrated);
	const user = usePortalStore((state) => state.user);
	if (!hydrated) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BootScreen, {});
	if (user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/tasks" });
	return children;
}
//#endregion
export { RequireSession as n, GuestOnly as t };
