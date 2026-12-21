// Lists send every station, so each planet carries only what its card and the search read: the Almanac lines and
// the disc picture. The rest of the response (two thirds of it) stays in the cache.
export function stationPlanet(response: Record<string, unknown> | undefined) {
  if (!response) return null;
  const pictures = response.pictures as Record<string, unknown> | null | undefined;
  return {
    ...(response.lines === undefined ? {} : { lines: response.lines }),
    ...(typeof pictures?.disc === "string" ? { pictures: { disc: pictures.disc } } : {}),
  };
}
