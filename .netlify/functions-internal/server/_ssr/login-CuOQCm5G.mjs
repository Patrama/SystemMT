import { i as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { a as portalConfig, u as usePortalStore } from "./store-DcIkciIH.mjs";
import { S as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { n as Button } from "./router-DgrGNLdp.mjs";
import { n as SurfaceCard } from "./BootScreen-BWx7aFMh.mjs";
import { t as GuestOnly } from "./gates-CbBmz80d.mjs";
import { r as TextInput, t as FieldLabel } from "./field-DeoMqMoj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/login-CuOQCm5G.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LoginForm() {
	const login = usePortalStore((state) => state.login);
	const navigate = useNavigate();
	const [userId, setUserId] = (0, import_react.useState)("");
	const [pin, setPin] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [pending, setPending] = (0, import_react.useState)(false);
	const onSubmit = async (event) => {
		event.preventDefault();
		const id = userId.trim();
		const secret = pin.trim();
		if (!id || !secret) {
			setError(portalConfig.copy.blankCredentials);
			return;
		}
		setPending(true);
		setError("");
		try {
			const message = await login(id, secret);
			if (message) {
				setError(message);
				return;
			}
			await navigate({ to: "/tasks" });
		} catch {
			setError(portalConfig.copy.gatewayLink);
		} finally {
			setPending(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mx-auto flex w-full max-w-md pt-10 sm:pt-16",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SurfaceCard, {
			className: "w-full",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-5 flex flex-col items-center gap-3 text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "grid size-11 place-items-center rounded-control bg-primary text-sm font-bold text-primary-fg",
					children: "MT"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold leading-6",
					children: "System authentication"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm leading-6 text-subtle",
					children: "Use your assigned user ID and security PIN to continue."
				})] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "flex flex-col gap-3",
				onSubmit: (event) => void onSubmit(event),
				noValidate: true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldLabel, {
							htmlFor: "login-uid",
							children: "User ID"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
							id: "login-uid",
							name: "username",
							autoComplete: "username",
							autoCapitalize: "none",
							spellCheck: false,
							value: userId,
							disabled: pending,
							onChange: (event) => setUserId(event.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldLabel, {
							htmlFor: "login-pin",
							children: "Security PIN"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextInput, {
							id: "login-pin",
							name: "password",
							type: "password",
							inputMode: "numeric",
							autoComplete: "current-password",
							value: pin,
							disabled: pending,
							onChange: (event) => setPin(event.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						disabled: pending,
						children: pending ? "Signing in…" : "Sign in"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: error ? "text-center text-sm leading-6 text-warn" : "text-center text-sm leading-6 text-subtle",
						role: "status",
						"aria-live": "polite",
						children: error || (pending ? "Authenticating securely…" : "")
					})
				]
			})]
		})
	});
}
function LoginRoute() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GuestOnly, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoginForm, {}) });
}
//#endregion
export { LoginRoute as component };
