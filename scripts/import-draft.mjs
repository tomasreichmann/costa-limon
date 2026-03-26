import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";
import slugify from "slugify";

const draftPath = path.resolve("docs/draft-clanku.docx");
const outputDir = path.resolve("src/content/trips");
const heroImage = "/images/placeholders/costa-limon-landscape.svg";
const geocodeDelayMs = 1200;

const featuredTripIds = new Set([
  "laguna-azul",
  "park-reina-sofia-guardamar-del-segura",
  "parque-del-molino-de-agua-la-mata",
  "altea",
  "laguna-rosa",
  "guadalest",
]);

const queryOverrides = new Map([
  ["Laguna Azul", "Laguna Azul Torrevieja Spain"],
  ["Río Seco", "Rio Seco Rojales Spain"],
  ["Playa Fossil, Guardamar del Segura", "Dunas fosiles Guardamar del Segura Spain"],
  ["Murály San Isidoro, Orihuela", "Murales San Isidoro Orihuela Spain"],
  ["Akvarium Santa Pola", "Acuario Municipal Santa Pola Spain"],
  ["Vallajoyosa", "Villajoyosa Spain"],
  ["Palmeria, Elche", "Palmeral de Elche Spain"],
  ["Torrevieja město", "Torrevieja Spain"],
  ["Cartagena město", "Cartagena Spain"],
  ["Murcia město", "Murcia Spain"],
  ["Ibi", "Ibi Spain"],
  ["Altea", "Altea Spain"],
  ["Playa de la Zenia", "Playa La Zenia Orihuela Costa Spain"],
  ["Playa Flamenca", "Playa Flamenca Orihuela Costa Spain"],
  ["Playa de Nafrugos", "Playa de Los Naufragos Torrevieja Spain"],
  ["Playa Punta Prima", "Punta Prima Orihuela Costa Spain"],
  ["Novelda", "Novelda Spain"],
  ["Přehrada Embalse de Elche", "Embalse de Elche Spain"],
  ["Houbová ulička alicante", "Calle de las Setas Alicante Spain"],
  ["Parque Gulliver, Valencie", "Parque Gulliver Valencia Spain"],
  ["Caravaca de la cruz", "Caravaca de la Cruz Spain"],
  ["Calasparra, Santuario Virgen de la Esperanza", "Santuario Virgen de la Esperanza Calasparra Spain"],
  ["Laguna Rosa", "Laguna Rosa Torrevieja Spain"],
  ["Calblanque, Monte de las Cenizas y Peña del Águila", "Calblanque Spain"],
]);

function cleanText(value) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanHtml(value) {
  return value
    .replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, "")
    .replace(/<p>\s*&nbsp;\s*<\/p>/gi, "")
    .replace(/Začátek formuláře/gi, "")
    .replace(/Konec formuláře/gi, "")
    .trim();
}

function normalizeTitle(rawTitle) {
  return rawTitle.replace(/^\d+\.\s*/, "").trim();
}

function toSlug(value) {
  return slugify(value, {
    lower: true,
    strict: true,
    locale: "cs",
  });
}

function parseFields(rawFieldBlock) {
  const normalized = rawFieldBlock
    .replace(/<br\s*\/?>/gi, "\n")
    .split("\n")
    .map((line) => cleanText(line))
    .filter(Boolean);

  const fields = {};

  for (const line of normalized) {
    const match = line.match(/^([^:]+):\s*(.+)$/);
    if (!match) continue;
    fields[match[1].trim()] = match[2].trim();
  }

  return fields;
}

function isFieldParagraph(paragraph = "") {
  const text = cleanText(paragraph);
  return /^(Typ výletu|Kočárek|Chůze|Náročnost|Parkování|Občerstvení|Koupání|Hřiště)\s*:/i.test(
    text,
  );
}

function normalizeStroller(value = "") {
  const source = value.toLowerCase();
  if (source.includes("částe") || source.includes("terén") || source.includes("sjízd")) return "partial";
  if (source.includes("ano")) return "yes";
  return "no";
}

function normalizeParking(value = "") {
  const source = value.toLowerCase();
  if (!source || source === "-" || source.includes("žádné") || source === "ne") return "none";
  if (source.includes("placen")) return "paid";
  if (source.includes("okol") || source.includes("omezen")) return "limited";
  return "free";
}

function normalizeDifficulty(value = "") {
  const source = value.toLowerCase();
  if (source.includes("obtíž")) return "hard";
  if (source.includes("střed") || source.includes("mír")) return "moderate";
  return "easy";
}

function normalizePlayground(value = "") {
  const source = value.toLowerCase();
  if (!source || source === "ne") return "no";
  if (source.includes("pouze") || source.includes("malé")) return "limited";
  return "yes";
}

