import {
  getActiveTripFilterSummary,
  hasActiveTripExplorerFilters,
  readTripExplorerFilters,
  matchesTripExplorerFilters,
  writeTripExplorerFilters,
  type TripExplorerFilters,
  type TripExplorerItem,
} from "../lib/trip-filters";

type MarkerBadge = {
  icon: "stroller" | "route" | "difficulty" | "playground";
  label: string;
};

type MarkerConfig = {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  lat: number;
  lng: number;
  badges: MarkerBadge[];
  current?: boolean;
};

type ExplorerConfigItem = TripExplorerItem & {
  marker: MarkerConfig;
};

type ExplorerConfig = {
  items: ExplorerConfigItem[];
};

const initialized = new WeakSet<HTMLElement>();
const desktopMedia = window.matchMedia("(min-width: 1024px)");

function getTripLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (count === 1) {
    return "výlet";
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "výlety";
  }

  return "výletů";
}

function renderSummary(container: HTMLElement, filters: TripExplorerFilters) {
  const summary = getActiveTripFilterSummary(filters);
  container.replaceChildren();

  if (!summary.length) {
    const text = document.createElement("p");
    text.className = "text-sm text-text-soft";
    text.textContent = "Bez aktivních filtrů. Zobrazujeme všechny výlety.";
    container.append(text);
    return;
  }

  summary.forEach((item) => {
    const pill = document.createElement("span");
    pill.className = "trip-badge";
    pill.textContent = item.label;
    container.append(pill);
  });
}

function parseConfig(root: HTMLElement) {
  const rawConfig = root.dataset.tripExplorerConfig;

  if (!rawConfig) {
    return null;
  }

  return JSON.parse(rawConfig) as ExplorerConfig;
}

function readControls(form: HTMLFormElement) {
  const filters = readTripExplorerFilters(new URLSearchParams());

  filters.q =
    (form.elements.namedItem("q") as HTMLInputElement | null)?.value.trim() ??
    "";
  filters.stroller = (
    form.elements.namedItem("stroller") as HTMLSelectElement | null
  )?.value as TripExplorerFilters["stroller"];
  filters.walk = (form.elements.namedItem("walk") as HTMLSelectElement | null)
    ?.value as TripExplorerFilters["walk"];
  filters.parking = (
    form.elements.namedItem("parking") as HTMLSelectElement | null
  )?.value as TripExplorerFilters["parking"];
  filters.difficulty = (
    form.elements.namedItem("difficulty") as HTMLSelectElement | null
  )?.value as TripExplorerFilters["difficulty"];
  filters.refreshments = (
    form.elements.namedItem("refreshments") as HTMLSelectElement | null
  )?.value as TripExplorerFilters["refreshments"];
  filters.swimming = (
    form.elements.namedItem("swimming") as HTMLSelectElement | null
  )?.value as TripExplorerFilters["swimming"];
  filters.playground = (
    form.elements.namedItem("playground") as HTMLSelectElement | null
  )?.value as TripExplorerFilters["playground"];

  return filters;
}

function syncControls(form: HTMLFormElement, filters: TripExplorerFilters) {
  (form.elements.namedItem("q") as HTMLInputElement | null)?.setAttribute(
    "value",
    filters.q,
  );

  const qInput = form.elements.namedItem("q") as HTMLInputElement | null;
  if (qInput) {
    qInput.value = filters.q;
  }

  const fieldNames: Array<keyof Omit<TripExplorerFilters, "q">> = [
    "stroller",
    "walk",
    "parking",
    "difficulty",
    "refreshments",
    "swimming",
    "playground",
  ];

  fieldNames.forEach((field) => {
    const control = form.elements.namedItem(field) as HTMLSelectElement | null;
    if (control) {
      control.value = filters[field];
    }
  });
}

function syncHistory(filters: TripExplorerFilters) {
  const params = writeTripExplorerFilters(filters);
  const query = params.toString();
  const nextUrl = query
    ? `${window.location.pathname}?${query}${window.location.hash}`
    : `${window.location.pathname}${window.location.hash}`;
  history.replaceState(null, "", nextUrl);
}

function syncMobilePanels(
  view: "list" | "map",
  resultsPanel: HTMLElement | null,
  mapPanel: HTMLElement | null,
  buttons: HTMLButtonElement[],
) {
  const isDesktop = desktopMedia.matches;

  if (resultsPanel) {
    resultsPanel.hidden = !isDesktop && view !== "list";
  }

  if (mapPanel) {
    mapPanel.hidden = !isDesktop && view !== "map";
  }

  buttons.forEach((button) => {
    const isActive = button.dataset.tripMobileView === view;
    button.setAttribute("aria-pressed", String(isActive));
    button.dataset.active = String(isActive);
  });
}

function setFocusedCard(cards: Map<string, HTMLElement>, id: string | null) {
  cards.forEach((card, tripId) => {
    if (tripId === id) {
      card.dataset.selected = "true";
      return;
    }

    delete card.dataset.selected;
  });
}

