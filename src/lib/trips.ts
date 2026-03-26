import type { CollectionEntry } from "astro:content";
import { getCollection } from "astro:content";
import { haversineDistanceKm } from "./geo";
import {
  createTripSearchText,
  getTripFilterOptions as getTripFilterOptionsImpl,
  type TripExplorerFilters as TripExplorerFiltersType,
  type TripExplorerItem as TripExplorerItemType,
} from "./trip-filters";
import type { TripFactIcon } from "./trip-icons";
import { withBase } from "./urls";

export type TripEntry = CollectionEntry<"trips">;
export type TripExplorerFilters = {
  q: TripExplorerFiltersType["q"];
  stroller: TripExplorerFiltersType["stroller"];
  walk: TripExplorerFiltersType["walk"];
  parking: TripExplorerFiltersType["parking"];
  difficulty: TripExplorerFiltersType["difficulty"];
  refreshments: TripExplorerFiltersType["refreshments"];
  swimming: TripExplorerFiltersType["swimming"];
  playground: TripExplorerFiltersType["playground"];
};

export type TripPreviewBadge = {
  icon: Extract<
    TripFactIcon,
    "stroller" | "route" | "difficulty" | "playground"
  >;
  label: string;
};

export type TripMarker = {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  lat: number;
  lng: number;
  badges: TripPreviewBadge[];
  current?: boolean;
};

export type TripExplorerItem = TripExplorerItemType & {
  marker: TripMarker;
};

const strollerLabels = {
  yes: "✔️",
  partial: "Terénní kočárek",
  no: "Bez kočárku",
} as const;

const difficultyLabels = {
  easy: "Snadná",
  moderate: "Střední",
  hard: "Obtížná",
} as const;

const playgroundLabels = {
  yes: "✔️",
  limited: "Menší hřiště",
  no: "Bez hřiště",
} as const;

export async function getTrips(locale = "cs") {
  const entries = await getCollection(
    "trips",
    ({ data }) => data.locale === locale,
  );
  return entries.sort((a, b) => a.data.sortOrder - b.data.sortOrder);
}

export function getTripFilterOptions() {
  return getTripFilterOptionsImpl();
}

export function getTripUrl(trip: TripEntry) {
  return withBase(`/${trip.data.locale}/vylet/${trip.slug}/`);
}

export function getMapUrl(trip: TripEntry) {
  const { lat, lng } = trip.data.coordinates;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function getDistanceLabel(trip: TripEntry) {
  if (typeof trip.data.walkKm === "number") {
    if (trip.data.walkKm < 1) {
      return `${Math.round(trip.data.walkKm * 1000)} m`;
    }

    return `${trip.data.walkKm.toFixed(1).replace(".0", "")} km`;
  }

  return trip.data.walkNote || "Bez údaje";
}

export function getPreviewBadges(trip: TripEntry) {
  const badges: TripPreviewBadge[] = [
    { icon: "stroller", label: strollerLabels[trip.data.strollerAccess] },
    { icon: "route", label: getDistanceLabel(trip) },
    { icon: "difficulty", label: difficultyLabels[trip.data.difficulty] },
  ];

  if (trip.data.playground !== "no") {
    badges.push({
      icon: "playground",
      label: playgroundLabels[trip.data.playground],
    });
  }

  return badges.slice(0, 4);
}

export function toMarker(trip: TripEntry, current = false): TripMarker {
  return {
    id: trip.data.tripId,
    title: trip.data.title,
    excerpt: trip.data.excerpt,
    url: getTripUrl(trip),
    lat: trip.data.coordinates.lat,
    lng: trip.data.coordinates.lng,
    badges: getPreviewBadges(trip),
    current,
  };
}

export function toExplorerItem(trip: TripEntry): TripExplorerItem {
  return {
    id: trip.data.tripId,
    title: trip.data.title,
    excerpt: trip.data.excerpt,
    url: getTripUrl(trip),
    searchText: createTripSearchText(
      trip.data.title,
      trip.data.excerpt,
      trip.data.addressLabel,
      trip.data.query,
    ),
    stroller: trip.data.strollerAccess,
    walk: trip.data.walkCategory,
    parking: trip.data.parking,
    difficulty: trip.data.difficulty,
    refreshments: trip.data.refreshmentsAvailability,
    swimming: trip.data.swimmingAvailability,
    playground: trip.data.playground,
    marker: toMarker(trip),
  };
}

export function getFeaturedTrips(trips: TripEntry[], limit = 3) {
  const featured = trips.filter((trip) => trip.data.featured);
  return (featured.length ? featured : trips).slice(0, limit);
}

export function getNearbyTrips(
  trips: TripEntry[],
  currentTrip: TripEntry,
  radiusKm = 50,
) {
  return trips
    .filter((trip) => trip.id !== currentTrip.id)
    .map((trip) => ({
      trip,
      distanceKm: haversineDistanceKm(
        currentTrip.data.coordinates,
        trip.data.coordinates,
      ),
    }))
    .filter(({ distanceKm }) => distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function formatParking(parking: TripEntry["data"]["parking"]) {
  const labels = {
    free: "Neplacené parkování",
    paid: "Placené parkování",
    none: "Bez parkování",
    limited: "Omezené parkování",
  } as const;

  return labels[parking];
}

export function formatDifficulty(difficulty: TripEntry["data"]["difficulty"]) {
  return difficultyLabels[difficulty];
}

export function formatStroller(value: TripEntry["data"]["strollerAccess"]) {
  return strollerLabels[value];
}

export function formatPlayground(value: TripEntry["data"]["playground"]) {
  return playgroundLabels[value];
}