function parseWalkKm(value = "") {
  const source = value.toLowerCase().replace(",", ".");
  const km = source.match(/(\d+(?:\.\d+)?)\s*km/);
  if (km) return Number.parseFloat(km[1]);
  const meters = source.match(/(\d+(?:\.\d+)?)\s*m/);
  if (meters) return Number.parseFloat(meters[1]) / 1000;
  return null;
}

function escapeQuotes(value) {
  return value.replaceAll('"', '\\"');
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function geocode(query) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");

  const response = await fetch(url, {
    headers: {
      "User-Agent": "CostaLimonDraftImporter/1.0 (local content import)",
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Geocoding failed for ${query}: ${response.status}`);
  }

  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) return null;

  return {
    lat: Number.parseFloat(data[0].lat),
    lng: Number.parseFloat(data[0].lon),
    addressLabel: data[0].display_name,
  };
}

const { value: html } = await mammoth.convertToHtml({ path: draftPath });
const sections = html.split(/<h2>(.*?)<\/h2>/).slice(1);

await fs.mkdir(outputDir, { recursive: true });

for (let index = 0; index < sections.length; index += 2) {
  const rawTitle = cleanText(sections[index]);
  const cleanTitle = normalizeTitle(rawTitle);
  const slug = toSlug(cleanTitle);
  const sectionHtml = sections[index + 1];
  const paragraphs = Array.from(sectionHtml.matchAll(/<p>([\s\S]*?)<\/p>/gi), (match) => match[0]);
  const fieldIndex = paragraphs.findIndex((paragraph) => paragraph.includes("Typ výletu:"));
  const excerptParagraph = fieldIndex > 0 ? paragraphs[fieldIndex - 1] : "<p></p>";
  const fieldParagraphs =
    fieldIndex >= 0
      ? paragraphs.slice(fieldIndex).filter((paragraph, paragraphIndex) => {
          if (paragraphIndex === 0) return true;
          return isFieldParagraph(paragraph);
        })
      : [];
  const bodyStartIndex = fieldIndex >= 0 ? fieldIndex + fieldParagraphs.length : 1;
  const bodyParagraphs = paragraphs.slice(bodyStartIndex);
  const excerptCandidate = cleanText(excerptParagraph).replace(/\s*\n+\s*/g, " ").trim();
  const fallbackExcerpt = cleanText(bodyParagraphs[0] ?? "").replace(/\s*\n+\s*/g, " ").trim();
  const excerpt = excerptCandidate || fallbackExcerpt;
  const fields = parseFields(fieldParagraphs.join("\n"));
  const bodyHtml = cleanHtml(
    bodyParagraphs.slice(excerptCandidate ? 0 : 1).join(""),
  );

  const query = queryOverrides.get(cleanTitle) ?? `${cleanTitle} Spain`;
  const location = await geocode(query);
  await sleep(geocodeDelayMs);

  const frontmatter = [
    "---",
    `tripId: "${slug}"`,
    `locale: "cs"`,
    `sortOrder: ${Math.floor(index / 2) + 1}`,
    `featured: ${featuredTripIds.has(slug)}`,
    `title: "${escapeQuotes(cleanTitle)}"`,
    `excerpt: "${escapeQuotes(excerpt)}"`,
    `addressLabel: "${escapeQuotes(location?.addressLabel ?? query)}"`,
    `query: "${escapeQuotes(query)}"`,
    "coordinates:",
    `  lat: ${location?.lat ?? 38.3452}`,
    `  lng: ${location?.lng ?? -0.481}`,
    `strollerAccess: "${normalizeStroller(fields["Kočárek"])}"`,
    `walkKm: ${parseWalkKm(fields["Chůze"]) ?? "null"}`,
    `walkNote: "${escapeQuotes(fields["Chůze"] ?? "Bez údaje")}"`,
    `parking: "${normalizeParking(fields["Parkování"])}"`,
    `difficulty: "${normalizeDifficulty(fields["Náročnost"])}"`,
    `refreshments: "${escapeQuotes(fields["Občerstvení"] ?? "Bez údaje")}"`,
    `swimming: "${escapeQuotes(fields["Koupání"] ?? "Bez údaje")}"`,
    `playground: "${normalizePlayground(fields["Hřiště"])}"`,
    `heroImage: "${heroImage}"`,
    "gallery: []",
    "---",
    "",
    bodyHtml,
    "",
  ].join("\n");

  await fs.writeFile(path.join(outputDir, `${slug}.md`), frontmatter, "utf8");
  console.log(`Imported ${cleanTitle}`);
}

console.log("Draft import finished.");
