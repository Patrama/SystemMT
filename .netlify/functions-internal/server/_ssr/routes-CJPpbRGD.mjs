import { u as usePortalStore } from "./store-DcIkciIH.mjs";
import { x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { t as BootScreen } from "./BootScreen-BWx7aFMh.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CJPpbRGD.js
var import_jsx_runtime = require_jsx_runtime();
function Home() {
	const hydrated = usePortalStore((state) => state.hydrated);
	const user = usePortalStore((state) => state.user);
	if (!hydrated) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BootScreen, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: user ? "/tasks" : "/login" });
}
//#endregion
export { Home as component };
