"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { sortByCreatedAtDescending } from "@/lib/utils/created-at";
import { Sidebar, storePlanetCount } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { Hero } from "@/components/layout/hero";
import { AdminPanel } from "@/components/modals/admin-panel";
import { MemberProfilePanel } from "@/components/modals/member-profile-panel";
import { PlanetList } from "@/components/sections/planet-list";
import {
  PlanetDestinationCard,
  type PlanetDestination,
  type PlanetVisitControls,
} from "@/components/cards/planet-destination-card";
import { DetailSection } from "@/components/shared/detail-page";
import { Toast } from "@/components/shared/toast";
import { PlanetCard } from "@/components/modals/planet-card";
import type { AllianceMember, AllianceSettings } from "@/lib/members/access-store";
import { useLocale } from "@/components/providers/locale-provider";
import { Pagination, usePagination } from "@/components/shared/pagination";
import { planetSystemsPageSize } from "@/lib/navigation/pagination";
import { plantResourceKey } from "@/lib/planets/plant-products";
import {
  emptyPlanetFilterValues,
  hasActivePlanetFilters,
  PlanetActiveFilters,
  PlanetFilters,
  type PlanetFilterValues,
} from "@/components/forms/planet-filters";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

function planetMatchesSearch(planet: PlanetDestination, query: string) {
  return `${planet.almanacSearchIndex} ${planet.planetPortal} ${planet.almanacName ?? ""}`
    .toLocaleLowerCase()
    .includes(query);
}

function almanacFactValue(planet: PlanetDestination, label: string) {
  return planet.almanacFacts.find((fact) => fact.label === label)?.value;
}

function sizeValue(planet: PlanetDestination) {
  return almanacFactValue(planet, "planet.size");
}

function waterValue(planet: PlanetDestination) {
  return almanacFactValue(planet, "planet.water");
}

function weatherValue(planet: PlanetDestination) {
  return almanacFactValue(planet, "planet.weather");
}

function sentinelsValue(planet: PlanetDestination) {
  return almanacFactValue(planet, "planet.sentinels");
}

const systemFeatures = ["gas-giant", "atlas", "black-hole"] as const;

function systemFactValue(planet: PlanetDestination, label: string) {
  return planet.systemFacts.find((fact) => fact.label === label)?.value;
}

