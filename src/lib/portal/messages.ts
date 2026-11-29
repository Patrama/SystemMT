import { portalConfig } from "@/config/portal";

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** Login uses `error`, attendance uses `message`, upload failures use `details`. */
export function readMessage(value: unknown, fallback: string): string {
  const record = asRecord(value);
  if (!record) return fallback;
  for (const key of portalConfig.messageFields) {
    const item = record[key];
    if (typeof item === "string" && item.trim()) return item.trim();
  }
  return fallback;
}
