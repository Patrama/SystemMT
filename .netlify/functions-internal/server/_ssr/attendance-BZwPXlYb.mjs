import { i as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { a as portalConfig, i as isBypassActive, n as cn, o as submitAttendance, u as usePortalStore } from "./store-DcIkciIH.mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { n as Button } from "./router-DgrGNLdp.mjs";
import { n as SurfaceCard } from "./BootScreen-BWx7aFMh.mjs";
import { n as RequireSession } from "./gates-CbBmz80d.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/attendance-BZwPXlYb.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function distanceMeters(lat1, lon1, lat2, lon2) {
	const radius = portalConfig.geo.earthRadiusMeters;
	const dLat = (lat2 - lat1) * Math.PI / 180;
	const dLon = (lon2 - lon1) * Math.PI / 180;
	const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
	return radius * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
function fenceAllows(phase) {
	return phase.kind === "inside" || phase.kind === "bypass";
}
function fenceCopy(phase) {
	switch (phase.kind) {
		case "checking": return {
			text: "Verifying location…",
			tone: "neutral"
		};
		case "bypass": return {
			text: "Location bypass is active.",
			tone: "ok"
		};
		case "inside": return {
			text: "Inside the office perimeter.",
			tone: "ok"
		};
		case "outside": return {
			text: `Outside the office perimeter. ${phase.distance.toFixed(1)} m away.`,
			tone: "warn"
		};
		case "denied": return {
			text: portalConfig.copy.locationDenied,
			tone: "warn"
		};
		case "unsupported": return {
			text: portalConfig.copy.locationUnsupported,
			tone: "warn"
		};
	}
}
function locate(timeoutMs) {
	return new Promise((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(resolve, reject, {
			enableHighAccuracy: portalConfig.geo.enableHighAccuracy,
			timeout: timeoutMs,
			maximumAge: portalConfig.geo.maximumAgeMs
		});
	});
}
async function readCoords(timeoutMs) {
	if (typeof navigator === "undefined" || !navigator.geolocation) return null;
	try {
		const position = await locate(timeoutMs);
		return {
			latitude: position.coords.latitude,
			longitude: position.coords.longitude
		};
	} catch {
		return null;
	}
}
async function probeFence(timeoutMs = portalConfig.geo.timeoutMs) {
	if (typeof navigator === "undefined" || !navigator.geolocation) return { kind: "unsupported" };
	try {
		const position = await locate(timeoutMs);
		const coords = {
			latitude: position.coords.latitude,
			longitude: position.coords.longitude
		};
		const distance = distanceMeters(coords.latitude, coords.longitude, portalConfig.office.latitude, portalConfig.office.longitude);
		if (distance <= portalConfig.office.radiusMeters) return {
			kind: "inside",
			coords,
			distance
		};
		return {
			kind: "outside",
			coords,
			distance
		};
	} catch {
		return { kind: "denied" };
	}
}
function useGeofence(bypass) {
	const [phase, setPhase] = (0, import_react.useState)(bypass ? { kind: "bypass" } : { kind: "checking" });
	(0, import_react.useEffect)(() => {
		if (bypass) {
			setPhase({ kind: "bypass" });
			return;
		}
		let cancel = false;
		setPhase({ kind: "checking" });
		probeFence().then((next) => {
			if (!cancel) setPhase(next);
		});
		return () => {
			cancel = true;
		};
	}, [bypass]);
	return {
		phase,
		recheck: (0, import_react.useCallback)(async () => {
			if (bypass) {
				setPhase({ kind: "bypass" });
				return;
			}
			setPhase({ kind: "checking" });
			setPhase(await probeFence());
		}, [bypass]),
		confirm: (0, import_react.useCallback)(async () => {
			if (bypass) return {
				allowed: true,
				coords: await readCoords(portalConfig.geo.confirmTimeoutMs)
			};
			const next = await probeFence(portalConfig.geo.confirmTimeoutMs);
			setPhase(next);
			if (next.kind === "inside") return {
				allowed: true,
				coords: next.coords
			};
			return {
				allowed: false,
				coords: null
			};
		}, [bypass])
	};
}
/** Client clock sent with attendance. The sheet stores GMT+7 itself and ignores these. */
function clientStamp(now = /* @__PURE__ */ new Date()) {
	return {
		date: `${String(now.getDate()).padStart(2, "0")} / ${String(now.getMonth() + 1).padStart(2, "0")}`,
		time: now.toLocaleTimeString("en-GB")
	};
}
var toneClass = {
	neutral: "text-subtle",
	ok: "text-ok",
	warn: "text-warn"
};
function AttendancePanel() {
	const user = usePortalStore((state) => state.user);
	const notify = usePortalStore((state) => state.notify);
	const bypass = isBypassActive(user);
	const { phase, confirm, recheck } = useGeofence(bypass);
	const [pending, setPending] = (0, import_react.useState)(false);
	const [locked, setLocked] = (0, import_react.useState)(false);
	const [override, setOverride] = (0, import_react.useState)(null);
	const busy = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		if (!locked) return;
		const timer = window.setTimeout(() => setLocked(false), portalConfig.attendanceCooldownMs);
		return () => window.clearTimeout(timer);
	}, [locked]);
	if (!user) return null;
	const view = override ?? fenceCopy(phase);
	const allowed = fenceAllows(phase) && !pending && !locked;
	const showRecheck = phase.kind === "outside" || phase.kind === "denied" || phase.kind === "unsupported";
	const submit = async (type) => {
		if (busy.current || locked || !fenceAllows(phase)) return;
		busy.current = true;
		setPending(true);
		setOverride({
			text: "Processing…",
			tone: "neutral"
		});
		try {
			const gate = await confirm();
			if (!gate.allowed) {
				setOverride(null);
				return;
			}
			const stamp = clientStamp();
			const result = await submitAttendance({
				type,
				userName: user.name,
				date: stamp.date,
				time: stamp.time,
				coordinates: gate.coords
			});
			setOverride({
				text: result.message,
				tone: result.ok ? "ok" : "warn"
			});
			notify({
				title: result.ok ? type === "in" ? "Check-in" : "Check-out" : "Not recorded",
				body: result.message
			});
			setLocked(true);
		} finally {
			busy.current = false;
			setPending(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SurfaceCard, {
		className: "mx-auto w-full max-w-md",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-center text-xl font-semibold leading-6",
				children: "Online check-in"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: cn("mt-3 text-center text-sm leading-6", toneClass[view.tone]),
				role: "status",
				"aria-live": "polite",
				children: view.text
			}),
			bypass ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-center text-sm font-semibold text-ok",
				children: "Bypass active"
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 flex flex-col gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "success",
						disabled: !allowed,
						onClick: () => void submit("in"),
						children: "Check in"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						disabled: !allowed,
						onClick: () => void submit("out"),
						children: "Check out"
					}),
					showRecheck ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						disabled: pending,
						onClick: () => {
							setOverride(null);
							recheck();
						},
						children: "Check location again"
					}) : null
				]
			})
		]
	});
}
function AttendanceRoute() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RequireSession, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AttendancePanel, {}) });
}
//#endregion
export { AttendanceRoute as component };
