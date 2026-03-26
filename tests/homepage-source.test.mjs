import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("homepage keeps the hero full-bleed and removes extra recommendation copy", async () => {
  const homepage = await readFile(
    resolve(repoRoot, "src", "pages", "cs", "index.astro"),
    "utf8",
  );

  assert.doesNotMatch(homepage, /Czech-first/);
  assert.doesNotMatch(homepage, /MVP live/);
  assert.doesNotMatch(homepage, /Architektura je .* EN i ES\./);
  assert.doesNotMatch(
    homepage,
    /Stitch vizuál, Astro jádro a data z reálného draftu\./,
  );
  assert.doesNotMatch(
    homepage,
    /Začněte na místech, která se dobře čtou i z mapy/,
  );
  assert.match(homepage, /home-hero-bleed/);
  assert.match(homepage, /w-screen/);
});

test("map header and navigation remove project meta hints", async () => {
  const [header, tripsMap] = await Promise.all([
    readFile(resolve(repoRoot, "src", "components", "Header.astro"), "utf8"),
    readFile(resolve(repoRoot, "src", "components", "TripsMap.astro"), "utf8"),
  ]);

  assert.doesNotMatch(header, /O projektu/);
  assert.doesNotMatch(tripsMap, /Hover preview/);
  assert.doesNotMatch(tripsMap, /Klik otevře detail/);
});

test("trip cards use icon-only labels and detail page keeps the address chip above the title", async () => {
  const [tripCard, tripFacts, tripLib, detailPage] = await Promise.all([
    readFile(resolve(repoRoot, "src", "components", "TripCard.astro"), "utf8"),
    readFile(resolve(repoRoot, "src", "components", "TripFacts.astro"), "utf8"),
    readFile(resolve(repoRoot, "src", "lib", "trips.ts"), "utf8"),
    readFile(
      resolve(repoRoot, "src", "pages", "cs", "vylet", "[slug].astro"),
      "utf8",
    ),
  ]);

  assert.match(tripCard, /trip-badge__icon/);
  assert.match(tripCard, /title="Kočárek"/);
  assert.match(tripCard, /title="Parkování"/);

  assert.doesNotMatch(tripFacts, /getMapUrl/);
  assert.doesNotMatch(tripFacts, /icon:\s*"pin"/);
  assert.doesNotMatch(tripFacts, /<strong>\{fact\.label\}:/);
  assert.match(tripFacts, /title=\{fact\.label\}/);

  assert.match(detailPage, /href=\{getMapUrl\(entry\)\}/);
  assert.match(
    detailPage,
    /<PillChip text=\{entry\.data\.addressLabel\} icon="pin"/,
  );
  assert.match(tripLib, /yes:\s*"✔️"/);
});
