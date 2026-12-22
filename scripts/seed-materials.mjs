import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

function parseCsv(source) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }

  const [headers, ...records] = rows;
  if (!headers?.length) throw new Error("The materials CSV has no header row.");
  return records.map((values, lineIndex) => {
    if (values.length !== headers.length) throw new Error(`CSV row ${lineIndex + 2} has ${values.length} fields; expected ${headers.length}.`);
    return Object.fromEntries(headers.map((header, index) => [header, values[index]]));
  });
}

function numberOrNull(value, field, rowNumber) {
  if (value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error(`Invalid ${field} on CSV row ${rowNumber}.`);
  return number;
}

const csv = await readFile(resolve(process.cwd(), "data/scrap_materials.csv"), "utf8");
const records = parseCsv(csv);
const prepared = records.map((row, index) => {
  const rowNumber = index + 2;
  const required = ["name", "category", "condition", "unit", "currency", "source_url", "source_date", "pricing_status"];
  for (const field of required) {
    if (!row[field]?.trim()) throw new Error(`Missing ${field} on CSV row ${rowNumber}.`);
  }
  const minPrice = numberOrNull(row.min_price, "min_price", rowNumber);
  const maxPrice = numberOrNull(row.max_price, "max_price", rowNumber);
  if ((minPrice === null) !== (maxPrice === null)) throw new Error(`Both price bounds must be set together on CSV row ${rowNumber}.`);
  if (minPrice !== null && maxPrice !== null && (minPrice < 0 || maxPrice < minPrice)) throw new Error(`Invalid price range on CSV row ${rowNumber}.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.source_date) || Number.isNaN(Date.parse(`${row.source_date}T00:00:00Z`))) throw new Error(`Invalid source_date on CSV row ${rowNumber}.`);
  return {
    name: row.name.trim(),
    tradeName: row.trade_name.trim() || null,
    aliases: row.aliases.split("|").map((alias) => alias.trim()).filter(Boolean),
    category: row.category.trim(),
    condition: row.condition.trim(),
    unit: row.unit.trim(),
    minPrice,
    maxPrice,
    currency: row.currency.trim(),
    sourceUrl: row.source_url.trim(),
    sourceDate: row.source_date.trim(),
    pricingStatus: row.pricing_status.trim(),
    pricingNotes: row.pricing_notes.trim(),
  };
});

if (process.argv.includes("--check")) {
  console.log(`Validated ${prepared.length} material rows; no database changes were made.`);
  process.exit(0);
}

const configuredUrl = process.env.DATABASE_URL?.trim();
const wrappedPsqlUrl = configuredUrl?.match(/^psql\s+(['"])(postgres(?:ql)?:\/\/[\s\S]*)\1$/)?.[2];
const databaseUrl = wrappedPsqlUrl ?? configuredUrl;
if (!databaseUrl) throw new Error("DATABASE_URL is required. Set it in .env or your environment.");
const sql = neon(databaseUrl);

for (const row of prepared) {

  await sql`
    INSERT INTO materials (
      name, trade_name, aliases, category, condition, unit,
      min_price, max_price, currency, source_url, source_date,
      pricing_status, pricing_notes
    ) VALUES (
      ${row.name}, ${row.tradeName}, ${row.aliases},
      ${row.category}, ${row.condition}, ${row.unit},
      ${row.minPrice}, ${row.maxPrice}, ${row.currency}, ${row.sourceUrl}, ${row.sourceDate}::date,
      ${row.pricingStatus}, ${row.pricingNotes}
    )
    ON CONFLICT (name, trade_name) DO UPDATE SET
      aliases = EXCLUDED.aliases,
      category = EXCLUDED.category,
      condition = EXCLUDED.condition,
      unit = EXCLUDED.unit,
      min_price = EXCLUDED.min_price,
      max_price = EXCLUDED.max_price,
      currency = EXCLUDED.currency,
      source_url = EXCLUDED.source_url,
      source_date = EXCLUDED.source_date,
      pricing_status = EXCLUDED.pricing_status,
      pricing_notes = EXCLUDED.pricing_notes
  `;
}

console.log(`Imported ${prepared.length} material rows into Neon.`);
