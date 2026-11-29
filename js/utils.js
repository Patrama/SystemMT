/**
 * 🧰 SHARED UTILITIES
 * Consolidated helpers used across auth, tasks, and absence modules.
 * Keeping these in one place avoids the same logic being redefined
 * (and drifting out of sync) in multiple files.
 *
 * @format
 */

/**
 * Determines whether the current user has an active geofence bypass.
 * Handles the various shapes the backend might send (boolean, string "TRUE", etc).
 */
function isBypassActive() {
  const bypassValue = state.user?.bypass ?? state.user?.Bypass;
  return (
    Boolean(bypassValue) || String(bypassValue).toUpperCase() === "TRUE"
  );
}

/**
 * Haversine distance between two lat/lon points, in meters.
 */
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Normalizes a raw string into a usable https:// URL, or "#" if empty.
 */
function normalizeUrl(value) {
  const urlValue = (value || "").trim();
  if (!urlValue || urlValue === "#") return "#";
  if (/^https?:\/\//i.test(urlValue)) return urlValue;
  return `https://${urlValue}`;
}
