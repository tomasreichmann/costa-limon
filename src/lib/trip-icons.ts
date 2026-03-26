export type TripFactIcon =
  | "stroller"
  | "route"
  | "parking"
  | "difficulty"
  | "refreshments"
  | "swimming"
  | "playground";

function svgWrapper(className: string, body: string) {
  const safeClassName = className.replaceAll('"', "&quot;");

  return `
    <svg
      class="${safeClassName}"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      ${body}
    </svg>
  `;
}

export function getTripIconSvg(
  icon: TripFactIcon,
  className = "trip-badge__icon",
) {
  if (icon === "stroller") {
    return svgWrapper(
      className,
      `
        <path d="M6 7h5.4a4.6 4.6 0 0 1 0 9.2H9.2" />
        <path d="m6 7 2.2-3h3" />
        <path d="M6 7v4.2a4.8 4.8 0 0 0 4.8 4.8h1.6" />
        <circle cx="9" cy="18" r="1.9" />
        <circle cx="16.5" cy="18" r="1.9" />
      `,
    );
  }

  if (icon === "route") {
    return svgWrapper(
      className,
      `
        <circle cx="6" cy="6" r="2.25" />
        <circle cx="18" cy="18" r="2.25" />
        <path d="M8.25 6h3.25a3.5 3.5 0 0 1 0 7h-1a3.5 3.5 0 0 0 0 7h5.25" />
      `,
    );
  }

  if (icon === "parking") {
    return svgWrapper(
      className,
      `
        <rect x="4.5" y="4.5" width="15" height="15" rx="4" />
        <path d="M10 15.5V8.5h3.3a2.25 2.25 0 0 1 0 4.5H10" />
      `,
    );
  }

  if (icon === "difficulty") {
    return svgWrapper(
      className,
      `
        <path d="m4.5 18 4.8-6 3.3 3.9 3.6-6 3.3 8.1" />
        <path d="M4 18h16" />
      `,
    );
  }

  if (icon === "refreshments") {
    return svgWrapper(
      className,
      `
        <path d="M6.5 4.5h7v6.2a3.5 3.5 0 0 1-7 0Z" />
        <path d="M13.5 6h2.2a2.3 2.3 0 0 1 0 4.6h-2.2" />
        <path d="M8 20h4" />
        <path d="M10 14.2V20" />
      `,
    );
  }

  if (icon === "swimming") {
    return svgWrapper(
      className,
      `
        <path d="M3.5 15.5c1.3 0 1.9-1 3.1-1s1.8 1 3.1 1 1.9-1 3.1-1 1.8 1 3.1 1 1.9-1 3.1-1" />
        <path d="M3.5 19c1.3 0 1.9-1 3.1-1s1.8 1 3.1 1 1.9-1 3.1-1 1.8 1 3.1 1 1.9-1 3.1-1" />
        <path d="M9.5 10.5a2.5 2.5 0 1 1 5 0" />
      `,
    );
  }

  return svgWrapper(
    className,
    `
      <path d="M5 19 9 5h6l4 14" />
      <path d="M8.5 9.5h7" />
      <path d="M10 9.5v5" />
      <path d="M14 9.5v5" />
      <path d="M8.8 14.5h2.4" />
      <path d="M12.8 14.5h2.4" />
    `,
  );
}
