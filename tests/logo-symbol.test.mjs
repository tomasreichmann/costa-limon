import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("header and footer use a larger logo symbol without CSS background fill", async () => {
  const [header, footer] = await Promise.all([
    readFile(resolve(repoRoot, "src", "components", "Header.astro"), "utf8"),
    readFile(resolve(repoRoot, "src", "components", "Footer.astro"), "utf8"),
  ]);

  assert.match(header, /\/images\/costa-limon-symbol\.png/);
  assert.match(footer, /\/images\/costa-limon-symbol\.png/);
  assert.doesNotMatch(
    header,
    /bg-\[linear-gradient\(135deg,var\(--color-primary-soft\),#ffdd71\)\]/,
  );
  assert.doesNotMatch(
    footer,
    /bg-\[linear-gradient\(135deg,var\(--color-primary-soft\),#ffdd71\)\]/,
  );
  assert.match(
    header,
    /class="[^"]*h-(?:11|12|14) w-(?:11|12|14)[^"]*object-contain[^"]*"/,
  );
  assert.match(
    footer,
    /class="[^"]*h-(?:11|12|14) w-(?:11|12|14)[^"]*object-contain[^"]*"/,
  );
});
