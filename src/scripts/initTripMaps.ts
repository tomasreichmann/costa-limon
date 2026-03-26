import L from "leaflet";
import type { TripPreviewBadge } from "../lib/trips";
import { getTripIconSvg } from "../lib/trip-icons";

type MarkerConfig = {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  lat: number;
  lng: number;
  badges: TripPreviewBadge[];
  current?: boolean;
};

type MapConfig = {
  markers: MarkerConfig[];
  mode: "home" | "detail" | "explorer";
  title?: string;
  subtitle?: string;
};

type TripMapState = {
  config: MapConfig;
  element: HTMLElement;
  focusId: string | null;
  map: L.Map;
  markerInstances: Map<string, L.Marker>;
  markersLayer: L.LayerGroup;
  supportsHover: boolean;
  visibleMarkers: MarkerConfig[];
};

const initialized = new WeakMap<HTMLElement, TripMapState>();

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getBadgeTitle(icon: TripPreviewBadge["icon"]) {
  if (icon === "stroller") {
    return "Kočárek";
  }

  if (icon === "route") {
    return "Chůze";
  }

  if (icon === "difficulty") {
    return "Náročnost";
  }

  return "Hřiště";
}

function renderBadgeIcon(icon: TripPreviewBadge["icon"]) {
  return getTripIconSvg(icon, "trip-badge__icon");
}

function renderBadge(badge: TripPreviewBadge) {
  const title = escapeHtml(getBadgeTitle(badge.icon));
  const label = escapeHtml(badge.label);

  return `
    <span class="trip-badge map-popup-badge" title="${title}" aria-label="${title}: ${label}">
      ${renderBadgeIcon(badge.icon)}
      <span class="map-popup-badge__label">${label}</span>
    </span>
  `;
}

function renderPopup(marker: MarkerConfig, mode: MapConfig["mode"]) {
  const badges = marker.badges.map((badge) => renderBadge(badge)).join("");
  const action =
    mode === "detail" && marker.current
      ? `<span class="text-primary font-semibold">Právě jste tady</span>`
      : `<a href="${marker.url}">Otevřít detail</a>`;

  return `
    <div class="map-popup">
      <div>
        <strong>${escapeHtml(marker.title)}</strong>
        <p>${escapeHtml(marker.excerpt)}</p>
      </div>
      <div class="map-popup-badges">${badges}</div>
      ${action}
    </div>
  `;
}

function createIcon(active = false) {
  return L.divIcon({
    className: "",
    html: `<div class="map-marker${active ? " map-marker--current" : ""}"></div>`,
    iconSize: active ? [24, 24] : [18, 18],
    iconAnchor: active ? [12, 12] : [9, 9],
    popupAnchor: [0, active ? -14 : -10],
  });
}

function fitMapToMarkers(state: TripMapState) {
  const bounds = state.visibleMarkers.map(
    (marker) => [marker.lat, marker.lng] as [number, number],
  );

  if (bounds.length === 1) {
    state.map.setView(bounds[0], state.config.mode === "detail" ? 10 : 11);
    return;
  }

  if (bounds.length > 1) {
    state.map.fitBounds(bounds, { padding: [32, 32] });
    return;
  }

  state.map.setView([38.3452, -0.481], 8);
}

function updateMarkerFocus(state: TripMapState, focusId: string | null) {
  state.focusId = focusId;

  state.visibleMarkers.forEach((markerConfig) => {
    const marker = state.markerInstances.get(markerConfig.id);
    if (!marker) {
      return;
    }

    const isActive = Boolean(
      markerConfig.current || markerConfig.id === state.focusId,
    );
    marker.setIcon(createIcon(isActive));

    if (markerConfig.id === state.focusId) {
      marker.openPopup();
    } else if (!markerConfig.current) {
      marker.closePopup();
    }
  });
}

function dispatchMarkerSelected(state: TripMapState, markerId: string) {
  state.element.dispatchEvent(
    new CustomEvent("trip-map:marker-selected", {
      bubbles: true,
      detail: { id: markerId },
    }),
  );
}

function renderVisibleMarkers(state: TripMapState, fitBounds = true) {
  state.markersLayer.clearLayers();
  state.markerInstances.clear();

  state.visibleMarkers.forEach((markerConfig) => {
    const latLng = L.latLng(markerConfig.lat, markerConfig.lng);
    const marker = L.marker(latLng, {
      icon: createIcon(
        Boolean(markerConfig.current || markerConfig.id === state.focusId),
      ),
      keyboard: true,
    }).addTo(state.markersLayer);

    marker.bindPopup(renderPopup(markerConfig, state.config.mode), {
      closeButton: false,
      autoPanPadding: [24, 24],
      offset: [0, -8],
    });

    if (state.supportsHover && state.config.mode === "home") {
      marker.on("mouseover", () => marker.openPopup());
      marker.on("mouseout", () => marker.closePopup());
      marker.on("click", () => {
        window.location.href = markerConfig.url;
      });
    } else {
      marker.on("click", () => {
        if (state.config.mode === "explorer") {
          updateMarkerFocus(state, markerConfig.id);
          dispatchMarkerSelected(state, markerConfig.id);
        }
      });
    }

    state.markerInstances.set(markerConfig.id, marker);
  });

  if (fitBounds) {
    fitMapToMarkers(state);
  }

  if (state.focusId) {
    updateMarkerFocus(state, state.focusId);
  } else {
    const currentMarker = state.visibleMarkers.find((marker) => marker.current);

    if (currentMarker) {
      updateMarkerFocus(state, currentMarker.id);
    }
  }
}

function initMap(element: HTMLElement) {
  if (initialized.has(element)) {
    return;
  }

  const rawConfig = element.dataset.mapConfig;
  if (!rawConfig) {
    return;
  }

  const config = JSON.parse(rawConfig) as MapConfig;
  const map = L.map(element, {
    scrollWheelZoom: false,
  });

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  const state: TripMapState = {
    config,
    element,
    focusId: null,
    map,
    markerInstances: new Map(),
    markersLayer: L.layerGroup().addTo(map),
    supportsHover:
      window.matchMedia("(hover: hover)").matches &&
      !("ontouchstart" in window),
    visibleMarkers: [...config.markers],
  };

  renderVisibleMarkers(state);

  element.addEventListener("trip-map:set-markers", (event) => {
    const detail = (
      event as CustomEvent<{ markers: MarkerConfig[]; focusId?: string | null }>
    ).detail;
    state.visibleMarkers = detail.markers;
    state.focusId = detail.focusId ?? null;
    renderVisibleMarkers(state);
  });

  element.addEventListener("trip-map:focus-marker", (event) => {
    const detail = (event as CustomEvent<{ id: string | null }>).detail;
    updateMarkerFocus(state, detail.id ?? null);
  });

  initialized.set(element, state);
}

function bootstrapMaps() {
  document.querySelectorAll<HTMLElement>("[data-trip-map]").forEach(initMap);
}

if (document.readyState !== "loading") {
  bootstrapMaps();
} else {
  document.addEventListener("DOMContentLoaded", bootstrapMaps, { once: true });
}

document.addEventListener("astro:page-load", bootstrapMaps);
