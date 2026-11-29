import type { SystemIdentity } from "@/lib/navigation/detail-links";

// Query of /api/stations: detail views ask only for the stations of their system (any planet of it).
export function stationsApiUrl({
  system,
  cacheOnly,
  limit,
}: Readonly<{ system?: SystemIdentity; cacheOnly?: boolean; limit?: number }> = {}) {
  const params = new URLSearchParams();
  if (limit) params.set("limit", String(limit));
  if (cacheOnly) params.set("cacheOnly", "1");
  if (system) {
    params.set("systemPortal", system.portal.toUpperCase());
    params.set("galaxy", String(system.galaxy));
  }
  const query = params.toString();
  return query ? `/api/stations?${query}` : "/api/stations";
}

export function stationsApiSystem(url: string): SystemIdentity | undefined {
  const params = new URL(url).searchParams;
  const portal = params.get("systemPortal")?.toUpperCase() ?? "";
  const galaxy = params.get("galaxy") ?? "";
  if (!/^[0-9A-F]{12}$/.test(portal) || !/^\d{1,3}$/.test(galaxy) || Number(galaxy) > 255) return undefined;
  return { portal, galaxy: Number(galaxy) };
}

// "limit" asks for the newest stations only, so a list can show its first page while the full one is on its way.
export function stationsApiLimit(url: string): number | undefined {
  const limit = new URL(url).searchParams.get("limit") ?? "";
  return /^[1-9]\d{0,3}$/.test(limit) ? Number(limit) : undefined;
}
