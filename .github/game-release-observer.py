"""Read official Mojang release metadata via documented public GitHub API.
Uses only the workflow's own read-only GITHUB_TOKEN (to avoid the shared
anonymous rate limit); no article bodies, assets, arbitrary requests or publication.
"""
import json
import os
import re
import sys
import unittest
from datetime import datetime, timedelta, timezone
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler

API = 'https://api.github.com/repos/Mojang/bedrock-samples/releases?per_page=10'
RELEASE = 'https://github.com/Mojang/bedrock-samples/releases/tag/'
TAG = re.compile(r'v[0-9]+(?:\.[0-9]+){2,4}(?:-preview)?')
UA = 'GAV-Intelligence/0.1 (+https://gameaccountvalue.com/about.html)'

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def fetch():
    # Official documented API, not HTML scraping. No downloaded assets.
    opener = build_opener(ProxyHandler({}), NoRedirect())
    headers = {'User-Agent': UA, 'Accept': 'application/vnd.github+json', 'Accept-Encoding': 'identity', 'X-GitHub-Api-Version': '2022-11-28'}
    token = os.environ.get('GITHUB_TOKEN', '').strip()
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = Request(API, headers=headers)
    with opener.open(req, timeout=20) as r:
        if r.status != 200 or r.geturl() != API or r.headers.get_content_type() != 'application/json':
            raise ValueError('Unexpected API response')
        if r.headers.get('Content-Encoding', 'identity').lower() != 'identity':
            raise ValueError('Unexpected encoding')
        data = r.read(1048577)
        if len(data) > 1048576:
            raise ValueError('Response too large')
        return json.loads(data)

def parse(rows, now):
    if not isinstance(rows, list) or not 1 <= len(rows) <= 10:
        raise ValueError('Unexpected release list')
    seen, conflicts = {}, set()
    invalid = older = future = 0
    for r in rows:
        if not isinstance(r, dict):
            invalid += 1
            continue
        tag = r.get('tag_name')
        rid = r.get('id')
        preview = r.get('prerelease')
        if (not isinstance(tag, str) or len(tag)>80 or not TAG.fullmatch(tag)
                or type(rid) is not int or rid <= 0 or type(preview) is not bool
                or preview != tag.endswith('-preview') or r.get('draft') is not False
                or r.get('html_url') != RELEASE+tag):
            invalid += 1
            continue
        try:
            value = r['published_at']
            if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z', value):
                raise ValueError('Missing UTC timestamp')
            stamp = datetime.fromisoformat(value.replace('Z','+00:00'))
        except (KeyError, ValueError, TypeError):
            invalid += 1
            continue
        if stamp > now:
            future += 1
            continue
        if stamp < now-timedelta(days=14):
            older += 1
            continue
        record = dict(release_id=rid, tag=tag, url=RELEASE+tag,
                      published_at_utc=value, prerelease=preview,
                      evidence_scope='bedrock add-on sample release metadata; not a game launch or price observation')
        if rid in seen and seen[rid] != record:
            conflicts.add(rid)
        seen[rid] = record
    if invalid == len(rows):
        raise ValueError('All release metadata invalid')
    recent = sorted((r for k,r in seen.items() if k not in conflicts),key=lambda r:r['published_at_utc'],reverse=True)
    return recent, dict(items=len(rows),invalid=invalid,older=older,future=future,duplicate_conflicts=len(conflicts),recent_unique=len(recent))

def run():
    now = datetime.now(timezone.utc)
    recent, counts = parse(fetch(),now)
    for row in recent:
        print(json.dumps(dict(kind='game-release-candidate',game='Minecraft',**row),ensure_ascii=True))
    print(json.dumps(dict(kind='game-release-summary',source=API,checked_at_utc=now.isoformat(),mode='read-only',**counts,publication_count=0),ensure_ascii=True))

class Tests(unittest.TestCase):
    now = datetime(2026,12,2,12,tzinfo=timezone.utc)
    def row(self, **kwargs):
        r = dict(id=1,tag_name='v1.26.70.26-preview',html_url=RELEASE+'v1.26.70.26-preview',draft=False,prerelease=True,published_at='2026-12-01T00:00:00Z')
        r.update(kwargs)
        return r
    def test_recent(self):
        rows,counts=parse([self.row()],self.now)
        self.assertEqual(counts['recent_unique'],1)
        self.assertTrue(rows[0]['prerelease'])
    def test_stale_future(self):
        for stamp in ('2026-11-01T00:00:00Z','2026-12-03T00:00:00Z'):
            self.assertEqual(parse([self.row(published_at=stamp)],self.now)[0],[])
    def test_wrong_origin(self):
        with self.assertRaises(ValueError):
            parse([self.row(html_url='https://example.com/')],self.now)
    def test_draft(self):
        with self.assertRaises(ValueError):
            parse([self.row(draft=True)],self.now)
    def test_mismatch(self):
        with self.assertRaises(ValueError):
            parse([self.row(prerelease=False)],self.now)
    def test_duplicate(self):
        self.assertEqual(len(parse([self.row(),self.row()],self.now)[0]),1)
    def test_conflict(self):
        self.assertEqual(parse([self.row(),self.row(published_at='2026-12-01T01:00:00Z')],self.now)[0],[])
    def test_ignored_fields(self):
        rows,_=parse([self.row(body='untrusted text',author={'login':'ignored'},assets=['ignored'])],self.now)
        self.assertNotIn('body',rows[0])
        self.assertNotIn('author',rows[0])
        self.assertNotIn('assets',rows[0])

if __name__=='__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        run()
    else:
        raise SystemExit('Unsupported arguments')
