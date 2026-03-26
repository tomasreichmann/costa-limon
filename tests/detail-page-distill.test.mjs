import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("detail page removes redundant overview, map copy, and quick tips blocks", async () => {
  const detailPage = await readFile(
    resolve(repoRoot, "src", "pages", "cs", "vylet", "[slug].astro"),
    "utf8",
  );

  assert.doesNotMatch(detailPage, /Praktický přehled/);
  assert.doesNotMatch(
    detailPage,
    /Z tohohle detailu se má dát rychle rozhodnout/,
  );
  assert.doesNotMatch(detailPage, /Poloha a okolní výlety/);
  assert.doesNotMatch(detailPage, /Aktuální výlet je zvýrazněný/);
  assert.doesNotMatch(detailPage, /Rychlé tipy/);
  assert.doesNotMatch(detailPage, /Pokud je označený kočárek jako terénní/);
  assert.doesNotMatch(
    detailPage,
    /Nearby mapa je stavěná pro spontánní rozhodnutí během dne/,
  );
  assert.doesNotMatch(
    detailPage,
    /Adresní údaje jsou v MVP pracovně sjednocené/,
  );
});

test("TripsMap renders its header only when title or subtitle is provided", async () => {
  const tripsMap = await readFile(
    resolve(repoRoot, "src", "components", "TripsMap.astro"),
    "utf8",
  );

  assert.match(tripsMap, /const hasHeader = Boolean\(title \|\| subtitle\);/);
  assert.match(tripsMap, /hasHeader\s*&&\s*\(/);
});

test("detail page intro uses a full-bleed background hero instead of a framed image card", async () => {
  const detailPage = await readFile(
    resolve(repoRoot, "src", "pages", "cs", "vylet", "[slug].astro"),
    "utf8",
  );

  assert.match(detailPage, /<main>/);
  assert.match(
    detailPage,
    /left-1\/2 right-1\/2 -mx-\[50vw\] w-screen overflow-hidden/,
  );
  assert.match(detailPage, /src=\{heroImageSrc\}/);
  assert.match(
    detailPage,
    /class="absolute inset-0 h-full w-full object-cover object-center"/,
  );
  assert.match(
    detailPage,
    /class="page-shell relative py-10 sm:py-14 lg:py-16"/,
  );
  assert.doesNotMatch(
    detailPage,
    /rounded-\[var\(--radius-shell\)\] surface-band p-5 shadow-\[var\(--shadow-editorial\)\]/,
  );
});
