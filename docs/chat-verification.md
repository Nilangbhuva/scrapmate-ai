# Chat and lead checks

## Automated checks

Run `npm test`. These tests run without a live Groq key or Neon connection.

| Area | Checks |
| --- | --- |
| Chat intent | English, Hinglish, and Hindi-script examples/types questions route to general answers; explicit price questions remain price lookups. |
| Sample price display | Range values, single-value index points, and unavailable prices format correctly. |
| Quantity calculation | Kilogram and metric-tonne totals, missing quantity, and unknown units. |
| Lead validation | Valid Indian mobile details, required consent, quantity bounds/precision, and the honeypot field. |

## Live checks

The following scenarios exercise the actual app, Groq, and Neon and require `npm run dev` with a configured `.env` and seeded database:

1. Ask for examples of scrap in English, Hindi, and Hinglish. The assistant should give a concise categorized list without a price lookup.
2. Ask for the price of 100 kg of cardboard. The assistant should ask for grade/condition before estimating.
3. Reply that the cardboard is dry and baled. The assistant should keep the previous material and quantity and calculate from the stored sample range.
4. Ask for an unsupported material such as gold. The assistant should say there is no matching dataset price and not invent one.
5. Ask how to sell scrap. The assistant should give listing guidance and show the buyer follow-up form link.
6. Submit a valid `/sell` request. The UI should confirm it was recorded; the `leads` row should appear in Neon.
7. Try invalid consent, phone, or quantity values. The API should reject them without inserting a lead.

The lead form stores contact details in the demo database after required consent. It does not initiate a real buyer match, contact, or pickup.
