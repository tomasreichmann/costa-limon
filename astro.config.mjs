import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

const [repositoryOwner, repositoryName] = process.env.GITHUB_REPOSITORY?.split("/") ?? [];
const isRootPagesRepo =
  repositoryOwner != null &&
  repositoryName?.toLowerCase() === `${repositoryOwner.toLowerCase()}.github.io`;
const base =
  process.env.BASE_PATH ??
  (process.env.GITHUB_ACTIONS === "true" && repositoryName && !isRootPagesRepo ? `/${repositoryName}` : "/");
const site =
  process.env.SITE_URL ??
  (repositoryOwner
    ? `https://${repositoryOwner}.github.io`
    : "https://example.github.io");

export default defineConfig({
  output: "static",
  site,
  base,
  trailingSlash: "always",
  i18n: {
    locales: ["cs", "en", "es"],
    defaultLocale: "cs",
    routing: {
      prefixDefaultLocale: true,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
