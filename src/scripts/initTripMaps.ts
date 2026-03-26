import L from "leaflet";

type MarkerConfig = {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  lat: number;
  lng: number;
  badges: string[];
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

function renderPopup(marker: MarkerConfig, mode: MapConfig["mode"]) {
  const badges = marker.badges.map((badge) => `<span>${escapeHtml(badge)}</span>`).join("");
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
