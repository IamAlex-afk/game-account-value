# Contributing to GameAccountValue

Thank you for helping. This repository is the **public website** of GameAccountValue (GAV): plain HTML, CSS and JavaScript, 24 languages, no build step. The Telegram bot is a separate, closed-source service.

By taking part you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## What we welcome

- **Translations and localisation** — more natural wording, official in-game terms, local number formats in any of the 24 languages.
- **Price corrections** — always with a **public source link** and the **date you checked it**. Asking prices only; say which marketplace and region.
- **Typos, broken links, layout bugs** — especially on small screens and in right-to-left Arabic.
- **Accessibility** — contrast, keyboard navigation, screen-reader labels.
- **Documentation and tests** — clearer explanations, more checks in `.github/`.
- **Research ideas** — computer vision for games, better ways to describe price uncertainty. Open an issue first.

## What we don't accept

- Content that facilitates buying, selling or transferring accounts: promotional listings, affiliate or referral links, trading advice. Non-promotional marketplace links are accepted only as evidence for price research.
- Ways to bypass game rules, publisher terms or anti-cheat systems.
- Personal data of anyone, including screenshots that show usernames, IDs, emails or payment details.
- Machine-translated text pasted without review.
- Prices without a source and a check date, or numbers copied from other value calculators.

## Before you open an issue

- Use the issue templates: **bug**, **translation**, **price correction**, **feature or research proposal**.
- Never post payment details, Telegram IDs, game logins or unredacted screenshots in a public issue.
- Security problems: follow [SECURITY.md](SECURITY.md), not a public issue.
- Questions about a paid report: see [SUPPORT.md](SUPPORT.md).

## Making a change

1. Fork the repository and create a branch from `main`.
2. Keep each pull request to one topic. If you change text in one language, say whether the other 23 need the same change.
3. Run the site and the checks locally. Start the local server in one terminal:

   ```bash
   python -m http.server 8000 --bind 127.0.0.1   # open http://127.0.0.1:8000
   ```

   Run the Node.js checks in another:

   ```bash
   node --check assets/calculators.js
   node .github/calculator-audit.cjs
   node .github/trust-render.cjs --check
   ```

4. Check the page at 390 px and 1280 px width.
5. Open a pull request and fill in the template. CI runs the source, calculator, privacy and secret checks.

## Price data rules

- A range is an **asking-price** range from dated public listings — not completed sales.
- Every price anchor in `assets/calculators.js` has a source comment; keep it that way.
- If you update `data/game-account-prices.csv`, update the `checked` date and the sources in the same row.

## License

By submitting a contribution you confirm that you have the right to submit it, and you agree to license code contributions under **GPL-3.0** ([LICENSE](LICENSE)) and dataset contributions under **CC BY 4.0**. Do not submit third-party material without permission.
