# Chat verification

Manual checks against the local `/api/chat` route on 22 December 2026. These exercise the live Groq extraction and Neon-backed material lookup; they are not automated regression tests.

| Scenario | Observed result |
| --- | --- |
| Ask for value of 100 kg cardboard, then reply “Dry and baled” to the condition question | Matched Cardboard / OCC and returned ₹10–13/kg, total ₹1,000–1,300. The second turn kept the earlier material and quantity. |
| Ask how to list scrap on a B2B marketplace | Returned selling guidance with listing details; no price estimate. |
| Ask for gold scrap value | Reported that gold was not found in the sample dataset; no price was invented. |
| Ask for PET bottle sample price | Asked for grade or condition before calculating. |
| Ask for an estimate for 2 tonnes of clean iron scrap | Returned ₹18–25/kg and total ₹36,000–50,000. Fixed a response-copy issue so the quantity now says “2 tonnes.” |

These checks confirm the exercised flows only. They do not establish quote accuracy or cover every wording, language, material, and provider failure case.
