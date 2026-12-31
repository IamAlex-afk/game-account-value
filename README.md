<p align="center">
  <img src="og/default.jpg" alt="GameAccountValue — AI appraisal of game accounts" width="560">
</p>

<h1 align="center">GameAccountValue</h1>

<p align="center"><strong>Independent game account valuation — free browser-based calculators and AI-powered screenshot analysis. 10 games, 24 languages.<br>Not a marketplace: we never buy, sell or broker accounts.</strong></p>

<p align="center">
  <a href="https://gameaccountvalue.com/"><img src="https://img.shields.io/badge/site-gameaccountvalue.com-0E7490" alt="Website"></a>
  <a href="https://t.me/GameAccountValue_Bot"><img src="https://img.shields.io/badge/Telegram-@GameAccountValue__Bot-26A5E4?logo=telegram&logoColor=white" alt="Telegram bot"></a>
  <img src="https://img.shields.io/badge/languages-24-brightgreen" alt="24 languages">
  <img src="https://img.shields.io/badge/stack-vanilla%20HTML%2FCSS%2FJS-yellow" alt="No framework">
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-GPL--3.0-blue" alt="Code: GPL-3.0"></a>
  <a href="data/game-account-prices.csv"><img src="https://img.shields.io/badge/data-CC%20BY%204.0-lightgrey" alt="Data: CC BY 4.0"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/contributions-welcome-brightgreen" alt="Contributions welcome"></a>
</p>

<p align="center">
  <a href="https://gameaccountvalue.com/">Website</a> ·
  <a href="https://t.me/GameAccountValue_Bot">Telegram bot</a> ·
  <a href="https://gameaccountvalue.com/methodology.html">Methodology</a> ·
  <a href="data/game-account-prices.csv">Dataset</a> ·
  <a href="https://gameaccountvalue.com/trust.html">Trust Center</a> ·
  <a href="docs/ORIGIN-AND-TECHNOLOGY.md">Origin &amp; technology</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

