/** Refresh the monthly nominal discount return fares for five routes to Sydney. */
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const sourceUrl = "https://www.bitre.gov.au/resource/aviation/domestic-airfares";
const output = fileURLToPath(new URL("../data/fares.json", import.meta.url));
const airports = new Map([
  ["Coffs Harbour", "CFS"],
  ["Port Macquarie", "PQQ"],
  ["Ballina", "BNK"],
  ["Brisbane", "BNE"],
  ["Melbourne", "MEL"],
]);

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`BITRE download failed (${response.status}): ${url}`);
  return response.text();
}

function findFareCsv(html) {
  const links = new Set();
  for (const match of html.matchAll(/<a\b[^>]*?\shref\s*=\s*["']([^"']+\.csv(?:[?#][^"']*)?)["']/gi)) {
    links.add(new URL(match[1].replaceAll("&amp;", "&"), sourceUrl).href);
  }
  const fares = [...links].filter((url) => /fare/i.test(new URL(url).pathname));
  const candidates = fares.length ? fares : [...links];
  if (candidates.length !== 1) {
    throw new Error(`Expected one discount fare CSV on ${sourceUrl}, found ${candidates.length}`);
  }
  return candidates[0];
}

// The BITRE table uses one record per line. Support quoted and unquoted fields.
function fields(line) {
  const values = [];
  const pattern = /(?:"((?:[^"]|"")*)"|([^",]*))(?:,|$)/y;
  while (pattern.lastIndex < line.length) {
    const match = pattern.exec(line);
    if (!match) throw new Error("Invalid CSV quoting in BITRE fares");
    values.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim());
  }
  if (line.endsWith(",")) values.push("");
  return values;
}

function extractFares(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const columns = fields(header);
  const required = ["YearMonth", "Port1", "Port2", "$Value"];
  const indices = required.map((name) => {
    const index = columns.indexOf(name);
    if (index < 0) throw new Error(`Missing BITRE fare column: ${name}`);
    return index;
  });

  const surveys = new Map();
  for (const line of lines) {
    if (!line.trim()) continue;
    const row = fields(line);
    if (row.length !== columns.length) throw new Error("Unexpected column count in BITRE fare CSV");
    const [yearMonth, port1, port2, value] = indices.map((index) => row[index]);
    if (!/^\d{4}(0[1-9]|1[0-2])$/.test(yearMonth)) throw new Error(`Invalid survey month: ${yearMonth}`);
    const month = `${yearMonth.slice(0, 4)}-${yearMonth.slice(4)}`;
    if (!surveys.has(month)) surveys.set(month, new Map());
    const otherPort = port1 === "Sydney" ? port2 : port2 === "Sydney" ? port1 : undefined;
    const code = airports.get(otherPort);
    if (!code) continue;
    const survey = surveys.get(month);
    if (survey.has(code)) throw new Error(`Duplicate ${code} fare in ${month}`);
    survey.set(code, Number(value));
  }

  const latest = [...surveys.keys()].sort().at(-1);
  if (!latest) throw new Error("Empty BITRE fare series");
  const [year, month] = latest.split("-").map(Number);
  const months = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(year, month - 12 + i)).toISOString().slice(0, 7)
  );
  const routes = {};
  for (const code of airports.values()) {
    routes[code] = months.map((period) => {
      const fare = surveys.get(period)?.get(code);
      if (!Number.isFinite(fare) || fare <= 0) throw new Error(`Missing or invalid ${code} fare in ${period}`);
      return fare;
    });
  }
  return { months, routes };
}

const csvUrl = findFareCsv(await download(sourceUrl));
console.log(`Downloading ${csvUrl}`);
const { months, routes } = extractFares(await download(csvUrl));
const latest = months.at(-1);
if (existsSync(output) && JSON.parse(readFileSync(output, "utf8")).months.at(-1) > latest) {
  throw new Error(`BITRE returned an older fare series ending ${latest}. Keeping the existing snapshot.`);
}

const temporary = `${output}.${process.pid}.tmp`;
try {
  writeFileSync(temporary, JSON.stringify({ sourceUrl, csvUrl, months, routes }, null, 2) + "\n");
  renameSync(temporary, output);
} finally {
  rmSync(temporary, { force: true });
}
console.log(`Wrote 12 monthly return fares per route through ${latest}`);
