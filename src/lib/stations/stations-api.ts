import type { SystemIdentity } from "@/lib/navigation/detail-links";

// Query of /api/stations: detail views ask only for the stations of their system (any planet of it).
export function stationsApiUrl({ system, cacheOnly }: Readonly<{ system?: SystemIdentity; cacheOnly?: boolean }> = {}) {
  const params = new URLSearchParams();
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
