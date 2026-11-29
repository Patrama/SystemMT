import { a as portalConfig, n as cn } from "./store-DcIkciIH.mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/BootScreen-BWx7aFMh.js
var import_jsx_runtime = require_jsx_runtime();
function SurfaceCard({ className, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: cn("rounded-card border border-border bg-surface p-4 shadow-card sm:p-5", className),
		children
	});
}
function BootScreen() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mx-auto flex min-h-[70vh] w-full max-w-md items-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SurfaceCard, {
			className: "w-full text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold text-subtle",
				children: portalConfig.appName
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-base text-fg",
				role: "status",
				children: "Loading…"
			})]
		})
	});
}
//#endregion
export { SurfaceCard as n, BootScreen as t };
