import { i as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { a as portalConfig, l as uploadProof, n as cn, u as usePortalStore } from "./store-DcIkciIH.mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { a as Phone, f as ChevronDown, i as RefreshCw, l as House, n as Target, p as Calendar, s as MapPin } from "../_libs/lucide-react.mjs";
import { n as Button } from "./router-DgrGNLdp.mjs";
import { n as SurfaceCard } from "./BootScreen-BWx7aFMh.mjs";
import { n as RequireSession } from "./gates-CbBmz80d.mjs";
import { n as TextArea } from "./field-DeoMqMoj.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tasks-B2c2QFgo.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function field(task, keys) {
	for (const key of keys) {
		const value = task[key];
		if (value == null) continue;
		const text = String(value).trim();
		if (text) return text;
	}
	return "";
}
function isOpenTask(task) {
	const done = field(task, portalConfig.taskFields.done).toLowerCase();
	return !portalConfig.doneValues.includes(done);
}
function taskKey(task) {
	return [
		field(task, portalConfig.taskFields.client),
		field(task, portalConfig.taskFields.task),
		field(task, portalConfig.taskFields.date)
	].join("||");
}
function otherTeammates(task, userName) {
	const raw = field(task, portalConfig.taskFields.team);
	if (!raw) return "";
	const self = userName.toLowerCase();
	return raw.split(",").map((name) => name.trim()).filter((name) => name && name.toLowerCase() !== self).join(" · ");
}
function maxPhotos(task) {
	return field(task, portalConfig.taskFields.maxPhotos) || "1";
}
/** http(s) only. Rejects javascript: and other schemes from sheet cells. */
function normalizeUrl(value) {
	const url = value.trim();
	if (!url || url === "#") return null;
	if (/^https?:\/\//i.test(url)) return url;
	if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return null;
	return `https://${url}`;
}
function readAsDataUrl(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => {
			if (typeof reader.result === "string") resolve(reader.result);
			else reject(new Error(portalConfig.copy.fileUnreadable));
		};
		reader.onerror = () => reject(new Error(portalConfig.copy.fileUnreadable));
		reader.readAsDataURL(blob);
	});
}
function tooLargeError() {
	const label = (portalConfig.upload.maxRawBytes / 1048576).toFixed(1).replace(/\.0$/, "");
	return /* @__PURE__ */ new Error(`File is too large. Keep it under ${label} MB.`);
}
async function compressImage(file) {
	const bitmap = await createImageBitmap(file);
	try {
		const edge = portalConfig.upload.maxImageEdgePx;
		const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
		const width = Math.max(1, Math.round(bitmap.width * scale));
		const height = Math.max(1, Math.round(bitmap.height * scale));
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext("2d");
		if (!context) throw new Error(portalConfig.copy.fileUnreadable);
		context.fillStyle = "#ffffff";
		context.fillRect(0, 0, width, height);
		context.drawImage(bitmap, 0, 0, width, height);
		const blob = await new Promise((resolve) => {
			canvas.toBlob(resolve, "image/jpeg", portalConfig.upload.jpegQuality);
		});
		if (!blob) throw new Error(portalConfig.copy.fileUnreadable);
		return readAsDataUrl(blob);
	} finally {
		bitmap.close();
	}
}
async function fileToDataUrl(file) {
	let dataUrl;
	if (file.type.startsWith("image/")) try {
		dataUrl = await compressImage(file);
	} catch {
		if (file.size > portalConfig.upload.maxRawBytes) throw tooLargeError();
		dataUrl = await readAsDataUrl(file);
	}
	else {
		if (file.size > portalConfig.upload.maxRawBytes) throw tooLargeError();
		dataUrl = await readAsDataUrl(file);
	}
	if (dataUrl.length > portalConfig.upload.maxDataUrlChars) throw tooLargeError();
	return dataUrl;
}
function TaskCard({ task, collapsed, onToggle }) {
	const user = usePortalStore((state) => state.user);
	const notify = usePortalStore((state) => state.notify);
	const fileId = (0, import_react.useId)();
	const noteId = (0, import_react.useId)();
	const fileRef = (0, import_react.useRef)(null);
	const busy = (0, import_react.useRef)(false);
	const [file, setFile] = (0, import_react.useState)(null);
	const [notes, setNotes] = (0, import_react.useState)("");
	const [uploading, setUploading] = (0, import_react.useState)(false);
	if (!user) return null;
	const client = field(task, portalConfig.taskFields.client) || "N/A";
	const taskName = field(task, portalConfig.taskFields.task) || "N/A";
	const date = field(task, portalConfig.taskFields.date);
	const hours = field(task, portalConfig.taskFields.hours);
	const note = field(task, portalConfig.taskFields.note) || portalConfig.copy.noNote;
	const team = otherTeammates(task, user.name);
	const contact = normalizeUrl(field(task, portalConfig.taskFields.contact));
	const location = normalizeUrl(field(task, portalConfig.taskFields.location));
	const submit = async () => {
		if (busy.current) return;
		if (!file) {
			notify({
				title: "Proof needed",
				body: portalConfig.copy.fileRequired
			});
			return;
		}
		const clientName = field(task, portalConfig.taskFields.client);
		if (!clientName) {
			notify({
				title: "Cannot file proof",
				body: portalConfig.copy.missingClient
			});
			return;
		}
		setUploading(true);
		busy.current = true;
		try {
			const fileData = await fileToDataUrl(file);
			const result = await uploadProof({
				userName: user.name,
				clientName,
				employeeNotes: notes.trim(),
				fileData
			});
			notify({
				title: result.ok ? "Upload successful" : "Upload rejected",
				body: result.message
			});
			if (result.ok) {
				setNotes("");
				setFile(null);
				if (fileRef.current) fileRef.current.value = "";
			}
		} catch (error) {
			const body = error instanceof Error ? error.message : portalConfig.copy.fileUnreadable;
			notify({
				title: "Upload rejected",
				body
			});
		} finally {
			busy.current = false;
			setUploading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "task-card overflow-hidden rounded-card border border-border bg-surface shadow-card",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-stretch",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: "flex min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left",
				"aria-expanded": !collapsed,
				onClick: onToggle,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "grid min-w-0 flex-1 gap-2 sm:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex min-w-0 flex-col gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex min-w-0 items-center gap-2 text-sm font-semibold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, {
								className: "size-4 shrink-0 text-subtle",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-0 break-words",
								children: client
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex min-w-0 items-center gap-2 text-sm text-subtle",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, {
								className: "size-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-0 break-words",
								children: taskName
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex min-w-0 flex-col items-start gap-1 sm:items-end",
						children: [team ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "max-w-full break-words rounded-full border border-border bg-muted px-2 py-1 text-xs font-semibold text-subtle",
							children: team
						}) : null, date ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-center gap-1 text-xs text-subtle",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, {
								className: "size-3.5 shrink-0",
								"aria-hidden": "true"
							}), date]
						}) : null]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
					className: cn("mt-0.5 size-5 shrink-0 text-subtle transition-transform", collapsed && "-rotate-90"),
					"aria-hidden": "true"
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: cn("flex flex-col gap-3 border-t border-border bg-primary-soft px-4 py-3", collapsed && "hidden"),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-control border border-warn-line border-l-4 border-l-warn bg-warn-soft px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-bold tracking-wide text-warn uppercase",
						children: hours || portalConfig.copy.importantNote
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 break-words text-sm leading-6 text-fg",
						children: note
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LinkButton, {
						href: contact,
						label: "Contact",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
							className: "size-4",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LinkButton, {
						href: location,
						label: "Location",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
							className: "size-4",
							"aria-hidden": "true"
						}),
						secondary: true
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: fileId,
							className: "text-sm font-semibold text-subtle",
							children: [
								"Upload verification (max ",
								maxPhotos(task),
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: fileRef,
							id: fileId,
							className: "sr-only",
							type: "file",
							accept: "image/*,video/*",
							onChange: (event) => setFile(event.target.files?.[0] ?? null)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: fileId,
							className: "flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-control border border-border bg-card px-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "shrink-0 rounded-control bg-primary px-3 py-1.5 font-semibold text-primary-fg",
								children: "Choose file"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "min-w-0 truncate text-subtle",
								children: file?.name ?? "No file selected"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "sr-only",
							htmlFor: noteId,
							children: "Completion notes"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextArea, {
							id: noteId,
							value: notes,
							placeholder: "Write completion notes or validation remarks…",
							onChange: (event) => setNotes(event.target.value)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							disabled: uploading,
							onClick: () => void submit(),
							children: uploading ? "Uploading…" : "Submit verification"
						})
					]
				})
			]
		})]
	});
}
function LinkButton({ href, label, icon, secondary = false }) {
	const className = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold", secondary ? "border border-border bg-muted text-fg" : "bg-primary text-primary-fg", !href && "pointer-events-none opacity-60");
	if (!href) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className,
		"aria-disabled": "true",
		children: [icon, label]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
		className,
		href,
		target: "_blank",
		rel: "noreferrer",
		children: [icon, label]
	});
}
function TaskBoard() {
	const tasks = usePortalStore((state) => state.tasks);
	const tasksReady = usePortalStore((state) => state.tasksReady);
	const tasksStale = usePortalStore((state) => state.tasksStale);
	const tasksMessage = usePortalStore((state) => state.tasksMessage);
	const tasksLoading = usePortalStore((state) => state.tasksLoading);
	const collapsed = usePortalStore((state) => state.collapsed);
	const refreshTasks = usePortalStore((state) => state.refreshTasks);
	const toggleCollapsed = usePortalStore((state) => state.toggleCollapsed);
	(0, import_react.useEffect)(() => {
		refreshTasks();
	}, [refreshTasks]);
	const active = tasks.filter(isOpenTask);
	const showSync = tasksLoading && !tasksReady && active.length === 0;
	const showError = tasksReady && active.length === 0 && Boolean(tasksMessage) && !tasksStale;
	const showEmpty = tasksReady && active.length === 0 && !tasksMessage;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-lg font-semibold",
					children: "Tasks"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "secondary",
					"aria-label": "Refresh tasks",
					disabled: tasksLoading,
					onClick: () => void refreshTasks(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
						className: tasksLoading ? "size-4 motion-safe:animate-spin" : "size-4",
						"aria-hidden": "true"
					}), "Refresh"]
				})]
			}),
			tasksStale && tasksMessage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "rounded-control border border-warn-line bg-warn-soft px-3 py-2 text-sm leading-6 text-warn",
				role: "status",
				children: ["Showing saved tasks. ", tasksMessage]
			}) : null,
			showSync ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SurfaceCard, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-center text-sm leading-6 text-subtle",
				role: "status",
				children: portalConfig.copy.syncingTasks
			}) }) : null,
			showError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SurfaceCard, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-center text-sm leading-6 text-warn",
				role: "status",
				children: tasksMessage
			}) }) : null,
			showEmpty ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SurfaceCard, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-center text-sm leading-6 text-subtle",
				children: portalConfig.copy.emptyTasks
			}) }) : null,
			active.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 items-start gap-3 md:grid-cols-2",
				children: active.map((task) => {
					const key = taskKey(task);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskCard, {
						task,
						collapsed: collapsed[key] === true,
						onToggle: () => toggleCollapsed(key)
					}, key);
				})
			}) : null
		]
	});
}
function TasksRoute() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RequireSession, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaskBoard, {}) });
}
//#endregion
export { TasksRoute as component };
