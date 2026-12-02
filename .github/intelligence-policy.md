# GAV Intelligence — read-only pilot

Scope: one official Minecraft RSS feed. Read its robots.txt first, stop on denial or unexpected response, use a bounded HTTPS request, reject redirects, DTDs and non-allowlisted article URLs. No article-body collection or reproduction. Only titles (up to 160 characters), source URLs, original publication timestamps and title-based relevance signals are printed as untrusted JSON metadata in Actions logs. No API keys, model calls, personal data, publication or write permission.

A recent candidate is not necessarily a new event, an original GAV article or evidence of price movement. The pilot compares exact source URLs with tracked HTML but does not persist a cross-run seen list. Repeated candidates are expected. Verify the source article and actual event date manually; separate publisher announcements from hypotheses and observed market data. Do not infer price changes from a title. No automatic sitemap, dateModified, lastmod, model or HTML updates.

Sources reviewed 2026-12-02:
- https://www.minecraft.net/en-us/feeds/community-content/rss
- https://www.minecraft.net/robots.txt
- https://www.minecraft.net/en-us/usage-guidelines
- https://developers.google.com/search/docs/appearance/publication-dates
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
- https://developers.google.com/search/docs/essentials/spam-policies
- https://docs.github.com/en/actions/reference/security/secure-use
- https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows

Public-feed availability is not a license to reproduce articles. Do not bypass blocks, terms or rate limits. Additional sources require individual review. Scheduled runs are best-effort and can be delayed or disabled by GitHub after repository inactivity. First acceptance: self-tests pass and a real feed fetch returns valid source metadata. No automatic publication in this phase.

## Active source revision 2026-12-02

Minecraft is disabled at the network allowlist after two robots.txt transport timeouts in the pilot. Do not bypass or retry indefinitely. Its parser remains covered by offline tests. The active source is now the Google Search Central documentation changelog RSS, which Google explicitly invites readers to subscribe to: https://developers.google.com/search/updates/search_docs_updates.rss. Robots reviewed at https://developers.google.com/robots.txt; the exact feed path was not disallowed. Google feed items share monthly anchor URLs, so deduplicate by hash of RSS GUID rather than URL. Output title, source date and link only; do not treat a changelog entry as a confirmed ranking change or apply rules automatically. The new source monitors SEO guidance, not game news. No game sources are enabled until separately reviewed and tested. Relevant official documentation: https://developers.google.com/search/docs/ranking/stay-informed and https://developers.google.com/terms/site-policies.