function initTripExplorer(root: HTMLElement) {
  if (initialized.has(root)) {
    return;
  }

  const config = parseConfig(root);
  const form = root.querySelector<HTMLFormElement>("[data-trip-filter-form]");
  const resultsList = root.querySelector<HTMLElement>("[data-trip-results]");
  const resultsCount = root.querySelector<HTMLElement>(
    "[data-trip-results-count]",
  );
  const activeSummary = root.querySelector<HTMLElement>(
    "[data-trip-active-summary]",
  );
  const emptyState = root.querySelector<HTMLElement>("[data-trip-empty-state]");
  const clearButton = root.querySelector<HTMLButtonElement>(
    "[data-trip-clear-filters]",
  );
  const mapElement = root.querySelector<HTMLElement>("[data-trip-map]");
  const resultsPanel = root.querySelector<HTMLElement>(
    "[data-trip-results-panel]",
  );
  const mapPanel = root.querySelector<HTMLElement>("[data-trip-map-panel]");
  const mobileButtons = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-trip-mobile-view]"),
  );

  if (
    !config ||
    !form ||
    !resultsList ||
    !resultsCount ||
    !activeSummary ||
    !emptyState
  ) {
    return;
  }

  const cards = new Map(
    Array.from(root.querySelectorAll<HTMLElement>("[data-trip-card-id]")).map(
      (card) => [card.dataset.tripCardId ?? "", card],
    ),
  );

  let currentFilters = readTripExplorerFilters(
    new URLSearchParams(window.location.search),
  );
  let focusedId: string | null = null;
  let mobileView: "list" | "map" = "list";

  const applyFilters = (syncUrl = true) => {
    const visibleItems = config.items.filter((item) =>
      matchesTripExplorerFilters(item, currentFilters),
    );
    const visibleIds = new Set(visibleItems.map((item) => item.id));

    cards.forEach((card, tripId) => {
      card.hidden = !visibleIds.has(tripId);

      if (card.hidden) {
        delete card.dataset.selected;
      }
    });

    if (focusedId && !visibleIds.has(focusedId)) {
      focusedId = null;
    }

    setFocusedCard(cards, focusedId);

    resultsCount.textContent = `${visibleItems.length} ${getTripLabel(visibleItems.length)}`;
    renderSummary(activeSummary, currentFilters);

    resultsList.hidden = visibleItems.length === 0;
    emptyState.hidden = visibleItems.length > 0;

    if (clearButton) {
      clearButton.hidden = !hasActiveTripExplorerFilters(currentFilters);
    }

    if (syncUrl) {
      syncHistory(currentFilters);
    }

    if (mapElement) {
      mapElement.dispatchEvent(
        new CustomEvent("trip-map:set-markers", {
          detail: {
            markers: visibleItems.map((item) => item.marker),
            focusId: focusedId,
          },
        }),
      );
    }
  };

  const focusTrip = (id: string | null, scrollIntoView = false) => {
    focusedId = id;
    setFocusedCard(cards, focusedId);

    if (scrollIntoView && focusedId) {
      cards
        .get(focusedId)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    if (mapElement) {
      mapElement.dispatchEvent(
        new CustomEvent("trip-map:focus-marker", {
          detail: { id: focusedId },
        }),
      );
    }
  };

  syncControls(form, currentFilters);
  applyFilters(false);
  syncMobilePanels(mobileView, resultsPanel, mapPanel, mobileButtons);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    currentFilters = readControls(form);
    applyFilters();
  });

  root
    .querySelectorAll<
      HTMLInputElement | HTMLSelectElement
    >("[data-trip-filter-control]")
    .forEach((control) => {
      const refresh = () => {
        currentFilters = readControls(form);
        applyFilters();
      };

      control.addEventListener("input", refresh);
      control.addEventListener("change", refresh);
    });

  if (clearButton) {
    clearButton.addEventListener("click", () => {
      form.reset();
      currentFilters = readTripExplorerFilters(new URLSearchParams());
      syncControls(form, currentFilters);
      applyFilters();
    });
  }

  cards.forEach((card, id) => {
    card.addEventListener("mouseenter", () => focusTrip(id));
    card.addEventListener("mouseleave", () => focusTrip(null));
    card.addEventListener("focusin", () => focusTrip(id));
    card.addEventListener("focusout", (event) => {
      const relatedTarget = event.relatedTarget;

      if (!(relatedTarget instanceof Node) || !card.contains(relatedTarget)) {
        focusTrip(null);
      }
    });
  });

  if (mapElement) {
    root.addEventListener("trip-map:marker-selected", (event) => {
      const detail = (event as CustomEvent<{ id: string }>).detail;
      focusTrip(detail.id, true);
    });
  }

  mobileButtons.forEach((button) => {
    button.addEventListener("click", () => {
      mobileView = button.dataset.tripMobileView === "map" ? "map" : "list";
      syncMobilePanels(mobileView, resultsPanel, mapPanel, mobileButtons);
    });
  });

  const handleMediaChange = () => {
    syncMobilePanels(mobileView, resultsPanel, mapPanel, mobileButtons);
  };

  desktopMedia.addEventListener("change", handleMediaChange);
  initialized.add(root);
}

function bootstrapTripExplorer() {
  document
    .querySelectorAll<HTMLElement>("[data-trip-explorer]")
    .forEach(initTripExplorer);
}

if (document.readyState !== "loading") {
  bootstrapTripExplorer();
} else {
  document.addEventListener("DOMContentLoaded", bootstrapTripExplorer, {
    once: true,
  });
}

document.addEventListener("astro:page-load", bootstrapTripExplorer);
