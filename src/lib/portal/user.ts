import type { PortalUser } from "@/lib/portal/types";

function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

/** Sheets sometimes stores checkbox cells as real booleans and sometimes as "TRUE". */
export function readBypass(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") return value.trim().toUpperCase() === "TRUE";
  return false;
}

export function normalizeUser(value: unknown): PortalUser | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const id = text(row.id);
  const name = text(row.name);
  if (!id || !name) return null;
  const team = text(row.team ?? row.Team);
  return {
    id,
    name,
    bypass: readBypass(row.bypass ?? row.Bypass),
    loginStatus: readBypass(row.loginStatus),
    team,
  };
}

export function isBypassActive(user: PortalUser | null): boolean {
  return Boolean(user?.bypass);
}