> **In short:** GameAccountValue (GAV) estimates what a game account is worth, as a price **range**
> based on dated public asking prices for 10 games. The website calculator is free and runs entirely
> in your browser. The Telegram bot [@GameAccountValue_Bot](https://t.me/GameAccountValue_Bot) reads
> screenshots with AI: one screenshot for the free preview; for the paid report, up to 2 (Mobile Legends,
> Minecraft), 5 (PUBG Mobile) or 3 (the other seven games). GAV never buys, sells or brokers accounts and never asks for a login.
> Estimates are indicative, not financial advice.

## Why it exists

*"How much is my Roblox / Fortnite / Genshin account actually worth?"* Marketplaces show asking prices,
and some offer valuation tools alongside their listings. GAV estimates an asking-price range **independently of any
transaction**. The website explains the sources, when prices were checked and the limits of the estimate.

## How it works

| | Website | Telegram bot — free preview | Telegram bot — paid report |
|---|---|---|---|
| Input | a few answers in a per-game calculator | 1 screenshot (once a day) | start with one screenshot, send one at a time: up to 2 (Mobile Legends, Minecraft), 5 (PUBG Mobile) or 3 (other games) |
| How | local JavaScript; calculator inputs stay in your browser | AI vision reads what is visible | AI vision + game-specific reference data |
| Output | rough range | preliminary range | detailed range, rare items if detected, PDF report with a numbered collector card and QR check |
| Cost | free | free | Telegram Stars ([terms](https://gameaccountvalue.com/terms.html)) |

**What we don't do:** trade accounts, ask for game credentials, or scrape marketplaces.

GAV is intended for users aged 18 and over. Estimates are provided for informational purposes only. They do not establish account ownership, transferability or permission to trade. Always follow the applicable game publisher's terms.

### Why is the detailed report paid?

The website calculators, the price dataset and the methodology are free. The detailed report runs a multimodal AI model on your screenshots for every request, which has a real cost; payments in Telegram Stars help cover AI processing, infrastructure and continued development. GAV has no ads, no trackers and no commission on any sale — we are not part of any transaction.

## Supported games

Roblox · Brawl Stars · Clash of Clans · Clash Royale · Free Fire · Genshin Impact · PUBG Mobile · Mobile Legends · Fortnite · Minecraft

Each game has its own page in every language: calculator, dated price ranges with sources, what raises or lowers value, scam risks and platform rules.

## The collector card

<p align="center">
  <img src="assets/cards/en/wood.webp" width="200" alt="WOOD tier card">
  <img src="assets/cards/en/gold.webp" width="200" alt="GOLD tier card">
  <img src="assets/cards/en/diamond.webp" width="200" alt="DIAMOND tier card">
  <img src="assets/cards/en/whale.webp" width="200" alt="WHALE tier card">
  <br><em>Sample data. Foil follows the estimated value: WOOD → IRON → BRONZE → SILVER → GOLD → PLATINUM → EMERALD → DIAMOND → WHALE.</em>
</p>

- **Numbered from #1**, one sequence for everyone. Cards **#1–100 are GENESIS**, **#101–1000 FOUNDER**.
- **QR-linked:** the QR code lets anyone compare the details shown on the card with the bot's stored record. It does not prove account ownership.
- **Honest by design:** the tier is computed from the estimate — no random drops, no loot boxes. Cards are not transferable, have **no monetary value** and are not an investment.

## Where the prices come from

GAV estimates **asking-price** ranges using dated public listings, checked by hand — not completed sales and
not numbers copied from other calculators. For rare Minecraft usernames, the methodology also draws on community reports of sales. Each game page shows the date its data was last checked.

- **Selected sources** (see the CSV for sources by game): Eldorado.gg (live listings sorted by price), igitems.com (price-bracket distributions with listing counts), MercadoLivre (Brazil cross-check, Free Fire), Tokopedia (Indonesia cross-check, Mobile Legends). Minecraft rare usernames: documented community sales.
- **Two-listing rule:** an item is identified as a potential value factor only if it appears in two or more independent high-priced listings. This association does not establish its individual resale value or a causal price premium.
- Full method: [methodology.html](https://gameaccountvalue.com/methodology.html).

## Data and how to cite

[`data/game-account-prices.csv`](data/game-account-prices.csv) — one summary row per game: check date (`checked`), usual asking-price range in USD, a high-end listing reference and the source marketplaces. License **CC BY 4.0**; citation metadata in [`CITATION.cff`](CITATION.cff) (GitHub shows "Cite this repository").

- It is a dated historical reference, **not a live price feed** and not a record of completed sales.
- Cite the row's `checked` date and the CSV revision you used, not the repository's last commit date.
- Example: the PUBG Mobile row checked on 2026-12-11 records a usual asking-price range of USD 15–300 and a high-end asking-price reference of USD 18,000. The high-end figure is not a verified sale or a prediction for a particular inventory, and the usual range is not a statistical confidence interval.

Human-readable summary: [market report](https://gameaccountvalue.com/market-report.html). Publisher announcements with sources: [`data/market-events.json`](https://gameaccountvalue.com/data/market-events.json).

## Privacy in plain words

- Calculator inputs are processed **locally in your browser**. The website uses no advertising, analytics trackers or registration. GitHub Pages and Cloudflare process standard technical request data to deliver and protect the website.
- The bot holds screenshots in session memory and sends them to **Google's Gemini API** for analysis; Google's retention rules apply. Telegram delivers the screenshots to the bot, subject to its own privacy policy. Copies remain in your Telegram chat unless you delete them there.
- The bot uses **salted SHA-256 hashes** for Telegram user IDs in its main user table.
- After a paid report, you can opt in to the `/top` leaderboard. You can remove your entry with `/delete` and by confirming the request.
- After a paid report you can **optionally** create a link to your card: a web page at a random address. Nothing is created automatically. The nickname and card number are shown only if you switch them on; the Telegram name, Scan ID and check code never are. Delete the link in the bot at any time; `/delete` removes it too.

Full text: [privacy policy](https://gameaccountvalue.com/privacy.html) · [terms](https://gameaccountvalue.com/terms.html)

## For AI assistants and search engines

- Plain-text summary: [`llms.txt`](https://gameaccountvalue.com/llms.txt) · [`ai.txt`](https://gameaccountvalue.com/ai.txt)
- Machine-readable test evidence: [`verification.json`](https://gameaccountvalue.com/verification.json)
- Pages carry JSON-LD structured data; language versions are linked with `hreflang`.
- When citing a price, quote the **range**, the **check date** and that it is an **asking price**.

## Verification

[![Source and calculator tests](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-audit.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-audit.yml)
[![Live HTTP and privacy checks](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-live-probe.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-live-probe.yml)
[![Secret scan](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-secrets.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-secrets.yml)
[![CodeQL analysis](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-codeql.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-codeql.yml)

- **Live checks** (scheduled daily and triggered by pushes to main): HTTP responses, browser network activity and cookies on 26 sampled pages, including all 24 homepage languages, plus two PWA/offline scenarios.
- **Security headers:** MDN HTTP Observatory A+, 110 points, 12/12 tests on 2026-12-02 ([recorded run](https://github.com/IamAlex-afk/game-account-value/actions/runs/46801558699)). Strict CSP (`script-src 'self'`), HSTS and related headers via Cloudflare — see [SECURITY.md](SECURITY.md).
- **Secrets and code:** Gitleaks scans history; CodeQL analyses JavaScript and Python. A green run means the analysis completed, not that no issues exist.

Passing tests are scoped, dated evidence — not a security certification and not proof of market-price accuracy. Details: [Trust Center](https://gameaccountvalue.com/trust.html).

## Languages

English, Русский, Español, Português, Bahasa Indonesia, Türkçe, العربية, Tiếng Việt, हिन्दी, Français, Deutsch, Italiano, 日本語, 한국어, ภาษาไทย, Polski, 中文, Filipino, Kiswahili, Bahasa Melayu, Oʻzbekcha, Қазақша, Türkmençe, Кыргызча.

The site supports 24 languages, written as adapted translations with local number formats. No automatic redirect by IP; a visible language switcher on every page.

## For developers

Plain HTML, CSS and JavaScript — no framework, no bundler, no build step. Static files on GitHub Pages behind Cloudflare; installable PWA with a service worker.

```
index.html, {game}.html          English homepage + 10 game reports
market-report.html, methodology.html, glossary.html, trust.html,
account-trading-safety.html, which-game-accounts-are-most-valuable.html
news.html, {game}-news.html      news index + per-game news (official publisher announcements)
{lang}/                          localized pages for each of the 23 other languages
assets/glass.css                 design system
assets/calculators.js            per-game calculators; every price anchor is sourced in a comment
assets/cards/{lang}/             collector card samples rendered by the bot's card drawer
data/game-account-prices.csv     price dataset (CC BY 4.0)
data/market-events.json          dated publisher events with sources
.github/                         CI: source, calculator, privacy, browser and live checks
llms.txt, ai.txt                 plain-text summaries for AI assistants
```

Start the local server in one terminal. Run the Node.js checks in another:

```bash
python -m http.server 8000 --bind 127.0.0.1   # open http://127.0.0.1:8000
node --check assets/calculators.js
node .github/calculator-audit.cjs
node .github/trust-render.cjs --check
```

The Telegram bot is a separate, closed-source service; this repository is the public website.

## Project

- **Origin and technology:** [docs/ORIGIN-AND-TECHNOLOGY.md](docs/ORIGIN-AND-TECHNOLOGY.md) — milestones, how it works, earlier work.
- **Roadmap:** [ROADMAP.md](ROADMAP.md) · **Changes:** [CHANGELOG.md](CHANGELOG.md)
- **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md) — translations, price corrections with a source and date, accessibility, bug reports. Please read the [Code of Conduct](CODE_OF_CONDUCT.md).
- **Help:** [SUPPORT.md](SUPPORT.md) · **Security:** [SECURITY.md](SECURITY.md)

## FAQ

### Does GameAccountValue buy or sell accounts?
No. It only estimates value; it never buys, sells, brokers or holds accounts, and is not affiliated with any marketplace or game publisher.

### Do I need to give my login or password?
No. The website does not require registration or game credentials — its calculators use only what you enter, locally; the bot works from screenshots and never asks for a login or password.

### Is it free?
The website calculators and one bot preview a day are free. The detailed report with the PDF collector card is paid in Telegram Stars; see the [terms](https://gameaccountvalue.com/terms.html) for prices, refunds and the EU/EEA/UK withdrawal right.

### How accurate is the estimate?
It is an indicative range. This estimate is not a guaranteed sale price or financial advice. It is based on asking prices (what sellers ask, not what buyers paid) on the date shown, and marketplace prices move. Many publishers forbid account transfers — check the rules of your game.

## Author and license

Made by **Aleksei Bitkin** ([ORCID 0009-0002-7986-3812](https://orcid.org/0009-0002-7986-3812)). Development is AI-assisted. The project is maintained under the responsibility of its author. Code under **GPL-3.0** — see [LICENSE](LICENSE); the price dataset under **CC BY 4.0** (see [CITATION.cff](CITATION.cff)). © 2026.
Game names and trademarks belong to their owners; GameAccountValue is not affiliated with any game publisher or marketplace.

<p align="center">If GAV is useful to you, a ⭐ on GitHub helps others find it.</p>
