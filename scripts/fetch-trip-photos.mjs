import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const TRIPS_DIR = path.join(ROOT, "src/content/trips");
const OUTPUT_DIR = path.join(ROOT, "public/images/trips");
const MANIFEST_PATH = path.join(ROOT, "docs/design/placeholder-photo-sources.json");
const PLACEHOLDER_IMAGE = "/images/placeholders/costa-limon-landscape.svg";
const DOWNLOAD_LOCAL = process.env.LOCAL_PHOTOS === "1";

const TITLE_OVERRIDES = {
  "cartagena-mesto": "File:Teatro romano de Cartagena, España, 2022-07-16, DD 02.jpg",
  "cuevas-del-rodeo-rojales": "File:The Rojales caves in Spain eller grottene i Rojales i Spania-49.JPG",
  "el-palmeral-alicante": "File:Parque del Palmeral -12.jpg",
  "laguna-azul":
    "File:Parque Natural de las Lagunas de La Mata y Torrevieja - Torrevieja, Spain 2024-02-04 (01).jpg",
  "muraly-san-isidoro-orihuela": "File:Orihuela - Murales de San Isidro 08.jpg",
  "murcia-mesto": "File:Catedral de Santa María, Murcia, España, 2022-07-12, DD 33-35 HDR.jpg",
  orihuela: "File:Catedral de Orihuela, Alicante.jpg",
  "park-reina-sofia-guardamar-del-segura": "File:Guardamar del Segura - Parque Reina Sofía.jpg",
  "parque-del-molino-de-agua-la-mata":
    "File:Parque Natural de las Lagunas de La Mata y Torrevieja - Torrevieja, Spain 2024-02-04 (03).jpg",
  "playa-de-la-zenia": "File:Orihuela, cala Bosque - panoramio.jpg",
  "playa-fossil-guardamar-del-segura": "File:Cabo Roig coast 02.jpeg",
  "prehrada-embalse-de-elche": "File:Pantano de Elche.jpg",
  "rio-seco": "File:Río Seco (Alicante).jpg",
  "salinas-y-arenales-de-san-pedro-del-pinatar": "File:Salinas de San Pedro del Pinatar (1).jpg",
  "torrevieja-mesto": "File:Torrevieja - Paseo Juan Aparicio 03.jpg",
  vallajoyosa: "File:Playa Centro, Villajoyosa, España, 2014-07-03, DD 27.JPG",
};

const SEARCH_OVERRIDES = {
  "cartagena-mesto": "Cartagena Roman theatre",
  "cuevas-del-rodeo-rojales": "Rojales Spain",
  "el-palmeral-alicante": "Parque El Palmeral Alicante",
  "laguna-azul": "Laguna de Torrevieja",
  "muraly-san-isidoro-orihuela": "San Isidro Orihuela murals",
  "murcia-mesto": "Murcia Cathedral",
  orihuela: "Orihuela cathedral",
  "park-reina-sofia-guardamar-del-segura": "Parque Reina Sofia Guardamar",
  "parque-del-molino-de-agua-la-mata": "Parque natural de las Lagunas de La Mata y Torrevieja",
  "playa-de-la-zenia": "Playa La Zenia",
  "playa-fossil-guardamar-del-segura": "Cabo Roig coast",
  "prehrada-embalse-de-elche": "Pantano de Elche",
  "rio-seco": "Rio Seco Alicante",
  "salinas-y-arenales-de-san-pedro-del-pinatar": "San Pedro del Pinatar salt flats",
  "torrevieja-mesto": "Paseo Juan Aparicio Torrevieja",
  vallajoyosa: "Playa Centro Villajoyosa",
};

const REJECT_TOKENS = [
  "map",
  "plan",
  "locator",
  "flag",
  "escudo",
  "logo",
  "svg",
  "coat of arms",
  "szyld",
  "sign",
  "subestación",
  "roundabout",
  "street corner",
  "road at",
  "busy paseo",
  "iss",
];

const PREFER_TOKENS = [
  "beach",
  "playa",
  "park",
  "parque",
  "laguna",
  "castle",
  "castillo",
  "murales",
  "caves",
  "cave",
  "cala",
  "palmeral",
  "paseo",
  "salinas",
  "island",
  "teatro",
  "theatre",
  "fonts",
  "pantano",
];

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    throw new Error("Missing frontmatter block.");
  }

  const fields = Object.create(null);
  for (const line of match[1].split(/\r?\n/)) {
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const rawValue = line.slice(separatorIndex + 1).trim();
    fields[key] = rawValue.replace(/^"|"$/g, "");
  }

  return {
    raw: match[0],
    fields,
  };
}

function getExtensionFromUrl(imageUrl) {
  const extension = path.extname(new URL(imageUrl).pathname).toLowerCase();
  if (extension === ".jpeg") {
    return ".jpg";
  }

  if ([".jpg", ".png", ".webp"].includes(extension)) {
    return extension;
  }

  return ".jpg";
}

function scoreResult(title, query) {
  const normalizedTitle = title.toLowerCase();
  const normalizedQuery = query.toLowerCase();

  let score = 0;

  if (normalizedTitle.endsWith(".jpg") || normalizedTitle.endsWith(".jpeg")) {
    score += 24;
  }

  if (normalizedTitle.endsWith(".png")) {
    score -= 12;
  }

  for (const token of REJECT_TOKENS) {
    if (normalizedTitle.includes(token)) {
      score -= 50;
    }
  }

  for (const token of PREFER_TOKENS) {
    if (normalizedTitle.includes(token)) {
      score += 8;
    }
  }

  for (const token of normalizedQuery.split(/\s+/).filter((part) => part.length > 2)) {
    if (normalizedTitle.includes(token)) {
      score += 10;
    }
  }

  return score;
}

