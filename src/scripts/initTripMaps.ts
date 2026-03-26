import L from "leaflet";
import type { TripPreviewBadge } from "../lib/trips";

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
  mode: "home" | "detail";
  title: string;
  subtitle: string;
};

const initialized = new WeakSet<HTMLElement>();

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
  if (icon === "stroller") {
    return `
      <svg
        class="trip-badge__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 7h5.4a4.6 4.6 0 0 1 0 9.2H9.2" />
        <path d="m6 7 2.2-3h3" />
        <path d="M6 7v4.2a4.8 4.8 0 0 0 4.8 4.8h1.6" />
        <circle cx="9" cy="18" r="1.9" />
        <circle cx="16.5" cy="18" r="1.9" />
      </svg>
    `;
  }

  if (icon === "route") {
    return `
      <svg
        class="trip-badge__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="6" cy="6" r="2.25" />
        <circle cx="18" cy="18" r="2.25" />
        <path d="M8.25 6h3.25a3.5 3.5 0 0 1 0 7h-1a3.5 3.5 0 0 0 0 7h5.25" />
      </svg>
    `;
  }

  if (icon === "difficulty") {
    return `
      <svg
        class="trip-badge__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m4.5 18 4.8-6 3.3 3.9 3.6-6 3.3 8.1" />
        <path d="M4 18h16" />
      </svg>
    `;
  }

  return `
    <svg
      class="trip-badge__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M5 19 9 5h6l4 14" />
      <path d="M8.5 9.5h7" />
      <path d="M10 9.5v5" />
      <path d="M14 9.5v5" />
      <path d="M8.8 14.5h2.4" />
      <path d="M12.8 14.5h2.4" />
    </svg>
  `;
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

function createIcon(current = false) {
  return L.divIcon({
    className: "",
    html: `<div class="map-marker${current ? " map-marker--current" : ""}"></div>`,
    iconSize: current ? [24, 24] : [18, 18],
    iconAnchor: current ? [12, 12] : [9, 9],
    popupAnchor: [0, current ? -14 : -10],
  });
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

  const bounds: [number, number][] = [];
  const supportsHover = window.matchMedia("(hover: hover)").matches && !("ontouchstart" in window);

  config.markers.forEach((markerConfig) => {
    const latLng = L.latLng(markerConfig.lat, markerConfig.lng);
    bounds.push([markerConfig.lat, markerConfig.lng]);

    const marker = L.marker(latLng, {
      icon: createIcon(Boolean(markerConfig.current)),
      keyboard: true,
    }).addTo(map);

    marker.bindPopup(renderPopup(markerConfig, config.mode), {
      closeButton: false,
      autoPanPadding: [24, 24],
      offset: [0, -8],
    });

    if (supportsHover && config.mode === "home") {
      marker.on("mouseover", () => marker.openPopup());
      marker.on("mouseout", () => marker.closePopup());
      marker.on("click", () => {
        window.location.href = markerConfig.url;
      });
    } else if (markerConfig.current) {
      marker.openPopup();
    }
  });

  if (bounds.length === 1) {
    map.setView(bounds[0], config.mode === "detail" ? 10 : 11);
  } else if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [32, 32] });
  } else {
    map.setView([38.3452, -0.481], 8);
  }

  initialized.add(element);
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
