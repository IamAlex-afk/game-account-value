<p align="center">
  <img src="og/default.jpg" alt="GameAccountValue — AI appraisal of game accounts" width="560">
</p>

<h1 align="center">GameAccountValue</h1>

<p align="center"><strong>Independent AI estimate of what a game account is worth — in 24 languages.<br>Not a marketplace: we never buy, sell or broker accounts.</strong></p>

<p align="center">
  <a href="https://gameaccountvalue.com/"><img src="https://img.shields.io/badge/site-gameaccountvalue.com-0E7490" alt="Website"></a>
  <a href="https://t.me/GameAccountValue_Bot"><img src="https://img.shields.io/badge/Telegram-@GameAccountValue__Bot-26A5E4?logo=telegram&logoColor=white" alt="Telegram bot"></a>
  <img src="https://img.shields.io/badge/languages-24-brightgreen" alt="24 languages">
  <img src="https://img.shields.io/badge/Lighthouse%20mobile%20(2026--09--30)-96%20%C2%B7%20100%20%C2%B7%20100%20%C2%B7%20100-success" alt="Lighthouse 96/100/100/100 on 2026-09-30">
  <img src="https://img.shields.io/badge/stack-vanilla%20HTML%2FCSS%2FJS-yellow" alt="No framework">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="GPL-3.0"></a>
</p>

---