async function fetchCommonsJson(searchParams) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  for (const [key, value] of Object.entries(searchParams)) {
    url.searchParams.set(key, value);
  }

  const response = await fetchWithRetry(url);
  if (!response.ok) {
    throw new Error(`Commons API failed: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

async function fetchWithRetry(url, options = {}, attempt = 0) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "User-Agent": "CostaLimonMVP/1.0 (placeholder-photo-fetch)",
      ...(options.headers ?? {}),
    },
  });

  if ([429, 502, 503, 504].includes(response.status) && attempt < 5) {
    const delayMs = 1200 * (attempt + 1);
    await sleep(delayMs);
    return fetchWithRetry(url, options, attempt + 1);
  }

  return response;
}

async function resolvePhotoByTitle(title) {
  const data = await fetchCommonsJson({
    action: "query",
    format: "json",
    origin: "*",
    prop: "imageinfo",
    titles: title,
    iiprop: "url",
    iiurlwidth: "1600",
  });

  const page = Object.values(data.query?.pages ?? {}).find((entry) => entry.imageinfo?.[0]);
  if (!page) {
    return null;
  }

  const imageInfo = page.imageinfo[0];
  return {
    title: page.title,
    imageUrl: imageInfo.thumburl ?? imageInfo.url,
    sourceUrl: imageInfo.descriptionurl ?? imageInfo.descriptionshorturl ?? imageInfo.url,
  };
}

async function searchPhoto(query) {
  const data = await fetchCommonsJson({
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${query} filetype:bitmap`,
    gsrlimit: "8",
    prop: "imageinfo",
    iiprop: "url",
    iiurlwidth: "1600",
  });

  const pages = Object.values(data.query?.pages ?? {})
    .filter((entry) => entry.imageinfo?.[0])
    .map((entry) => {
      const imageInfo = entry.imageinfo[0];
      return {
        title: entry.title,
        imageUrl: imageInfo.thumburl ?? imageInfo.url,
        sourceUrl: imageInfo.descriptionurl ?? imageInfo.descriptionshorturl ?? imageInfo.url,
        score: scoreResult(entry.title, query),
      };
    })
    .sort((left, right) => right.score - left.score);

  return pages[0] ?? null;
}

async function downloadFile(imageUrl, targetPath) {
  const response = await fetchWithRetry(imageUrl);
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status} ${response.statusText}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(targetPath, buffer);
}

function replaceHeroImage(content, heroImage) {
  if (/^heroImage:/m.test(content)) {
    return content.replace(/^heroImage:\s*".*"$/m, `heroImage: "${heroImage}"`);
  }

  return content.replace(/^gallery:\s*\[\]$/m, `heroImage: "${heroImage}"\ngallery: []`);
}

async function main() {
  if (DOWNLOAD_LOCAL) {
    await fs.mkdir(OUTPUT_DIR, { recursive: true });
  }
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  const manifestEntries = [];
  const files = (await fs.readdir(TRIPS_DIR)).filter((file) => file.endsWith(".md")).sort();

  for (const fileName of files) {
    const filePath = path.join(TRIPS_DIR, fileName);
    const content = await fs.readFile(filePath, "utf8");
    const { fields } = parseFrontmatter(content);
    const slug = fields.slug ?? fileName.replace(/\.md$/, "");
    const currentHeroImage = fields.heroImage ?? "";

    if (currentHeroImage && currentHeroImage !== PLACEHOLDER_IMAGE) {
      manifestEntries.push({
        slug,
        status: "kept-existing",
        heroImage: currentHeroImage,
      });
      continue;
    }

    const overrideTitle = TITLE_OVERRIDES[slug];
    const query = SEARCH_OVERRIDES[slug] ?? fields.query ?? fields.title ?? slug;
    const photo = overrideTitle ? await resolvePhotoByTitle(overrideTitle) : await searchPhoto(query);

    if (!photo) {
      manifestEntries.push({
        slug,
        status: "missing",
        query,
      });
      continue;
    }

    let heroImage = photo.imageUrl;
    let delivery = "remote";

    if (DOWNLOAD_LOCAL) {
      const extension = getExtensionFromUrl(photo.imageUrl);
      const relativeOutputPath = `/images/trips/${slug}${extension}`;
      const absoluteOutputPath = path.join(OUTPUT_DIR, `${slug}${extension}`);
      await downloadFile(photo.imageUrl, absoluteOutputPath);
      heroImage = relativeOutputPath;
      delivery = "local";
    }

    const updatedContent = replaceHeroImage(content, heroImage);
    await fs.writeFile(filePath, updatedContent, "utf8");

    manifestEntries.push({
      slug,
      status: overrideTitle ? "manual-title" : "search",
      query,
      commonsTitle: photo.title,
      sourceUrl: photo.sourceUrl,
      delivery,
      heroImage,
    });

    console.log(`Saved ${slug} -> ${heroImage}`);
    await sleep(400);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: "Wikimedia Commons",
    entries: manifestEntries,
  };

  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
