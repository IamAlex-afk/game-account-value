# Game account prices — open data (GameAccountValue)

`game-account-prices.csv` — asking-price ranges for game accounts in 10 games, as published on
[gameaccountvalue.com](https://gameaccountvalue.com/market-report.html). One row per game.

| Column | Meaning |
|---|---|
| `usual_low_usd`, `usual_high_usd` | the range most listings ask, in US dollars |
| `top_listing_usd`, `top_listing_note` | the highest listing seen and what it was |
| `price_basis` | always **asking prices in public listings, not completed sales** |
| `checked` | the date the listings were viewed (ISO 8601) |
| `marketplaces` | where the listings were seen |
| `page` | the full breakdown with every source link |

**How the data was collected.** Public listings were viewed by hand on the dates given — no scraping,
no automated collection. Other currencies were converted at the rate of that day. Every figure links to
its sources on the game's page. Nothing here is a price guarantee or an offer: trading accounts breaks
most games' terms of service, and the site does not recommend it.

**Updates.** This file is a historical summary; its per-row dates identify the reported observations. It is not a live feed, and later changes on the game pages are not automatically reflected in it. Earlier versions stay in Git history.

**License.** The data in this folder is released under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): use it freely, credit
"GameAccountValue (gameaccountvalue.com)". The site's code is under the repository's GPL-3.0 license.

**Cite.** See [`CITATION.cff`](../CITATION.cff).

## Historical grouped price counts

`price-brackets-historical.csv` transcribes 21 grouped counts from five game reports at commit `9104d545772d97d0266f378d21b069abcdbd437e`. These counts were attributed by the reports to igitems.com. The underlying individual listings and original dated marketplace exports are not available here; the figures are not independently revalidated and must not be labeled as a fresh market sample.

Each row preserves the original price label, count, reported total, source URL, exact repository snapshot, and observation period. A blank upper bound indicates an open-ended bin. All five groups sum to their reported totals. Mobile Legends is intentionally excluded: 475 + 232 + 451 + 325 = 1,483, not the reported 1,147. No missing prices or sample dates were imputed.

To reproduce the percentile bands: sort bins by lower bound, confirm their counts sum to N, and accumulate counts until the first bin reaches ceil(N × p), for p = 0.25, 0.50 or 0.75. Report the entire bin, never its midpoint as an exact percentile. These are historical descriptive statistics for reported asking-price counts, not sales or a representative sample of all markets. To create a new release, preserve the collection date, currency, selection rule, deduplicated listing identifiers, original price and source evidence before computing exact statistics. Never mix historical report counts and newly collected listing rows as if they were a single sample.

## Reproducible percentile bounds

`historical-percentile-bounds.json` is a derived, machine-readable version of the historical grouped counts, not an additional market sample. It preserves the source period, original report revision, reported count, nearest-rank positions and lower/upper bounds (null means open-ended). The original listing-level evidence is unavailable. The same figures are checked against the visible English Market Report by `python3 .github/market-data-audit.py` on every main-branch update. It validates internal consistency, not market representativeness or forecast accuracy.

## Publisher event evidence

`market-events.json` records manually checked publisher announcements, their announcement and scheduled event dates, original source URLs, original GAV hypotheses, and measurement status. Null price effect and zero matched observations mean **not measured**, not zero market impact. Publisher announcements are not price samples or proof of realized outcomes. No publisher article text or assets are redistributed. The CC BY 4.0 license applies only to GAV's own authored data and analysis, not third-party source content or trademarks. The source audit checks event chronology, required fields, source allowlist, unique IDs, measurement status and links in the visible analysis. Actual outcomes require another editorial check after the event; no automatic formula updates.
