# ScrapMate sample pricing data

This dataset is for an assignment demonstration. It is not a live quote service and no figure is guaranteed. The app should label all displayed figures **Indicative sample prices for this assignment**.

## Sources and scope

- [Shree Hanuman Mart rate page](https://www.shreehanumanmart.com/) — Mumbai buyer ranges, shown as updated 22 December 2026. The page says final prices depend on grade, quantity, and pickup location.
- [Kabadi24 indicative industrial scrap rates](https://kabadi24.com/scrap-rates.html) — published 21 October 2026 for clean, segregated business lots of about 500 kg or more in Uttar Pradesh/NCR. These entries must not be presented as household rates.
- [Scrapo India plastic scrap index](https://scrapo.com/in/plastic-scrap-rate) — monthly December 2026 median asking-price index. The index values are stored as equal minimum/maximum values because the source reports a point median, not a sourced range. They are not grade-specific quotes.

## Data rules

- Each distinct material type has its own row. Grade-specific records such as SS 304 and SS 316 remain separate because the source quotes them separately; they are not additional proof of broad material coverage by themselves.
- `sourced_range` means the source publishes a low/high range for that category and context.
- `sourced_index` means the source publishes a single index value; the equal min/max representation must be described as an index point, not as a range of likely offers.
- If a requested grade or condition is not represented by the row, ask a follow-up before calculating. For broad material rows, use the source's stated conditions and explain their location/lot-size limits.
- If no matching priced row exists, say that the dataset does not contain a price. Never fill gaps with a model-generated value.
- `source_date` stores the publication/update date when shown. For Scrapo's monthly index it is normalized to the first day of the stated month; the UI should display that as “Dec 2026 index,” not claim a daily update.

## Loading Neon

Run `db/migrations/001_create_materials.sql` once, then run `db/seed/001_materials.sql`. The seed is repeatable and updates existing rows with the same `(name, trade_name)` key. `data/scrap_materials.csv` is the submission/export copy of the same 28 rows.
