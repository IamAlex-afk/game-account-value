# Game source policy — technical release pilot

Reviewed 2026-12-02. Approved pilot source: documented GitHub REST endpoint for Mojang/bedrock-samples public releases. Microsoft Learn identifies this official Mojang repository. Only release ID, tag, public release URL, publication timestamp and prerelease flag are retained in logs. Do not download samples, assets, release bodies or author data; do not execute any source content. Two scheduled reads per day, no credentials, no arbitrary URL, no redirect, bounded response and timeout. Stop on rate limit or other API failure. No HTML publication, price or date changes. Sample releases are not proof of a game update going live, an item returning, scarcity or market movement.

Source review:
- https://learn.microsoft.com/en-us/minecraft/creator/documents/moreinfosources
- https://github.com/Mojang/bedrock-samples/releases
- https://docs.github.com/en/rest/releases/releases
- https://docs.github.com/en/site-policy/github-terms/github-terms-of-service
- https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies
- https://docs.github.com/en/actions/reference/security/secure-use
- https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- https://developers.google.com/search/docs/essentials/spam-policies

Excluded sources: Minecraft website RSS timed out on robots.txt twice; no bypass. Roblox DevForum category RSS disallowed in robots.txt and Roblox terms restrict automated harvesting (https://devforum.roblox.com/robots.txt and https://en.help.roblox.com/hc/en-us/articles/115004647846-Roblox-Terms-of-Use). Third-party Supercell RSS generator explicitly warns of possible terms violations (https://github.com/skrwo/supercell-inbox-rss); do not use. Additional sources require individual approval. Repeated recent metadata across runs is expected; no persistent deduplication or automatic publication.
