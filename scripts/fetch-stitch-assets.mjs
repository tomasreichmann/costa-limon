import fs from "node:fs/promises";
import path from "node:path";

const projectId = process.env.STITCH_PROJECT_ID ?? "17806670706425313066";
const targetDir = process.env.STITCH_OUTPUT_DIR ?? path.resolve("docs/design/stitch/latest");
const configPath =
  process.env.MCP_CONFIG_PATH ??
  path.join(process.env.APPDATA ?? "", "Code", "User", "mcp.json");

async function callMcp(server, apiKey, payload) {
  const response = await fetch(server, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "X-Goog-Api-Key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`MCP request failed with ${response.status} ${response.statusText}`);
  }

  return response.json();
}

async function downloadFile(url, filePath) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed for ${url}: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  await fs.writeFile(filePath, Buffer.from(arrayBuffer));
}

function slugifyName(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

const config = JSON.parse(await fs.readFile(configPath, "utf8"));
const stitch = config?.servers?.stitch;

if (!stitch?.url || !stitch?.headers?.["X-Goog-Api-Key"]) {
  throw new Error(`Stitch server config not found in ${configPath}`);
}

await fs.mkdir(targetDir, { recursive: true });

const projectResponse = await callMcp(stitch.url, stitch.headers["X-Goog-Api-Key"], {
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: {
    name: "get_project",
    arguments: {
      name: `projects/${projectId}`,
    },
  },
});

const screensResponse = await callMcp(stitch.url, stitch.headers["X-Goog-Api-Key"], {
  jsonrpc: "2.0",
  id: 2,
  method: "tools/call",
  params: {
    name: "list_screens",
    arguments: {
      projectId,
    },
  },
});

const project = projectResponse.result.structuredContent;
const screens = screensResponse.result.structuredContent.screens;

await fs.writeFile(path.join(targetDir, "project.json"), JSON.stringify(project, null, 2));
await fs.writeFile(path.join(targetDir, "screens.json"), JSON.stringify(screens, null, 2));

for (const screen of screens) {
  const safeName = slugifyName(screen.title);
  const htmlPath = path.join(targetDir, `${safeName}.html`);
  const screenshotPath = path.join(targetDir, `${safeName}.jpg`);

  if (screen.htmlCode?.downloadUrl) {
    await downloadFile(screen.htmlCode.downloadUrl, htmlPath);
  }

  if (screen.screenshot?.downloadUrl) {
    await downloadFile(screen.screenshot.downloadUrl, screenshotPath);
  }
}

console.log(`Saved Stitch assets for project ${projectId} to ${targetDir}`);
