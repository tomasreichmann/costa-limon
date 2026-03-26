import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("trip explorer page, script, and navigation are wired for live filtering", async () => {
  const explorerPagePath = resolve(
    repoRoot,
    "src",
    "pages",
    "cs",
    "vylety",
    "index.astro",
  );
  const explorerScriptPath = resolve(
    repoRoot,
    "src",
    "scripts",
    "initTripExplorer.ts",
  );

  await Promise.all([access(explorerPagePath), access(explorerScriptPath)]);

  const [explorerPage, explorerScript, header, tripsMap] = await Promise.all([
    readFile(explorerPagePath, "utf8"),
    readFile(explorerScriptPath, "utf8"),
    readFile(resolve(repoRoot, "src", "components", "Header.astro"), "utf8"),
    readFile(resolve(repoRoot, "src", "components", "TripsMap.astro"), "utf8"),
  ]);

  assert.match(explorerPage, /data-trip-explorer/);
  assert.match(explorerPage, /data-trip-results/);
  assert.match(explorerPage, /Seznam/);
  assert.match(explorerPage, /Mapa/);
  assert.match(explorerPage, /q/);
  assert.match(explorerPage, /stroller/);
  assert.match(explorerPage, /walk/);
  assert.match(explorerPage, /parking/);
  assert.match(explorerPage, /difficulty/);
  assert.match(explorerPage, /refreshments/);
  assert.match(explorerPage, /swimming/);
  assert.match(explorerPage, /playground/);
  assert.match(explorerPage, /toPublicAssetUrl/);
  assert.match(explorerPage, /heroImageSrc/);
  assert.match(
    explorerPage,
    /left-1\/2 right-1\/2 -mx-\[50vw\] w-screen overflow-hidden/,
  );
  assert.match(
    explorerPage,
    /<TripIcon icon="stroller" class="explorer-label__icon" \/>/,
  );
  assert.match(
    explorerPage,
    /<TripIcon icon="route" class="explorer-label__icon" \/>/,
  );
  assert.doesNotMatch(explorerPage, /Rychlý filtr/);
  assert.doesNotMatch(
    explorerPage,
    /Vyberte kombinaci, která dává smysl vašemu dni/,
  );
  assert.doesNotMatch(explorerPage, /Mapa výsledků/);
  assert.doesNotMatch(explorerPage, /lg:sticky/);

  assert.match(explorerScript, /URLSearchParams/);
  assert.match(explorerScript, /trip-map:set-markers/);
  assert.match(explorerScript, /trip-map:focus-marker/);
  assert.match(explorerScript, /history\.replaceState/);

  assert.match(header, /\/cs\/vylety\//);
  assert.match(header, /Výlety/);

  assert.match(tripsMap, /mode\?: "home" \| "detail" \| "explorer"/);
});