> **Short answer:** GameAccountValue estimates what a game account is worth from dated, sourced
> asking-price ranges for 10 games. The website calculator is free and runs in your browser; the
> Telegram bot [@GameAccountValue_Bot](https://t.me/GameAccountValue_Bot) reads 1–5 screenshots with
> AI and returns a price range. It never buys, sells or brokers accounts and never asks for a login.
> Estimates are approximate and not financial advice.

**Our promise, the same on the site and in the bot:**
- ✅ **We only value accounts** — we never buy, sell or broker them.
- 🔒 **All we need are screenshots** — no login, password or sign-up. The website needs nothing at all: the calculator runs in your browser and sends nothing. The bot does not store screenshots.
- 🧹 **We keep the minimum** — the full list is in the [privacy policy](https://gameaccountvalue.com/privacy.html); `/delete` in the bot erases it from our database.

## Public verification

The Trust Center is localized into all 24 website languages. Static HTML pages are rendered from the same verification.json and localized text, with a deterministic consistency check in CI.

**Independent HTTP security-header assessment:** MDN HTTP Observatory A+, 110 points, 12/12 tests passed on 2026-12-02 (scan 138453767). [Recorded result](https://github.com/IamAlex-afk/game-account-value/actions/runs/46801558699) · [External report](https://developer.mozilla.org/en-US/observatory/analyze?host=gameaccountvalue.com). Dated assessment, not a comprehensive security certificate.

[Machine-readable verification evidence](https://gameaccountvalue.com/verification.json) — dated snapshot, exact test revisions, and public GitHub API links for checking current workflow status. [External MDN Observatory scans](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-external-verification.yml) report the external grade, not a security certificate.

[**GAV Trust Center — privacy, source code and valuation evidence**](https://gameaccountvalue.com/trust.html) · [Русский](https://gameaccountvalue.com/ru/trust.html). The public website calculator does not require a game login, screenshots, registration or a payment card. The Telegram service is separate.

[![Source and calculator tests](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-audit.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-audit.yml)
[![Live HTTP and privacy checks](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-live-probe.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-live-probe.yml)

[![Secret scan](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-secrets.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-secrets.yml)
[![CodeQL analysis](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-codeql.yml/badge.svg?branch=main)](https://github.com/IamAlex-afk/game-account-value/actions/workflows/gav-codeql.yml)

Gitleaks checks fetched Git history for potential secrets; no findings are printed to public logs. CodeQL analyzes JavaScript/TypeScript and Python; a successful analysis run means analysis completed, not that no vulnerabilities were found. Review code-scanning alerts separately.

The live workflow checks public HTTP responses, browser network activity and cookies in 26 sampled pages, including all 24 homepage languages, and two PWA/offline scenarios. It runs daily, on pushes to main (with retries while deployed content catches up), and can be triggered manually. See the [test definitions](.github) and each run's dated logs. Passing tests are scoped evidence, not an independent security certification or proof of market-price accuracy. See the [website privacy evidence](https://gameaccountvalue.com/privacy.html#verification).

## In one minute

**The question:** *"How much is my Roblox / Fortnite / Genshin account actually worth?"*
Marketplaces show asking prices, not what accounts sell for, and every seller's listing is optimistic.

**What we do:**
1. **On the site** — a free calculator per game gives a rough range right in the browser. Nothing is typed into a server, nothing is sent anywhere.
2. **In the Telegram bot** — send 1–5 screenshots (depends on the game). AI vision reads the inventory (rare items, skins, levels), compares it with dated market reference points and returns a price range with the rare items it found.
3. **Paid full audit** — adds a verifiable PDF **collector card** with a QR check and a short 3D tilt video. Paid in Telegram Stars; refunds and the EU/EEA/UK withdrawal right are explained in the [terms](https://gameaccountvalue.com/terms.html).

**What we don't do:** trade accounts, ask for logins, store screenshots, or scrape marketplaces.

## The collector card

<p align="center">
  <img src="assets/cards/en/wood.webp" width="200" alt="WOOD tier card">
  <img src="assets/cards/en/gold.webp" width="200" alt="GOLD tier card">
  <img src="assets/cards/en/diamond.webp" width="200" alt="DIAMOND tier card">
  <img src="assets/cards/en/whale.webp" width="200" alt="WHALE tier card">
  <br><em>Sample data. Foil follows the estimated value: WOOD → IRON → BRONZE → SILVER → GOLD → PLATINUM → EMERALD → DIAMOND → WHALE.</em>
</p>

- **Numbered from #1**, one sequence for everyone. Cards **#1–100 are GENESIS**, **#101–1000 FOUNDER**.
- **Tamper-evident:** the number, edition, tier and price are inside the checksummed card data, so an edited PDF no longer matches its QR verification page.
- **Honest by design:** the tier is computed from the estimate — no random drops, no loot boxes. Cards are not transferable and have **no monetary value**; they are not an investment.

## Supported games

Roblox · Brawl Stars · Clash of Clans · Clash Royale · Free Fire · Genshin Impact · PUBG Mobile · Mobile Legends · Fortnite · Minecraft

Each game has its own page: calculator, dated price ranges with sources, what raises or lowers value, scam risks and platform rules.

## Where the prices come from

Every range is an **asking-price** range from live public marketplace listings, checked by hand —
not completed sales and not numbers copied from other value calculators. Each game page shows the
date its data was last checked.

- **Sources:** Eldorado.gg (live listings sorted by price), igitems.com (price-bracket distributions
  with listing counts), MercadoLivre (Brazil cross-check, Free Fire), Tokopedia (Indonesia
  cross-check, Mobile Legends). Minecraft rare usernames: documented community sales.
- **Two-listing rule:** an item is named as a value driver only if it appears in two or more
  independent top-price listings.
- Full method: [methodology.html](https://gameaccountvalue.com/methodology.html).

## Data and how to cite

The price ranges are published as a dataset: [`data/game-account-prices.csv`](data/game-account-prices.csv)
(asking-price ranges for 10 games, with check dates and sources), licensed **CC BY 4.0**.
Citation metadata: [`CITATION.cff`](CITATION.cff) — GitHub shows a "Cite this repository" button.
Human-readable summary: [market-report.html](https://gameaccountvalue.com/market-report.html).

### Using the dataset responsibly

The CSV is a compact historical reference, not a live price feed or a record of completed transactions. It contains one summary row per game, with the observation date (`checked`), listed-price range in USD, a high-end listing reference and the named source marketplaces. Use the dated row rather than the repository's last commit date when describing a price.

For example, the PUBG Mobile row observed on 2026-10-14 records a usual asking-price range of USD 15–300 and a high-end asking-price reference of USD 4,960. The high-end figure is not a verified sale, a guaranteed valuation, or a prediction for a particular inventory. Do not treat the usual range as a statistical confidence interval.

To estimate an individual account without providing credentials, use the [free browser calculator](https://gameaccountvalue.com/pubg-mobile.html) and consult the [research methodology](https://gameaccountvalue.com/methodology.html). To reproduce a published comparison, retain the original observation date, currency and price basis, and cite the specific CSV revision you used.

The [citation metadata](CITATION.cff) supplies the dataset title, author and license (CC BY 4.0). If you redistribute an adapted table, identify your modifications and preserve attribution. Security test results are documented separately in the [Trust Center](https://gameaccountvalue.com/trust.html); they do not validate market prices.

## Languages

English, Русский, Español, Português, Bahasa Indonesia, Türkçe, العربية, Tiếng Việt, हिन्दी, Français, Deutsch, Italiano, 日本語, 한국어, ภาษาไทย, Polski, 中文, Filipino, Kiswahili, Bahasa Melayu, Oʻzbekcha, Қазақша, Türkmençe, Кыргызча.

Every language has the same **30 pages** (home, 10 game reports, market report, most-valuable-accounts comparison, trading safety guide, glossary, methodology, about, privacy policy, terms, plus the news section: an index and 10 game news pages, each official publisher announcement a section of its game's page), written as adapted translations with local number formats — not machine dumps. Language versions are linked with `hreflang` and a visible language switcher; there is no automatic redirect by IP.


## Privacy in plain words

- The site calculator runs **entirely in your browser**.
- The bot processes screenshots **in memory only** and discards them after the analysis.
- **How AI is used:** to produce a valuation, screenshots are sent to **Google's Gemini API** for image analysis at the moment you submit them; no other third party receives them. Google processes them under its own API terms.
- Telegram user IDs are **stored as SHA-256 hashes**, never raw.
- No cookies, no analytics or tracking, no ads, no registration; the `data-event` attributes on CTA buttons are inert markup that no script reads.
- The bot's `/top` leaderboard is opt-in after a paid audit (name on the card or card number only) and removed by `/delete`.
- A paid audit also creates a public telegra.ph page with the card and the name printed on it. Telegraph does not allow pages to be deleted, so `/delete` cannot remove it.

Full text: [privacy.html](https://gameaccountvalue.com/privacy.html) · [terms.html](https://gameaccountvalue.com/terms.html)

## FAQ

### Does GameAccountValue buy or sell accounts?
No. It only estimates value; it never buys, sells, brokers or holds accounts, and is not affiliated with any marketplace or game publisher.

### Do I need to give my login or password?
No. The bot works from 1–5 screenshots of your inventory and never asks for a login or password.

### Is it free?
The website calculators are free. In the bot, the full audit with the PDF collector card is paid in Telegram Stars; see the [terms](https://gameaccountvalue.com/terms.html) for prices, refunds and the withdrawal right.

### How accurate is the estimate?
It is an approximate range, not an appraisal or financial advice: it is based on asking prices (what sellers ask, not what buyers paid) on the check date shown on each page, and marketplace prices move.

### Which games are covered?
Roblox, Brawl Stars, Clash of Clans, Clash Royale, Free Fire, Genshin Impact, PUBG Mobile, Mobile Legends, Fortnite and Minecraft — each with its own page in 24 languages.

## Quality, measured

| Check | Result |
|---|---|
| Lighthouse mobile, live homepage | 2026-09-30: Performance 96 · Accessibility 100 · Best Practices 100 · SEO 100 (to re-measure after the 2026-10 visual update) |
| Site check (maintainer's build tools) | 721 pages, 0 errors (links, JSON-LD, FAQ markup vs visible text, anchors, canonical, hreflang, required blocks) — 2026-10-16 |
| `html-validate` (root pages, `.htmlvalidate.json`) | 0 errors — 2026-10-06 |
| Layout | no horizontal scroll at 360 / 390 / 768 / 1280 px, including right-to-left Arabic |
| Security headers | strict CSP (`script-src 'self'`); HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy via Cloudflare; [SECURITY.md](SECURITY.md) |

## Tech

Plain HTML, CSS and JavaScript — no framework, no bundler, no build step. Deployed as static files to GitHub Pages on the custom domain.
Installable PWA with a service worker (shell precache, network-first for CSS/JS so updates arrive immediately).

```
index.html, {game}.html          English homepage + 10 game reports
market-report.html, methodology.html, glossary.html,
account-trading-safety.html, which-game-accounts-are-most-valuable.html
news.html, {game}-news.html      news index + per-game news; old news-{game}-{yyyy-mm}-{slug}.html redirect to their section of {game}-news.html
{lang}/                          the same 30 pages in each of the 23 other languages
assets/glass.css                 design system
assets/calculators.js            per-game calculators; every price anchor is sourced in a comment
assets/space-background.js       decorative deep-space scene (per-game view and loot set), starts after load
assets/space/                    scene images (sky, planets, objects, game items, phones; no logos)
assets/cards/{lang}/             collector card samples rendered by the bot's own card drawer
data/game-account-prices.csv     the price dataset (CC BY 4.0), cited by CITATION.cff
sitemap.xml, robots.txt          SEO; sitemaps/sitemap-{lang}.xml per-language copies for Search Console
llms.txt, ai.txt                 plain-text summary for AI assistants
```

## Run locally

```bash
python -m http.server 8080
# open http://localhost:8080
```

## Publishing a new page

The pages are generated and checked with the maintainer's build tools, which are not part of this repository. Before a page
goes live: it is added to `sitemap.xml` (lastmod from git history), the site check must report **0 errors**, and after the
GitHub Pages run it is submitted via IndexNow and URL Inspection in Google Search Console.

## Working standard

Every change follows the project's site standard: full translation in all 24 languages, primary sources only, screenshots at 390/1280 px, push → successful Pages run → live check, Lighthouse mobile ≥ 90.

## Author and license

Made by **Aleksei Bitkin** ([ORCID 0009-0002-7986-3812](https://orcid.org/0009-0002-7986-3812)). Code under **GPL-3.0** — see [LICENSE](LICENSE); the price dataset under **CC BY 4.0** (see [CITATION.cff](CITATION.cff)). © 2026.
A Russian patent application (No. 2025111730) was filed in relation to the technology developed for GameAccountValue.

Game names and trademarks belong to their owners; GameAccountValue is not affiliated with any game publisher or marketplace.
