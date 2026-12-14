# GameAccountValue — Origin and Technology

**GameAccountValue (GAV)** is an independent AI appraisal service for game accounts. It is **not a marketplace**: GAV does not buy, sell or broker accounts. GAV uses public asking prices to estimate a range for comparable accounts and explains the limits of that estimate.

- Website and free calculator: https://gameaccountvalue.com
- Telegram bot (AI appraisal from screenshots): https://t.me/GameAccountValue_Bot
- Public source of the website: https://github.com/IamAlex-afk/game-account-value (code GPL-3.0, price dataset CC BY 4.0)
- Author: Aleksei Bitkin — ORCID 0009-0002-7986-3812

## 1. Project milestones
Dates refer to commits in the website's public repository or the bot's private repository (UTC+7). They do not establish deployment dates.

| Date | Milestone |
|---|---|
| 2026-08-04 | Initial commits for the website and the Telegram bot backend (private repository) |
| 2026-08-18 | Added a GAV seal and guilloché ornamentation to the existing PDF certificate |
| 2026-09-07 | The homepage expanded from 15 to 24 languages |
| 2026-09-12 | The Market Report became available in all 24 languages |
| 2026-09-13 | Added free browser-based calculators to nine Russian-language game pages, then expanded coverage to English, Indonesian and Portuguese |
| 2026-09-15 | Sequential certificate numbers on PDF reports |
| 2026-09-17 | Set the website's custom domain to gameaccountvalue.com |
| 2026-09-21 | Updated site URLs and fixed asset paths for the new domain |
| 2026-09-29 | Added a reverse side to the certificate, expanded QR verification to show the full card, and introduced a card-flip animation |
| 2026-09-30 | Collectible cards: new numbering from #1, GENESIS edition |
| 2026-10-01 | Privacy policy and terms in all 24 languages |
| 2026-10-14 | Public price dataset (CSV, CC BY 4.0) |

## 2. The idea
Players often want to know what their account is worth. Some marketplaces offer account valuation tools alongside listings. GAV provides estimates independently of any transaction: a neutral range, with sources and limits explained.

## 3. How it works

### IMPLEMENTED
- **10 games:** Roblox, Brawl Stars, Clash of Clans, Clash Royale, Free Fire, Genshin Impact, PUBG Mobile, Mobile Legends, Fortnite, Minecraft.
- **Free website calculator:** runs entirely in the browser; no sign-in, no game password, no screenshots.
- **AI Vision from screenshots (Telegram bot):** the free preview uses one screenshot. For a paid report, users can submit one screenshot at a time, up to a game-specific limit of two, three or five, following a step-by-step guide for each game. A multimodal AI model reads what is visible (progress, rare items, skins, currencies) and returns structured data.
- **Estimate:** the bot uses visible account details and game-specific reference data to estimate an asking-price range. The report may also show a central estimate.
- **Free preliminary estimate** (one per day, one screenshot) and a **paid detailed report** in PDF.
- **QR-linked reports:** each PDF report has a QR code that lets readers compare the displayed details with the bot's stored record.
- **Collectible cards:** numbered series (GENESIS #1–100).
- **24 languages** on the website and in the bot.
- **Payments and privacy:** the bot accepts Telegram Stars. Users can request data deletion with /delete. See the privacy policy for retention details.
- **Duplicate prevention:** the bot code blocks a second audit in the same session if delivery fails after the report is saved. It also ignores repeated payment events when a report already exists for that payment. If delivery fails after saving, the bot attempts to notify the maintainer.

### IN DEVELOPMENT
- Automated redelivery of saved reports.
- Extended per-game screenshot guides and item references.

### RESEARCH AND ROADMAP
- **Video-based valuation** is a research topic. GAV does not currently accept screen recordings for valuation. We plan to explore whether short recordings could improve inventory coverage, starting with PUBG Mobile.
- More games and regions.
- Further updates to the public dataset.

## 4. Earlier work and GAV's approach
On 8 May 2026, PriceMyGame described a Fortnite screenshot-pricing experiment. The authors identified it as research. GAV combines screenshot analysis across multiple games with public asking-price references and QR-linked reports in 24 languages. We make no claim of priority.

## 5. What GAV is not
GAV is an independent valuation service. It does not list accounts for sale, arrange trades or hold funds in escrow. Estimates are indicative and do not guarantee a sale price. Check the relevant publisher's rules on account transfers.

## 6. Collaboration
We welcome contributions to the public website, including localisation, documentation and testing. We also welcome research proposals on computer vision for games. If you find this project interesting, consider giving it a star on GitHub.
