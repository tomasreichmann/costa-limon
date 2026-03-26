import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("homepage hero includes explorer widget and practical legend", async () => {
  const homepage = await readFile(
    resolve(repoRoot, "src", "pages", "cs", "index.astro"),
    "utf8",
  );

  assert.match(homepage, /action=\{withBase\("\/cs\/vylety\/"\)\}/);
  assert.match(homepage, /name="q"/);
  assert.match(homepage, /name="stroller"/);
  assert.match(homepage, /name="difficulty"/);
  assert.match(homepage, /name="parking"/);
  assert.match(homepage, /Najít výlet/);
  assert.match(homepage, /Filtrování výletů podle:/);
  assert.match(homepage, /Všech \{trips\.length\} výletů/);
  assert.match(homepage, /tripLegendFacts\.map/);
  assert.match(homepage, /<TripFactPill/);
  assert.match(homepage, /class="hero-legend-pill"/);
  assert.doesNotMatch(homepage, /Legenda ikon/);
  assert.doesNotMatch(homepage, /7 parametrů:/);
  assert.doesNotMatch(homepage, /Mapa 36 míst/);
});
