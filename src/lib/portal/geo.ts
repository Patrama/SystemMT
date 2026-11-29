import { portalConfig } from "@/config/portal";
import type { Coords } from "@/lib/portal/types";

export type FencePhase =
  | { kind: "checking" }
  | { kind: "bypass" }
  | { kind: "inside"; coords: Coords; distance: number }
  | { kind: "outside"; coords: Coords; distance: number }
  | { kind: "denied" }
  | { kind: "unsupported" };

export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const radius = portalConfig.geo.earthRadiusMeters;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return radius * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function fenceAllows(phase: FencePhase): boolean {
  return phase.kind === "inside" || phase.kind === "bypass";
}

export function fenceCopy(phase: FencePhase): { text: string; tone: "neutral" | "ok" | "warn" } {
  switch (phase.kind) {
    case "checking":
      return { text: "Verifying location…", tone: "neutral" };
    case "bypass":
      return { text: "Location bypass is active.", tone: "ok" };
    case "inside":
      return { text: "Inside the office perimeter.", tone: "ok" };
    case "outside":
      return {
        text: `Outside the office perimeter. ${phase.distance.toFixed(1)} m away.`,
        tone: "warn",
      };
    case "denied":
      return { text: portalConfig.copy.locationDenied, tone: "warn" };
    case "unsupported":
      return { text: portalConfig.copy.locationUnsupported, tone: "warn" };
  }
}

function locate(timeoutMs: number): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: portalConfig.geo.enableHighAccuracy,
      timeout: timeoutMs,
      maximumAge: portalConfig.geo.maximumAgeMs,
    });
  });
}

export async function readCoords(timeoutMs: number): Promise<Coords | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return null;
  try {
    const position = await locate(timeoutMs);
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return null;
  }
}

export async function probeFence(timeoutMs: number = portalConfig.geo.timeoutMs): Promise<FencePhase> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return { kind: "unsupported" };
  try {
    const position = await locate(timeoutMs);
    const coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    const distance = distanceMeters(
      coords.latitude,
      coords.longitude,
      portalConfig.office.latitude,
      portalConfig.office.longitude,
    );
    if (distance <= portalConfig.office.radiusMeters) return { kind: "inside", coords, distance };
    return { kind: "outside", coords, distance };
  } catch {
    return { kind: "denied" };
  }
}
