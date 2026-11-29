import { n as clsx } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { t as create } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/store-DcIkciIH.js
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
/** Tunables for the System-MT portal. Column names and timings live here so the UI does not hardcode the gateway contract. */
var portalConfig = {
	appName: "System-MT",
	gatewayUrl: "https://mts-phi.vercel.app",
	placeholderToken: "secure_session_token_placeholder",
	greeting: "Hallo",
	defaultTheme: "light",
	enableLogout: true,
	themeColor: {
		light: "#eef1f6",
		dark: "#0b1020"
	},
	office: {
		latitude: -7.2423393,
		longitude: 112.6379209,
		radiusMeters: 20
	},
	geo: {
		earthRadiusMeters: 6371e3,
		enableHighAccuracy: true,
		timeoutMs: 1e4,
		confirmTimeoutMs: 8e3,
		maximumAgeMs: 6e4
	},
	sessionTtlMs: 288e5,
	sessionPollMs: 6e4,
	sessionFailuresBeforeWarn: 5,
	taskCacheTtlMs: 3e5,
	attendanceCooldownMs: 1e4,
	upload: {
		maxImageEdgePx: 1600,
		jpegQuality: .72,
		maxRawBytes: 32e5,
		maxDataUrlChars: 35e5
	},
	timeouts: {
		login: 1e4,
		session: 16e3,
		tasks: 12e3,
		attendance: 12e3,
		upload: 2e4,
		logout: 1e4
	},
	storageKeys: {
		session: "enterprise_session",
		tasks: "tasks_cache",
		theme: "app_theme",
		collapsePrefix: "collapsed_tasks_"
	},
	routes: {
		login: "/api/login",
		session: "/api/session",
		logout: "/api/logout",
		tasks: "/api/tasks",
		absence: "/api/absence",
		upload: "/api/upload"
	},
	actions: {
		login: "login",
		uploadProof: "uploadProof",
		checkInOrOut: "checkInOrOut"
	},
	messageFields: [
		"message",
		"error",
		"details"
	],
	doneValues: [
		"true",
		"yes",
		"checked"
	],
	taskFields: {
		done: ["Done", "done"],
		team: ["Team", "team"],
		date: ["Date", "date"],
		hours: ["Hours", "hours"],
		note: ["Note", "note"],
		client: ["Client Name", "clientName"],
		task: ["Task", "task"],
		contact: ["Client Contact Person"],
		location: ["Location"],
		maxPhotos: ["MaxPhotos", "maxPhotos"]
	},
	copy: {
		blankCredentials: "User ID and PIN cannot be blank.",
		authFailed: "Authentication failed.",
		authIncomplete: "Sign-in succeeded but the account record was incomplete.",
		gatewayLink: "Failed to establish a link to the logic gateway.",
		signedOut: "This account was signed out.",
		sessionUnconfirmed: "Working from the saved session. The server could not be reached.",
		syncingTasks: "Synchronizing task queue…",
		emptyTasks: "No current tasks assigned to your scope.",
		tasksFailed: "Could not refresh tasks.",
		noNote: "No explicit warnings attached.",
		importantNote: "Important note",
		fileRequired: "Please attach a file before submitting.",
		fileUnreadable: "Could not read the selected file. Try a different file.",
		uploadFailed: "Upload rejected. Try again.",
		uploadOk: "Proof uploaded successfully.",
		missingClient: "This task has no client name, so proof cannot be filed.",
		attendanceFailed: "Attendance could not be recorded.",
		connectionFailed: "Connection failed. Try again.",
		timedOut: "The server took too long to respond. Try again.",
		locationDenied: "Location access is off. Enable it and try again.",
		locationUnsupported: "This browser cannot verify location."
	}
};
function asRecord(value) {
	if (!value || typeof value !== "object" || Array.isArray(value)) return null;
	return value;
}
/** Login uses `error`, attendance uses `message`, upload failures use `details`. */
function readMessage(value, fallback) {
	const record = asRecord(value);
	if (!record) return fallback;
	for (const key of portalConfig.messageFields) {
		const item = record[key];
		if (typeof item === "string" && item.trim()) return item.trim();
	}
	return fallback;
}
function text(value) {
	if (typeof value === "string") return value.trim();
	if (typeof value === "number" && Number.isFinite(value)) return String(value);
	return "";
}
/** Sheets sometimes stores checkbox cells as real booleans and sometimes as "TRUE". */
function readBypass(value) {
	if (typeof value === "boolean") return value;
	if (typeof value === "number") return value !== 0;
	if (typeof value === "string") return value.trim().toUpperCase() === "TRUE";
	return false;
}
function normalizeUser(value) {
	if (!value || typeof value !== "object" || Array.isArray(value)) return null;
	const row = value;
	const id = text(row.id);
	const name = text(row.name);
	if (!id || !name) return null;
	const team = text(row.team ?? row.Team);
	return {
		id,
		name,
		bypass: readBypass(row.bypass ?? row.Bypass),
		loginStatus: readBypass(row.loginStatus),
		team
	};
}
function isBypassActive(user) {
	return Boolean(user?.bypass);
}
async function postGateway(path, body, timeoutMs) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const response = await fetch(`${portalConfig.gatewayUrl}${path}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
			signal: controller.signal
		});
		const data = await response.json().catch(() => null);
		return {
			ok: response.ok,
			status: response.status,
			data
		};
	} catch (error) {
		return {
			ok: false,
			status: 0,
			data: { message: error instanceof DOMException && error.name === "AbortError" ? portalConfig.copy.timedOut : portalConfig.copy.connectionFailed }
		};
	} finally {
		clearTimeout(timer);
	}
}
async function loginRequest(userId, pin) {
	const result = await postGateway(portalConfig.routes.login, {
		action: portalConfig.actions.login,
		userId,
		pin
	}, portalConfig.timeouts.login);
	const data = asRecord(result.data);
	if (result.ok && data?.success === true) {
		const user = normalizeUser(data.user);
		if (!user) return {
			ok: false,
			message: portalConfig.copy.authIncomplete
		};
		return {
			ok: true,
			user,
			token: typeof data.token === "string" ? data.token : portalConfig.placeholderToken
		};
	}
	return {
		ok: false,
		message: readMessage(result.data, portalConfig.copy.authFailed)
	};
}
async function checkSession(userId) {
	const result = await postGateway(portalConfig.routes.session, { userId }, portalConfig.timeouts.session);
	const flag = asRecord(result.data)?.isLoggedIn;
	if (flag === true) return {
		kind: "in",
		user: normalizeUser(asRecord(result.data)?.user)
	};
	if (flag === false) return { kind: "out" };
	return { kind: "unknown" };
}
async function logoutRequest(userId) {
	await postGateway(portalConfig.routes.logout, { userId }, portalConfig.timeouts.logout);
}
async function fetchTasks(user) {
	const result = await postGateway(portalConfig.routes.tasks, {
		userName: user.name,
		userTeam: user.team
	}, portalConfig.timeouts.tasks);
	const data = asRecord(result.data);
	if (!result.ok || !data || !Array.isArray(data.tasks)) return {
		ok: false,
		message: readMessage(result.data, portalConfig.copy.tasksFailed)
	};
	return {
		ok: true,
		tasks: data.tasks.filter((item) => Boolean(item) && typeof item === "object" && !Array.isArray(item))
	};
}
async function submitAttendance(input) {
	const result = await postGateway(portalConfig.routes.absence, {
		action: portalConfig.actions.checkInOrOut,
		...input
	}, portalConfig.timeouts.attendance);
	const data = asRecord(result.data);
	const ok = result.ok && data?.success === true;
	return {
		ok,
		message: readMessage(result.data, ok ? "Attendance recorded." : portalConfig.copy.attendanceFailed)
	};
}
async function uploadProof(input) {
	const result = await postGateway(portalConfig.routes.upload, {
		action: portalConfig.actions.uploadProof,
		...input
	}, portalConfig.timeouts.upload);
	const success = asRecord(result.data)?.success;
	const ok = result.ok && success !== false;
	return {
		ok,
		message: readMessage(result.data, ok ? portalConfig.copy.uploadOk : portalConfig.copy.uploadFailed)
	};
}
function local() {
	try {
		if (typeof localStorage === "undefined") return null;
		return localStorage;
	} catch {
		return null;
	}
}
function session() {
	try {
		if (typeof sessionStorage === "undefined") return null;
		return sessionStorage;
	} catch {
		return null;
	}
}
function readThemeChoice() {
	const stored = local()?.getItem(portalConfig.storageKeys.theme);
	if (stored === "light" || stored === "dark" || stored === "auto") return stored;
	return portalConfig.defaultTheme;
}
function writeThemeChoice(choice) {
	local()?.setItem(portalConfig.storageKeys.theme, choice);
}
function readSession() {
	const store = local();
	if (!store) return null;
	const key = portalConfig.storageKeys.session;
	const raw = store.getItem(key);
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw);
		const user = normalizeUser(parsed.user);
		const timestamp = typeof parsed.timestamp === "number" ? parsed.timestamp : 0;
		if (!user || Date.now() - timestamp > portalConfig.sessionTtlMs) {
			store.removeItem(key);
			return null;
		}
		return {
			user,
			token: typeof parsed.token === "string" ? parsed.token : portalConfig.placeholderToken,
			timestamp
		};
	} catch {
		store.removeItem(key);
		return null;
	}
}
function writeSession(user, timestamp = Date.now(), token) {
	const existing = token ? null : readSession();
	const payload = {
		user,
		token: token || existing?.token || portalConfig.placeholderToken,
		timestamp
	};
	local()?.setItem(portalConfig.storageKeys.session, JSON.stringify(payload));
}
function readTaskCache() {
	const store = session();
	if (!store) return null;
	const key = portalConfig.storageKeys.tasks;
	const raw = store.getItem(key);
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw);
		if (!(typeof parsed.cachedAt === "number" && Date.now() - parsed.cachedAt <= portalConfig.taskCacheTtlMs) || !Array.isArray(parsed.tasks)) {
			store.removeItem(key);
			return null;
		}
		return parsed.tasks.filter((item) => Boolean(item) && typeof item === "object" && !Array.isArray(item));
	} catch {
		store.removeItem(key);
		return null;
	}
}
function writeTaskCache(tasks) {
	try {
		session()?.setItem(portalConfig.storageKeys.tasks, JSON.stringify({
			tasks,
			cachedAt: Date.now()
		}));
	} catch {}
}
function readCollapsed(userName) {
	const raw = local()?.getItem(portalConfig.storageKeys.collapsePrefix + userName);
	if (!raw) return {};
	try {
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
		const collapsed = {};
		for (const [key, value] of Object.entries(parsed)) if (value === true) collapsed[key] = true;
		return collapsed;
	} catch {
		return {};
	}
}
function writeCollapsed(userName, collapsed) {
	local()?.setItem(portalConfig.storageKeys.collapsePrefix + userName, JSON.stringify(collapsed));
}
function clearLocalSession() {
	local()?.removeItem(portalConfig.storageKeys.session);
	session()?.removeItem(portalConfig.storageKeys.tasks);
}
function resolveTheme(choice) {
	if (choice !== "auto") return choice;
	if (typeof window === "undefined") return "light";
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function applyTheme(choice) {
	const resolved = resolveTheme(choice);
	if (typeof document === "undefined") return resolved;
	const root = document.documentElement;
	root.setAttribute("data-theme", resolved);
	root.style.colorScheme = resolved;
	const meta = document.querySelector("meta[name=\"theme-color\"]");
	if (meta) meta.setAttribute("content", resolved === "dark" ? portalConfig.themeColor.dark : portalConfig.themeColor.light);
	return resolved;
}
/** Runs before first paint. Key and colors come from portalConfig so they cannot drift. */
function themeBootScript() {
	return `(function(){try{var stored=localStorage.getItem(${JSON.stringify(portalConfig.storageKeys.theme)})||${JSON.stringify(portalConfig.defaultTheme)};var isDark=stored==="dark"||(stored==="auto"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var theme=isDark?"dark":"light";var root=document.documentElement;root.setAttribute("data-theme",theme);root.style.colorScheme=theme;var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",isDark?${JSON.stringify(portalConfig.themeColor.dark)}:${JSON.stringify(portalConfig.themeColor.light)});}catch(e){}})();`;
}
var sessionEpoch = 0;
function currentSessionEpoch() {
	return sessionEpoch;
}
var usePortalStore = create((set, get) => ({
	hydrated: false,
	user: null,
	themeChoice: portalConfig.defaultTheme,
	resolvedTheme: "light",
	tasks: [],
	tasksReady: false,
	tasksStale: false,
	tasksMessage: null,
	tasksLoading: false,
	collapsed: {},
	notice: null,
	sessionWarning: null,
	hydrate: () => {
		if (get().hydrated) return;
		const themeChoice = readThemeChoice();
		const resolvedTheme = applyTheme(themeChoice);
		const session = readSession();
		if (!session) {
			set({
				hydrated: true,
				themeChoice,
				resolvedTheme
			});
			return;
		}
		const cached = readTaskCache();
		set({
			hydrated: true,
			user: session.user,
			themeChoice,
			resolvedTheme,
			tasks: cached ?? [],
			tasksReady: Boolean(cached),
			collapsed: readCollapsed(session.user.name)
		});
		const ticket = ++sessionEpoch;
		const userId = session.user.id;
		(async () => {
			const verdict = await checkSession(userId);
			if (ticket !== sessionEpoch) return;
			if (verdict.kind === "out") {
				get().endSession(null);
				return;
			}
			if (verdict.kind === "in" && verdict.user) get().applyRemoteUser(verdict.user);
		})();
	},
	login: async (userId, pin) => {
		const ticket = ++sessionEpoch;
		const result = await loginRequest(userId, pin);
		if (ticket !== sessionEpoch) return portalConfig.copy.authFailed;
		if (!result.ok) return result.message;
		writeSession(result.user, Date.now(), result.token);
		const cached = readTaskCache();
		set({
			user: result.user,
			tasks: cached ?? [],
			tasksReady: Boolean(cached),
			tasksStale: false,
			tasksMessage: null,
			collapsed: readCollapsed(result.user.name),
			sessionWarning: null
		});
		return null;
	},
	logout: async () => {
		if (!portalConfig.enableLogout) return;
		const userId = get().user?.id;
		sessionEpoch += 1;
		if (userId) await logoutRequest(userId);
		clearLocalSession();
		set({
			user: null,
			tasks: [],
			tasksReady: false,
			tasksStale: false,
			tasksMessage: null,
			tasksLoading: false,
			collapsed: {},
			sessionWarning: null,
			notice: null
		});
	},
	endSession: (notice) => {
		sessionEpoch += 1;
		clearLocalSession();
		set({
			user: null,
			tasks: [],
			tasksReady: false,
			tasksStale: false,
			tasksMessage: null,
			tasksLoading: false,
			collapsed: {},
			sessionWarning: null,
			notice
		});
	},
	applyRemoteUser: (user) => {
		const current = get().user;
		if (!current || !user) return;
		const next = {
			...current,
			...user,
			id: user.id || current.id
		};
		const existing = readSession();
		if (existing) writeSession(next, existing.timestamp);
		set({
			user: next,
			sessionWarning: null
		});
	},
	refreshTasks: async () => {
		const user = get().user;
		if (!user || get().tasksLoading) return;
		set({ tasksLoading: true });
		try {
			const result = await fetchTasks(user);
			if (get().user?.id !== user.id) return;
			if (result.ok) {
				writeTaskCache(result.tasks);
				set({
					tasks: result.tasks,
					tasksReady: true,
					tasksStale: false,
					tasksMessage: null
				});
				return;
			}
			set({
				tasksReady: true,
				tasksStale: get().tasks.length > 0,
				tasksMessage: result.message
			});
		} finally {
			if (get().user?.id === user.id) set({ tasksLoading: false });
		}
	},
	toggleCollapsed: (key) => {
		const user = get().user;
		if (!user) return;
		const collapsed = {
			...get().collapsed,
			[key]: !get().collapsed[key]
		};
		writeCollapsed(user.name, collapsed);
		set({ collapsed });
	},
	notify: (notice) => set({ notice }),
	dismissNotice: () => set({ notice: null }),
	setSessionWarning: (sessionWarning) => set({ sessionWarning }),
	setTheme: (choice) => {
		writeThemeChoice(choice);
		set({
			themeChoice: choice,
			resolvedTheme: applyTheme(choice)
		});
	}
}));
function syncAutoTheme() {
	const { themeChoice } = usePortalStore.getState();
	if (themeChoice !== "auto") return;
	usePortalStore.setState({ resolvedTheme: resolveTheme("auto") });
	applyTheme("auto");
}
//#endregion
export { portalConfig as a, themeBootScript as c, isBypassActive as i, uploadProof as l, cn as n, submitAttendance as o, currentSessionEpoch as r, syncAutoTheme as s, checkSession as t, usePortalStore as u };
