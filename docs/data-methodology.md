# ScrapMate sample price data

ScrapMate uses a structured assignment dataset. These figures are indicative examples, not live quotes, guaranteed offers, or a promise of buyer availability. Real offers depend on material grade, condition, quantity, location, buyer, and pickup.

## Canonical snapshot

`data/scrap_materials.csv` is the editable snapshot used to seed the Neon `materials` table. Each row contains the material name, trade name, aliases, category, condition, unit, price bounds, currency, source URL, source date, pricing status, and notes.

The homepage's featured cards, the material catalogue, and chat price estimates read from the same Neon records. The homepage selects four records by exact dataset name: Cardboard, PET bottles, Copper scrap, and Aluminium scrap. It does not maintain a second hardcoded price list.

## Price status and display

- `sourced_range` means the referenced source provides a low and high value for the listed material and context. The UI displays both values as an indicative sample range.
- `sourced_index` means the referenced source provides a single index value. The UI displays one value and labels it an indicative index, not a range of likely offers.
- `review_required` and rows without both price bounds must not be used to produce a numeric estimate.
- Chat estimate totals use the matched database row and the user's stated quantity. The language model does not generate the numeric price.
- `source_date` is the publication or update date recorded in the snapshot. For monthly indices, it represents the month of the index, not a daily market update.

## Sources represented in the snapshot

- [Shree Hanuman Mart's Mumbai scrap rates](https://www.shreehanumanmart.com/scrap-rates) — buyer ranges dated 20 December 2026. The CSV links to this specific rates page and records the source's grade, condition, lot-weight, and pickup caveats. The source homepage showed a later 22 December update, but the detailed rates page supporting these exact entries is dated 20 December; the snapshot now uses the detailed page date.
- [Kabadi24 indicative industrial scrap rates](https://kabadi24.com/scrap-rates.html) — selected Uttar Pradesh/NCR industrial material ranges for clean, segregated lots of about 500 kg or more. These rows must retain that context and must not be presented as household rates.
- [Scrapo India plastic scrap index](https://scrapo.com/in/plastic-scrap-rate) — monthly median asking-price index values. These point values are not grade-specific seller quotes.

The application does not refresh these sources automatically. Review the source pages, update the CSV with the new source date and notes, then reseed the database when the assignment snapshot is intentionally updated.

## Seed or refresh Neon

From the project root, configure `DATABASE_URL` in `.env`, then run:

```sh
npm run db:generate
npx prisma db push
npm run db:seed
```

`db:seed` reads `data/scrap_materials.csv` and upserts records using `(name, trade_name)`. Re-running it updates existing dataset rows rather than adding duplicates. It requires the Prisma schema to have already created the `materials` table.

Run `npm run db:seed:check` to parse and validate the full CSV without connecting to Neon or changing the database.

## Matching rules

- Material records include explicit aliases for common names and trade names.
- Grade-specific records remain separate where their source entries are separate.
- A broad word such as “scrap” is not a specific material and is never enough to select a price row.
- Ask for grade or condition when the matched record requires it. If there is no usable matching price, say so; do not fill the gap with a model-generated estimate.
