import { portalConfig } from "@/config/portal";
import type { TaskRecord } from "@/lib/portal/types";

export function field(task: TaskRecord, keys: readonly string[]): string {
  for (const key of keys) {
    const value = task[key];
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return "";
}

export function isOpenTask(task: TaskRecord): boolean {
  const done = field(task, portalConfig.taskFields.done).toLowerCase();
  return !portalConfig.doneValues.includes(done);
}

export function taskKey(task: TaskRecord): string {
  return [
    field(task, portalConfig.taskFields.client),
    field(task, portalConfig.taskFields.task),
    field(task, portalConfig.taskFields.date),
  ].join("||");
}

export function otherTeammates(task: TaskRecord, userName: string): string {
  const raw = field(task, portalConfig.taskFields.team);
  if (!raw) return "";
  const self = userName.toLowerCase();
  return raw
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name && name.toLowerCase() !== self)
    .join(" · ");
}

export function maxPhotos(task: TaskRecord): string {
  return field(task, portalConfig.taskFields.maxPhotos) || "1";
}

/** http(s) only. Rejects javascript: and other schemes from sheet cells. */
export function normalizeUrl(value: string): string | null {
  const url = value.trim();
  if (!url || url === "#") return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return null;
  return `https://${url}`;
}
