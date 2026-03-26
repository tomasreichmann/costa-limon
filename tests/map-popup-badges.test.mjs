import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("map popup preview badges keep icon metadata and render svg icons", async () => {
  const [tripLib, initTripMaps] = await Promise.all([
    readFile(resolve(repoRoot, "src", "lib", "trips.ts"), "utf8"),
    readFile(resolve(repoRoot, "src", "scripts", "initTripMaps.ts"), "utf8"),
  ]);

  assert.match(tripLib, /export type TripPreviewBadge = {/);
  assert.match(tripLib, /badges:\s*TripPreviewBadge\[\]/);
  assert.match(tripLib, /icon:\s*"stroller"/);
  assert.match(tripLib, /icon:\s*"route"/);
  assert.match(tripLib, /icon:\s*"difficulty"/);

  assert.match(initTripMaps, /function renderBadgeIcon/);
  assert.match(initTripMaps, /class="trip-badge map-popup-badge"/);
  assert.match(initTripMaps, /trip-badge__icon/);
});
