import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function runCommand(command, args, env = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      env: {
        ...process.env,
        ...env,
      },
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

async function buildSite(env) {
  const outDir = await mkdtemp(join(tmpdir(), "costa-limon-pages-"));

  await runCommand("npm", ["run", "build", "--", "--outDir", outDir], env);

  return outDir;
}

test("project Pages build prefixes local routes and assets with the repo base", async (t) => {
  const outDir = await buildSite({
    GITHUB_ACTIONS: "true",
    GITHUB_REPOSITORY: "demo/costa-limon",
  });
  t.after(() => rm(outDir, { force: true, recursive: true }));

  const [indexPage, homePage, detailPage] = await Promise.all([
    readFile(resolve(outDir, "index.html"), "utf8"),
    readFile(resolve(outDir, "cs", "index.html"), "utf8"),
    readFile(
      resolve(outDir, "cs", "vylet", "cartagena-mesto", "index.html"),
      "utf8",
    ),
  ]);

  assert.match(indexPage, /url=\/costa-limon\/cs\//);
  assert.match(homePage, /href="\/costa-limon\/cs\/#mapa"/);
  assert.match(
    homePage,
    /src="\/costa-limon\/images\/costa-limon-symbol\.png"/,
  );
  assert.match(detailPage, /href="\/costa-limon\/cs\/#mapa"/);
  assert.match(
    detailPage,
    /src="\/costa-limon\/images\/costa-limon-symbol\.png"/,
  );
  assert.match(detailPage, /&#34;url&#34;:&#34;\/costa-limon\/cs\/vylet\//);
  assert.doesNotMatch(homePage, /href="\/cs\/#mapa"/);
  assert.doesNotMatch(homePage, /src="\/images\/costa-limon-symbol\.png"/);
});

test("root Pages repo keeps root-based links", async (t) => {
  const outDir = await buildSite({
    GITHUB_ACTIONS: "true",
    GITHUB_REPOSITORY: "demo/demo.github.io",
  });
  t.after(() => rm(outDir, { force: true, recursive: true }));

  const indexPage = await readFile(resolve(outDir, "index.html"), "utf8");

  assert.match(indexPage, /url=\/cs\//);
  assert.doesNotMatch(indexPage, /content="2;url=\/demo\.github\.io\//);
});
