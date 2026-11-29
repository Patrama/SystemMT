import { n as cn } from "./store-DcIkciIH.mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/field-DeoMqMoj.js
var import_jsx_runtime = require_jsx_runtime();
var controlClass = "min-h-11 w-full min-w-0 rounded-control border border-border bg-card px-3 text-base text-fg shadow-inset outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60";
function FieldLabel({ htmlFor, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
		htmlFor,
		className: "text-sm font-semibold text-subtle",
		children
	});
}
function TextInput({ className, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		className: cn(controlClass, className),
		...props
	});
}
function TextArea({ className, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
		className: cn(controlClass, "min-h-16 py-2 leading-6", className),
		...props
	});
}
//#endregion
export { TextArea as n, TextInput as r, FieldLabel as t };
