import type { TripFactIcon } from "./trip-icons";

export const strollerValues = ["yes", "partial", "no"] as const;
export const walkCategoryValues = ["short", "medium", "long", "flex"] as const;
export const parkingValues = ["free", "paid", "none", "limited"] as const;
export const difficultyValues = ["easy", "moderate", "hard"] as const;
export const availabilityValues = ["yes", "limited", "no", "unknown"] as const;
export const playgroundValues = ["yes", "no", "limited"] as const;

export type TripStrollerAccess = (typeof strollerValues)[number];
export type TripWalkCategory = (typeof walkCategoryValues)[number];
export type TripParking = (typeof parkingValues)[number];
export type TripDifficulty = (typeof difficultyValues)[number];
export type TripAvailability = (typeof availabilityValues)[number];
export type TripPlayground = (typeof playgroundValues)[number];

export type TripExplorerFilters = {
  q: string;
  stroller: TripStrollerAccess | "";
  walk: TripWalkCategory | "";
  parking: TripParking | "";
  difficulty: TripDifficulty | "";
  refreshments: TripAvailability | "";
  swimming: TripAvailability | "";
  playground: TripPlayground | "";
};

export type TripExplorerItem = {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  searchText: string;
  stroller: TripStrollerAccess;
  walk: TripWalkCategory;
  parking: TripParking;
  difficulty: TripDifficulty;
  refreshments: TripAvailability;
  swimming: TripAvailability;
  playground: TripPlayground;
};

type TripFilterOption<T extends string = string> = {
  value: T;
  label: string;
};

export const tripExplorerParamKeys = [
  "q",
  "stroller",
  "walk",
  "parking",
  "difficulty",
  "refreshments",
  "swimming",
  "playground",
] as const;

export const tripLegendFacts: { icon: TripFactIcon; label: string }[] = [
  { icon: "stroller", label: "Kočárek" },
  { icon: "route", label: "Chůze" },
  { icon: "parking", label: "Parkování" },
  { icon: "difficulty", label: "Náročnost" },
  { icon: "refreshments", label: "Občerstvení" },
  { icon: "swimming", label: "Koupání" },
  { icon: "playground", label: "Hřiště" },
];

const filterOptions = {
  stroller: [
    { value: "yes", label: "S kočárkem" },
    { value: "partial", label: "Terénní kočárek" },
    { value: "no", label: "Bez kočárku" },
  ] satisfies TripFilterOption<TripStrollerAccess>[],
  walk: [
    { value: "short", label: "Krátká chůze" },
    { value: "medium", label: "Střední chůze" },
    { value: "long", label: "Delší chůze" },
    { value: "flex", label: "Volný rytmus" },
  ] satisfies TripFilterOption<TripWalkCategory>[],
  parking: [
    { value: "free", label: "Neplacené" },
    { value: "paid", label: "Placené" },
    { value: "limited", label: "Omezené" },
    { value: "none", label: "Bez parkování" },
  ] satisfies TripFilterOption<TripParking>[],
  difficulty: [
    { value: "easy", label: "Snadná" },
    { value: "moderate", label: "Střední" },
    { value: "hard", label: "Náročná" },
  ] satisfies TripFilterOption<TripDifficulty>[],
  refreshments: [
    { value: "yes", label: "Ano" },
    { value: "limited", label: "Spíš omezeně" },
    { value: "no", label: "Ne" },
    { value: "unknown", label: "Bez údaje" },
  ] satisfies TripFilterOption<TripAvailability>[],
  swimming: [
    { value: "yes", label: "Ano" },
    { value: "limited", label: "Podmíněně / poblíž" },
    { value: "no", label: "Ne" },
    { value: "unknown", label: "Bez údaje" },
  ] satisfies TripFilterOption<TripAvailability>[],
  playground: [
    { value: "yes", label: "Ano" },
    { value: "limited", label: "Menší hřiště" },
    { value: "no", label: "Ne" },
  ] satisfies TripFilterOption<TripPlayground>[],
} as const;

