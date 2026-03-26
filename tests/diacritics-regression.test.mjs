import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readdir, readFile, rm } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mojibakeMarkers = [
  "Ã¡",
  "Ã©",
  "Ã­",
  "Ã³",
  "Ãº",
  "Ã½",
  "Ä",
  "Ä›",
  "Å¾",
  "Å™",
  "Å¡",
  "Å¯",
  "Åˆ",
  "Â ",
  "â€“",
  "â€”",
  "â€ž",
  "â€œ",
  "â€ť",
  "â€˜",
  "â€™",
  "â†",
  "ðŸ",
];

function runCommand(command, args) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      shell: process.platform === "win32",
    });

    let stderr = "";

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", rejectPromise);
    child.on("close", (code) => {
      if (code === 0) {
        resolvePromise();
        return;
      }

      rejectPromise(
        new Error(`Command failed with exit code ${code}\n${stderr}`),
      );
    });
  });
}

async function listHtmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await listHtmlFiles(fullPath)));
      continue;
    }

    if (extname(entry.name) === ".html") {
      files.push(fullPath);
    }
  }

  return files;
}

test("build output keeps Czech diacritics intact", async () => {
  await rm(resolve(repoRoot, "dist"), { force: true, recursive: true });
  await runCommand("npm", ["run", "build"]);

  const murciaPage = await readFile(
    resolve(repoRoot, "dist", "cs", "vylet", "murcia-mesto", "index.html"),
    "utf8",
  );

  assert.match(murciaPage, /Murcia je .*živé historické město/s);

  const htmlFiles = await listHtmlFiles(resolve(repoRoot, "dist"));
  assert.ok(htmlFiles.length > 0, "Expected generated HTML files in dist");

  const mojibakeHits = [];

  for (const htmlFile of htmlFiles) {
    const html = await readFile(htmlFile, "utf8");

    for (const marker of mojibakeMarkers) {
      if (html.includes(marker)) {
        mojibakeHits.push(`${htmlFile}: ${marker}`);
      }
    }
  }

  assert.deepEqual(mojibakeHits, []);
});
