import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("trip content schema and sample entries include structured explorer fields", async () => {
  const [config, caravaca, calblanque, tripLib] = await Promise.all([
    readFile(resolve(repoRoot, "src", "content", "config.ts"), "utf8"),
    readFile(
      resolve(repoRoot, "src", "content", "trips", "caravaca-de-la-cruz.md"),
      "utf8",
    ),
    readFile(
      resolve(
        repoRoot,
        "src",
        "content",
        "trips",
        "calblanque-monte-de-las-cenizas-y-pena-del-aguila.md",
      ),
      "utf8",
    ),
    readFile(resolve(repoRoot, "src", "lib", "trips.ts"), "utf8"),
  ]);

  assert.match(
    config,
    /walkCategory: z\.enum\(\["short", "medium", "long", "flex"\]\)/,
  );
  assert.match(
    config,
    /refreshmentsAvailability: z\.enum\(\["yes", "limited", "no", "unknown"\]\)/,
  );
  assert.match(
    config,
    /swimmingAvailability: z\.enum\(\["yes", "limited", "no", "unknown"\]\)/,
  );

  assert.match(caravaca, /walkCategory: "medium"/);
  assert.match(caravaca, /refreshmentsAvailability: "yes"/);
  assert.match(caravaca, /swimmingAvailability: "no"/);

  assert.match(calblanque, /walkCategory: "long"/);
  assert.match(calblanque, /refreshmentsAvailability: "no"/);
  assert.match(calblanque, /swimmingAvailability: "yes"/);

  assert.match(tripLib, /export type TripExplorerFilters = {/);
  assert.match(tripLib, /export function getTripFilterOptions/);
});