const optionLookups = {
  stroller: new Set(filterOptions.stroller.map((option) => option.value)),
  walk: new Set(filterOptions.walk.map((option) => option.value)),
  parking: new Set(filterOptions.parking.map((option) => option.value)),
  difficulty: new Set(filterOptions.difficulty.map((option) => option.value)),
  refreshments: new Set(
    filterOptions.refreshments.map((option) => option.value),
  ),
  swimming: new Set(filterOptions.swimming.map((option) => option.value)),
  playground: new Set(filterOptions.playground.map((option) => option.value)),
};

type TripExplorerSelectKey = Exclude<
  (typeof tripExplorerParamKeys)[number],
  "q"
>;

export function getTripFilterOptions() {
  return filterOptions;
}

export function getDefaultTripExplorerFilters(): TripExplorerFilters {
  return {
    q: "",
    stroller: "",
    walk: "",
    parking: "",
    difficulty: "",
    refreshments: "",
    swimming: "",
    playground: "",
  };
}

export function normalizeSearchValue(value: string) {
  return value
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replaceAll(/\s+/g, " ")
    .trim();
}

export function createTripSearchText(...values: Array<string | undefined>) {
  return normalizeSearchValue(values.filter(Boolean).join(" "));
}

export function readTripExplorerFilters(
  params: URLSearchParams,
): TripExplorerFilters {
  const defaults = getDefaultTripExplorerFilters();
  const nextFilters = { ...defaults } as Record<
    (typeof tripExplorerParamKeys)[number],
    string
  >;

  for (const key of tripExplorerParamKeys) {
    const rawValue = params.get(key);

    if (key === "q") {
      nextFilters.q = rawValue?.trim() ?? "";
      continue;
    }

    if (rawValue && optionLookups[key].has(rawValue as never)) {
      nextFilters[key] = rawValue;
    }
  }

  return nextFilters as TripExplorerFilters;
}

export function writeTripExplorerFilters(filters: TripExplorerFilters) {
  const params = new URLSearchParams();

  for (const key of tripExplorerParamKeys) {
    const value = filters[key]?.trim();

    if (value) {
      params.set(key, value);
    }
  }

  return params;
}

export function hasActiveTripExplorerFilters(filters: TripExplorerFilters) {
  return tripExplorerParamKeys.some((key) => filters[key].trim().length > 0);
}

export function getTripFilterLabel<Key extends TripExplorerSelectKey>(
  key: Key,
  value: TripExplorerFilters[Key],
) {
  if (!value) {
    return "";
  }

  const option = filterOptions[key].find((entry) => entry.value === value);
  return option?.label ?? "";
}

export function getActiveTripFilterSummary(filters: TripExplorerFilters) {
  const summary: Array<{ key: string; label: string }> = [];

  if (filters.q) {
    summary.push({ key: "q", label: `Hledání: ${filters.q}` });
  }

  const labelMap: Record<TripExplorerSelectKey, string> = {
    stroller: "Kočárek",
    walk: "Chůze",
    parking: "Parkování",
    difficulty: "Náročnost",
    refreshments: "Občerstvení",
    swimming: "Koupání",
    playground: "Hřiště",
  };

  for (const key of tripExplorerParamKeys) {
    if (key === "q" || !filters[key]) {
      continue;
    }

    summary.push({
      key,
      label: `${labelMap[key]}: ${getTripFilterLabel(key, filters[key])}`,
    });
  }

  return summary;
}

export function matchesTripExplorerFilters(
  item: TripExplorerItem,
  filters: TripExplorerFilters,
) {
  if (filters.q && !item.searchText.includes(normalizeSearchValue(filters.q))) {
    return false;
  }

  if (filters.stroller && item.stroller !== filters.stroller) {
    return false;
  }

  if (filters.walk && item.walk !== filters.walk) {
    return false;
  }

  if (filters.parking && item.parking !== filters.parking) {
    return false;
  }

  if (filters.difficulty && item.difficulty !== filters.difficulty) {
    return false;
  }

  if (filters.refreshments && item.refreshments !== filters.refreshments) {
    return false;
  }

  if (filters.swimming && item.swimming !== filters.swimming) {
    return false;
  }

  if (filters.playground && item.playground !== filters.playground) {
    return false;
  }

  return true;
}
