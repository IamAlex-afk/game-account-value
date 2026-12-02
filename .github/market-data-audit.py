"""Validate historical GAV market data and reproduce its published percentile bounds.
No network, third-party packages or inferred listing prices.
Run from repository root: python3 .github/market-data-audit.py
"""
import csv
import json
import re
from collections import defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

def require(condition, message):
    if not condition:
        raise ValueError(message)

def read_csv(path):
    with Path(path).open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))

def calculate(rows):
    groups = defaultdict(list)
    for row in rows:
        groups[row['game']].append(row)
    games = []
    for game, group in groups.items():
        group.sort(key=lambda r: int(r['lower_usd']))
        n = sum(int(r['listing_count']) for r in group)
        require(n > 0, game + ': no counts')
        for field in ('report_period', 'source_url', 'repository_snapshot', 'reported_total', 'verification_status', 'price_basis'):
            require(len({r[field] for r in group}) == 1, game + ': inconsistent ' + field)
        require(n == int(group[0]['reported_total']), game + ': inconsistent total')
        require(group[0]['price_basis'] == 'asking prices, not sales', game + ': price basis')
        require(group[0]['verification_status'] == 'historical site transcription; original listing snapshot unavailable', game + ': provenance')
        require(bool(re.fullmatch(r'[0-9a-f]{40}', group[0]['repository_snapshot'])), game + ': source revision')
        require(urlsplit(group[0]['source_url']).scheme == 'https', game + ': source URL')
        previous = 0
        for index, r in enumerate(group):
            lo = int(r['lower_usd'])
            hi = int(r['upper_usd']) if r['upper_usd'] else None
            require(lo == previous and int(r['listing_count']) >= 0, game + ': invalid interval or count')
            require((hi is None and index == len(group)-1) or (hi is not None and hi > lo), game + ': invalid upper bound')
            previous = hi
        quantiles = []
        for p in (25, 50, 75):
            rank = (n*p + 99)//100
            running = 0
            for r in group:
                running += int(r['listing_count'])
                if running >= rank:
                    quantiles.append(dict(rank=rank, lower_usd=int(r['lower_usd']), upper_usd=int(r['upper_usd']) if r['upper_usd'] else None))
                    break
        games.append(dict(game=game,report_period=group[0]['report_period'],reported_listings=n,source_url=group[0]['source_url'],repository_snapshot=group[0]['repository_snapshot'],q1=quantiles[0],median=quantiles[1],q3=quantiles[2]))
    return games

def band(q):
    return '$' + format(q['lower_usd'], ',') + ('+' if q['upper_usd'] is None else '–$' + format(q['upper_usd'], ','))

ranges = read_csv('data/game-account-prices.csv')
require(len(ranges) == 10 and len({r['game'] for r in ranges}) == 10, 'Expected ten unique games')
for r in ranges:
    require(r['price_basis'] == 'asking prices in public listings (not completed sales)', r['game'] + ': price basis')
    date.fromisoformat(r['checked'])
    require(0 <= float(r['usual_low_usd']) <= float(r['usual_high_usd']), r['game'] + ': invalid range')
    require(bool(r['marketplaces']), r['game'] + ': missing source names')
    require(urlsplit(r['page']).netloc == 'gameaccountvalue.com', r['game'] + ': page URL')
rows = read_csv('data/price-brackets-historical.csv')
games = calculate(rows)
manifest = json.loads(Path('data/historical-percentile-bounds.json').read_text(encoding='utf-8'))
require(manifest['games'] == games, 'Derived percentile JSON differs from CSV')
require(manifest['price_basis'] == 'asking prices, not completed sales', 'Derived price basis')
require(manifest['verification_status'] == 'historical site transcription; original listing snapshot unavailable', 'Derived provenance')
html = Path('market-report.html').read_text(encoding='utf-8')
section = html.split('id="historical-distribution"', 1)[1].split('</section>', 1)[0]
visible = re.findall(r'<tr><th scope="row"><a href="[^"]+">([^<]+)</a></th><td>([^<]+)</td><td>([^<]+)</td><td>([^<]+)</td><td>([^<]+)</td><td>([^<]+)</td></tr>', section)
expected = [(g['game'],g['report_period'],format(g['reported_listings'], ','),band(g['q1']),band(g['median']),band(g['q3'])) for g in games]
require(visible == expected, 'Visible percentile table differs from derived CSV bounds')
print(json.dumps(dict(kind='market-data-audit',range_rows=len(ranges),historical_bins=len(rows),historical_games=len(games),reported_counts=sum(g['reported_listings'] for g in games),percentile_bounds=len(games)*3,errors=0)))
