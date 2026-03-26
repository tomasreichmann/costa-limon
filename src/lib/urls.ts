const baseUrl = import.meta.env.BASE_URL;

export function withBase(path: string): string {
  if (!path.startsWith("/")) {
    return `${baseUrl}${path}`;
  }

  if (baseUrl !== "/" && path.startsWith(baseUrl)) {
    return path;
  }

  return `${baseUrl}${path.slice(1)}`;
}

export function toPublicAssetUrl(path: string): string {
  if (!path.startsWith("/")) {
    return path;
  }

  return withBase(path);
}
