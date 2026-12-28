# ScrapMate AI — Assignment 4

**Live demo:** [https://scrapmate-ai.vercel.app](https://scrapmate-ai.vercel.app). The seller experience opens without sign-in; only `/admin` is protected.

ScrapMate helps first-time sellers identify scrap, understand an indicative sample value, and prepare a listing. It includes mobile chat, a searchable 28-row dataset, photo-based suggestions, Hindi and Hinglish replies, and a consent-based seller form with a protected admin inbox. A request does not confirm a buyer or pickup.

Built with **Next.js, React, TypeScript, Prisma, and Neon Postgres**. **Groq-hosted Qwen** handles intent and language; no no-code builder was used. It never supplies numeric prices: estimates come from the dataset. The sheet has 15 sourced ranges and 13 monthly plastic index points. Sources: [Shree Hanuman Mart](https://www.shreehanumanmart.com/scrap-rates) (20 Dec 2026), [Kabadi24](https://kabadi24.com/scrap-rates.html) (21 Oct 2026), and [Scrapo India](https://scrapo.com/in/plastic-scrap-rate) (Dec 2026). These snapshots are sample data, not live offers or a national benchmark. The [CSV](../data/scrap_materials.csv) and [methodology](data-methodology.md) are included.

**Choices and trade-offs:** It asks for condition when needed, labels range versus index, and declines to price unlisted materials. Photo identification cannot verify grade or composition. Lead capture is a demo inbox, not buyer matching.

**With one more week:** Test more real seller conversations, improve grade-specific follow-up and source freshness checks, then validate buyer matching and pickup status with actual marketplace partners.

## Ten sample seller questions and answers

1. **“What do I call old corrugated cartons?”** — **Cardboard**, trade name **OCC**.
2. **“I have cardboard. What is it worth?”** — “What is its grade or condition? Is it clean and sorted, or mixed/contaminated?”
3. **“It is 100 kg, dry and baled. What is the sample value?”** — **₹10–₹13/kg**, about **₹1,000–₹1,300** total; Mumbai sample range, not an offer.
4. **“500 kg clean bare-bright copper wire?”** — **₹620–₹660/kg**, about **₹3,10,000–₹3,30,000** total for a clean industrial lot in UP/NCR.
5. **“500 kg clean 6063 aluminium extrusion?”** — **₹175–₹190/kg**, about **₹87,500–₹95,000** total, for the same industrial-lot context.
6. **“What does the sheet show for sorted PET bottles?”** — **₹45.27/kg** as a December 2026 index point, not a grade-specific band or offer.
7. **“Is glass in the price sheet?”** — No matching glass entry; ScrapMate won’t provide a dataset price.
8. **“Scrap ke common types kya hote hain?”** — Common types: paper/cardboard, plastic, metals, e-waste, aur glass; jaise cartons, PET bottles, copper wire, aur old computers.
9. **“How do I list scrap on a B2B marketplace?”** — Identify grade, take clear photos, state weight and condition, add pickup location, and agree pickup with the buyer.
10. **“Does a request guarantee a buyer or pickup?”** — No. It records a demo request only; no buyer, price, or pickup is confirmed.

*Indicative assignment samples only; actual offers vary by grade, condition, quantity, location, buyer, and pickup. General answers can vary; numeric examples are grounded in the CSV snapshot.*