export function PlanetsPage({
  alliance,
  currentMember,
  planets: firstPlanets,
  almanacLookupFailed: firstLookupFailed,
  allDestinations,
  missionCount,
  stationCount,
  offlineCount,
  userCount,
  embedded = false,
  featuredPlanet,
  beforeSystem,
  featuredOnly = false,
}: Readonly<{
  alliance: AllianceSettings;
  currentMember: AllianceMember;
  planets: PlanetDestination[];
  almanacLookupFailed: boolean;
  /** When given, "planets" holds the first systems only and this brings all of them (null if it failed). */
  allDestinations?: Promise<{ planets: PlanetDestination[]; almanacLookupFailed: boolean } | null>;
  missionCount: number;
  stationCount: number;
  offlineCount?: number;
  userCount?: number;
  embedded?: boolean;
  featuredPlanet?: PlanetDestination;
  beforeSystem?: ReactNode;
  featuredOnly?: boolean;
}>) {
  const { t, systemLabel } = useLocale();
  const [renderedAt] = useState(() => Date.now());
  const [all, setAll] = useState<{ planets: PlanetDestination[]; almanacLookupFailed: boolean } | null>(null);
  const [allFailed, setAllFailed] = useState(false);
  useEffect(() => {
    let active = true;
    void allDestinations?.then((result) => {
      if (!active) return;
      if (result) setAll(result);
      setAllFailed(!result);
    });
    return () => {
      active = false;
    };
  }, [allDestinations]);
  // True while only the first systems are here: filters, search, pages and totals wait for the rest.
  const partial = Boolean(allDestinations) && !all;
  const planets = (allDestinations && all?.planets) || firstPlanets;
  const almanacLookupFailed = (allDestinations && all?.almanacLookupFailed) || firstLookupFailed;
  useEffect(() => {
    if (!embedded && !partial && !almanacLookupFailed) storePlanetCount(planets.length);
  }, [almanacLookupFailed, embedded, partial, planets.length]);
  const [pageMember, setPageMember] = useState(currentMember);
  const [allianceSettings, setAllianceSettings] = useState(alliance);
  const [adminOpen, setAdminOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetDestination | null>(null);
  const [helpOnOpen, setHelpOnOpen] = useState(false);
  const openPlanet = useCallback((planet: PlanetDestination) => {
    setHelpOnOpen(false);
    setSelectedPlanet(planet);
  }, []);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(emptyPlanetFilterValues);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visitOverrides, setVisitOverrides] = useState<Record<string, boolean>>({});
  const [savingVisits, setSavingVisits] = useState<readonly string[]>([]);
  const [visitError, setVisitError] = useState("");
  const dismissVisitError = useCallback(() => setVisitError(""), []);
  const visitControls = useMemo<PlanetVisitControls>(
    () => ({
      isVisited: (planet) => visitOverrides[planet.id] ?? planet.visited === true,
      isSaving: (planet) => savingVisits.includes(planet.id),
      onRequestHelp: (planet) => {
        setHelpOnOpen(true);
        setSelectedPlanet(planet);
      },
      onToggle: (planet, visited) => {
        const previous = visitOverrides[planet.id] ?? planet.visited === true;
        setVisitError("");
        setVisitOverrides((current) => ({ ...current, [planet.id]: visited }));
        setSavingVisits((current) => [...current, planet.id]);
        fetch("/api/planet-visits", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planetPortal: planet.planetPortal, galaxy: planet.galaxy, visited }),
        })
          .then(async (response) => {
            if (!response.ok) throw new Error(((await response.json().catch(() => ({}))) as { error?: string }).error);
          })
          .catch((error: unknown) => {
            setVisitOverrides((current) => ({ ...current, [planet.id]: previous }));
            setVisitError(error instanceof Error && error.message ? error.message : "planet.visit_save_failed");
          })
          .finally(() => setSavingVisits((current) => current.filter((id) => id !== planet.id)));
      },
    }),
    [savingVisits, visitOverrides],
  );
  const updateFilter = <K extends keyof PlanetFilterValues>(key: K, value: PlanetFilterValues[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };
  const sortedPlanets = useMemo(
    () =>
      sortByCreatedAtDescending(
        [...planets].sort(
          (a, b) =>
            (a.system ?? "").localeCompare(b.system ?? "", undefined, { sensitivity: "base" }) ||
            (a.title ?? "").localeCompare(b.title ?? "", undefined, { sensitivity: "base" }) ||
            a.portal.localeCompare(b.portal),
        ),
      ),
    [planets],
  );
  const filterOptions = useMemo(
    () => ({
      economy: [
        ...new Map(
          planets
            .map((planet) => systemFactValue(planet, "common.economy"))
            .filter((value): value is string => Boolean(value))
            .map((value) => [value.toLowerCase(), value] as const),
        ).values(),
      ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      economyStars: [
        ...new Set(
          planets.map((planet) => planet.economyStars).filter((value): value is number => value !== undefined),
        ),
      ].sort((a, b) => a - b),
      wealth: [
        ...new Set(planets.map((planet) => planet.wealth).filter((value): value is string => Boolean(value))),
      ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      star: [
        ...new Set(
          planets
            .map((planet) => systemFactValue(planet, "planet.star"))
            .filter((value): value is string => Boolean(value)),
        ),
      ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      race: [
        ...new Set(
          planets
            .map((planet) => systemFactValue(planet, "common.race"))
            .filter((value): value is string => Boolean(value)),
        ),
      ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      planetType: [
        ...new Set(planets.map((planet) => planet.planetType).filter((value): value is string => Boolean(value))),
      ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      size: [...new Set(planets.map(sizeValue).filter((value): value is string => Boolean(value)))],
      water: [...new Set(planets.map(waterValue).filter((value): value is string => Boolean(value)))].sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      ),
      weather: [...new Set(planets.map(weatherValue).filter((value): value is string => Boolean(value)))].sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      ),
      conflict: [
        ...new Set(
          planets
            .map((planet) => systemFactValue(planet, "common.conflict"))
            .filter((value): value is string => Boolean(value)),
        ),
      ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      sentinels: [...new Set(planets.map(sentinelsValue).filter((value): value is string => Boolean(value)))].sort(
        (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }),
      ),
      plants: [
        ...new Map(
          planets.flatMap((planet) => planet.plants).map((value) => [plantResourceKey(value), value] as const),
        ).values(),
      ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
      minerals: [...new Set(planets.flatMap((planet) => planet.minerals))].sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      ),
      valuables: [...new Set(planets.flatMap((planet) => planet.valuables))].sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      ),
      visitable: planets.some((planet) => planet.canMarkVisited === true),
      features: systemFeatures.filter((feature) => planets.some((planet) => planet.systemFeature === feature)),
    }),
    [planets],
  );
  const searchQuery = search.trim().toLocaleLowerCase();
  const planetGroups = useMemo(() => {
    const groups = new Map<string, { station: PlanetDestination["station"]; planets: PlanetDestination[] }>();
    for (const planet of sortedPlanets) {
      const key = `${planet.galaxy}:${planet.planetPortal.slice(1).toUpperCase()}`;
      const group = groups.get(key) ?? { station: planet.station, planets: [] };
      group.planets.push(planet);
      groups.set(key, group);
    }
    return sortByCreatedAtDescending(
      [...groups.values()].map((group) => ({ group, createdAt: group.station?.createdAt })),
    ).map(({ group }) => group);
  }, [sortedPlanets]);
  const filteredPlanetGroups = useMemo(
    () =>
      planetGroups.flatMap((group) => {
        const matchingPlanets = group.planets.filter(
          (planet) =>
            (!filters.economy ||
              systemFactValue(planet, "common.economy")?.toLowerCase() === filters.economy.toLowerCase()) &&
            (filters.economyStars === null || planet.economyStars === filters.economyStars) &&
            (!filters.wealth || planet.wealth === filters.wealth) &&
            (!filters.star || systemFactValue(planet, "planet.star") === filters.star) &&
            (!filters.race || systemFactValue(planet, "common.race") === filters.race) &&
            (!filters.planetType || planet.planetType === filters.planetType) &&
            (!filters.size || sizeValue(planet) === filters.size) &&
            (!filters.dissonant || planet.dissonant === (filters.dissonant === "yes")) &&
            (!filters.paradise || planet.paradise === (filters.paradise === "yes")) &&
            (!filters.pirate || planet.blackMarket === (filters.pirate === "yes")) &&
            (!filters.feature || planet.systemFeature === filters.feature) &&
            (!filters.visited ||
              (planet.canMarkVisited === true &&
                (visitOverrides[planet.id] ?? planet.visited === true) === (filters.visited === "yes"))) &&
            (!filters.water || waterValue(planet) === filters.water) &&
            (!filters.weather || weatherValue(planet) === filters.weather) &&
            (!filters.conflict || systemFactValue(planet, "common.conflict") === filters.conflict) &&
            (!filters.sentinels || sentinelsValue(planet) === filters.sentinels) &&
            (!filters.plant ||
              planet.plants.some((plant) => plantResourceKey(plant) === plantResourceKey(filters.plant))) &&
            (!filters.mineral || planet.minerals.includes(filters.mineral)) &&
            (!filters.valuable || planet.valuables.includes(filters.valuable)),
        );
        return matchingPlanets.length > 0 ? [{ ...group, planets: matchingPlanets }] : [];
      }),
    [filters, planetGroups, visitOverrides],
  );
  const visiblePlanetGroups = useMemo(() => {
    if (!searchQuery) return filteredPlanetGroups;
    return filteredPlanetGroups.flatMap((group) => {
      const matchingPlanets = group.planets.filter((planet) => planetMatchesSearch(planet, searchQuery));
      if (matchingPlanets.length > 0) return [{ ...group, planets: matchingPlanets }];
      return group.station?.name?.toLocaleLowerCase().includes(searchQuery) ? [group] : [];
    });
  }, [filteredPlanetGroups, searchQuery]);
  const filteredPlanets = visiblePlanetGroups.flatMap((group) => group.planets);
  const pagination = usePagination(visiblePlanetGroups, planetSystemsPageSize, JSON.stringify([searchQuery, filters]));
  const hasActiveFilters = hasActivePlanetFilters(filters);
  const resetFilters = () => setFilters(emptyPlanetFilterValues);
  const hasActiveCriteria = Boolean(searchQuery || hasActiveFilters);

  const Content = embedded ? "div" : "main";
  return (
    <div
      className={
        embedded ? undefined : `app-shell${pageMember.pulseEffectsEnabled === false ? " pulse-effects-disabled" : ""}`
      }
    >
      {!embedded && (
        <Sidebar
          activeSection="pianeti"
          currentMember={pageMember}
          missionCount={missionCount}
          stationCount={stationCount}
          planetCount={partial ? undefined : planets.length}
          offlineCount={offlineCount}
          userCount={userCount}
          settings={allianceSettings}
        />
      )}
      <section className={embedded ? undefined : "main-panel"}>
        {!embedded && (
          <>
            <Header
              currentMember={pageMember}
              onAdminOpen={() => setAdminOpen(true)}
              onProfileOpen={() => setProfileOpen(true)}
              onProfileSaved={(profile) => setPageMember((current) => ({ ...current, ...profile }))}
              sectionTitle="navigation.planets"
              settings={allianceSettings}
            />
            <Hero
              settings={allianceSettings}
              subtitle={t("planet.missions_planets_description")}
              title={t("navigation.planets")}
            />
          </>
        )}
        <Content className={embedded ? "planets-page" : "content-wrap planets-page"}>
          {featuredPlanet && (
            <DetailSection title="details.planet">
              <div className="planet-mission-list farm-detail-planet">
                <PlanetDestinationCard planet={featuredPlanet} onOpen={openPlanet} visits={visitControls} />
              </div>
            </DetailSection>
          )}
          {!featuredOnly && (
            <>
              {beforeSystem}
              <DetailSection title={featuredPlanet ? "details.system_and_planets" : undefined}>
                {almanacLookupFailed && <p className="form-error">{t("planet.almanac_partial_lookup_failed")}</p>}
                {!embedded && (
                  <div className={`planet-sticky-filters${partial ? " list-controls-partial" : ""}`} inert={partial}>
                    <PlanetFilters
                      hasActiveFilters={hasActiveFilters}
                      onChange={updateFilter}
                      onSearchChange={setSearch}
                      onToggle={() => setFiltersOpen((open) => !open)}
                      open={filtersOpen}
                      options={filterOptions}
                      search={search}
                      values={filters}
                    />
                    <PlanetActiveFilters onChange={updateFilter} onReset={resetFilters} values={filters} />
                  </div>
                )}
                {filteredPlanets.length === 0 && partial ? null : filteredPlanets.length === 0 ? (
                  <p className="station-list-empty">
                    {t(
                      hasActiveCriteria
                        ? hasActiveFilters && !searchQuery
                          ? "planet.no_planets_match_filters"
                          : "planet.no_planets_match_search"
                        : almanacLookupFailed
                          ? "planet.no_verified_mission_planets"
                          : "planet.no_mission_planets",
                    )}
                  </p>
                ) : (
                  <PlanetList
                    renderedAt={renderedAt}
                    groups={pagination.items}
                    onOpen={openPlanet}
                    showStationLink={!embedded}
                    visits={visitControls}
                  />
                )}
                {partial && !allFailed && <LoadingSpinner />}
                {partial && allFailed && <p className="form-error">{t("errors.request_failed")}</p>}
                {!partial && <Pagination {...pagination} />}
              </DetailSection>
            </>
          )}
        </Content>
      </section>
      {selectedPlanet && (
        <PlanetCard
          contextLabel={
            selectedPlanet.system
              ? systemLabel({
                  system: selectedPlanet.system,
                  systemLabelFromAlmanac: selectedPlanet.systemLabelFromAlmanac,
                })
              : undefined
          }
          missionDescription={selectedPlanet.description}
          galaxy={selectedPlanet.galaxy}
          key={selectedPlanet.id}
          initialHelpOpen={helpOnOpen}
          initialPlanetPortal={selectedPlanet.planetPortal}
          onClose={() => setSelectedPlanet(null)}
          portal={selectedPlanet.portal}
          title={selectedPlanet.station?.name ?? selectedPlanet.title ?? t("planet.mission_planet")}
        />
      )}
      {visitError && <Toast message={visitError} onClose={dismissVisitError} tone="error" />}
      {adminOpen && pageMember.role === "admin" && (
        <AdminPanel onClose={() => setAdminOpen(false)} onSaved={setAllianceSettings} />
      )}
      {profileOpen && (
        <MemberProfilePanel
          member={pageMember}
          onClose={() => setProfileOpen(false)}
          onSaved={(profile) => setPageMember((current) => ({ ...current, ...profile }))}
        />
      )}
    </div>
  );
}
