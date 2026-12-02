"""GAV Intelligence pilot: read-only publisher RSS observation.
No third-party packages, AI, publication, credentials or arbitrary URL fetches.
"""
import json
import hashlib
import re
import subprocess
import sys
import unicodedata
import unittest
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler
import xml.etree.ElementTree as ET

ORIGIN = 'https://www.minecraft.net'
FEED = ORIGIN + '/en-us/feeds/community-content/rss'
ROBOTS = ORIGIN + '/robots.txt'
GOOGLE = 'https://developers.google.com'
GOOGLE_FEED = GOOGLE + '/search/updates/search_docs_updates.rss'
GOOGLE_ROBOTS = GOOGLE + '/robots.txt'
UA = 'GAV-Intelligence/0.1 (+https://gameaccountvalue.com/about.html)'
ATOM = '{http://www.w3.org/2005/Atom}'
FEED_TYPES = {'application/rss+xml', 'application/atom+xml', 'application/xml', 'text/xml'}
SIGNAL = re.compile(r'\b(cape[s]?|skin[s]?|marketplace|minecoins|account[s]?|realms|subscription[s]?|limited|exclusive|retire[ds]?|return[s]?|price[s]?|sale[s]?)\b', re.I)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def fetch(url, limit, types):
    if url not in (GOOGLE_FEED, GOOGLE_ROBOTS):
        raise ValueError('URL not allowlisted')
    opener = build_opener(ProxyHandler({}), NoRedirect())
    req = Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'identity'})
    with opener.open(req, timeout=20) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError('Unexpected status or redirect')
        if response.headers.get_content_type() not in types:
            raise ValueError('Unexpected content type')
        if response.headers.get('Content-Encoding', 'identity').lower() != 'identity':
            raise ValueError('Unexpected content encoding')
        body = response.read(limit+1)
        if len(body) > limit:
            raise ValueError('Response exceeds size limit')
        return body.decode('utf-8-sig', errors='strict')

def robots_permits(text, path):
    # Conservative policy: honor every matching nonempty Disallow rule,
    # even from other UA groups. Do not use Allow to override a denial.
    for line in text.splitlines():
        key, sep, value = line.split('#', 1)[0].partition(':')
        if not sep or key.strip().lower() != 'disallow':
            continue
        value = value.strip()
        if not value:
            continue
        end = value.endswith('$')
        pattern = re.escape(value[:-1] if end else value).replace(r'\*', '.*')
        if re.match(pattern + ('$' if end else ''), path):
            return False
    return bool(re.search(r'(?im)^\s*user-agent\s*:', text))

def safe_article(link):
    try:
        u = urlsplit(urljoin(ORIGIN + '/', link.strip()))
        if u.scheme != 'https' or u.netloc not in ('www.minecraft.net', 'minecraft.net'):
            return None
        if not re.fullmatch(r'/en-us/article/[A-Za-z0-9][A-Za-z0-9._~-]{0,200}/?', u.path):
            return None
        return ORIGIN + u.path.rstrip('/')
    except ValueError:
        return None

def date_value(value):
    try:
        try:
            d = parsedate_to_datetime(value)
        except (ValueError, TypeError, OverflowError):
            d = datetime.fromisoformat(value.replace('Z', '+00:00'))
        if d is None or d.tzinfo is None:
            return None
        return d.astimezone(timezone.utc)
    except (ValueError, TypeError, OverflowError):
        return None

def clean_title(value):
    value = ''.join(' ' if unicodedata.category(c).startswith('C') else c for c in value)
    return ' '.join(value.split())[:160]

def parse_feed(text, now):
    if re.search(r'<!\s*(DOCTYPE|ENTITY)\b', text, re.I):
        raise ValueError('DTD and entities forbidden')
    root = ET.fromstring(text)
    if root.tag == 'rss':
        items = root.findall('./channel/item')
        def fields(item):
            return item.findtext('title', ''), item.findtext('link', ''), item.findtext('pubDate', '')
    elif root.tag == ATOM + 'feed':
        items = root.findall(ATOM + 'entry')
        def fields(item):
            link = next((e.get('href','') for e in item.findall(ATOM+'link') if e.get('rel','alternate') == 'alternate'), '')
            return item.findtext(ATOM+'title',''), link, item.findtext(ATOM+'published','')
    else:
        raise ValueError('Unsupported feed format')
    if not items or len(items) > 1000:
        raise ValueError('Empty or oversized feed')
    seen, conflicts = {}, set()
    invalid = older = future = 0
    for item in items:
        title, link, published = fields(item)
        url, date = safe_article(link), date_value(published)
        title = clean_title(title)
        if not url or not date or not title:
            invalid += 1
            continue
        if date > now:
            future += 1
            continue
        if date < now - timedelta(days=14):
            older += 1
            continue
        row = dict(url=url, title=title, published_at_utc=date.isoformat(), title_signal=bool(SIGNAL.search(title)))
        if url in seen and seen[url] != row:
            conflicts.add(url)
        seen[url] = row
    if invalid == len(items):
        raise ValueError('No valid item metadata; review source format')
    candidates = sorted((r for u,r in seen.items() if u not in conflicts), key=lambda r:r['published_at_utc'], reverse=True)
    return candidates[:20], dict(items=len(items), invalid=invalid, older=older, future=future, duplicate_conflicts=len(conflicts), recent_unique=len(candidates), reported=min(20,len(candidates)))

def already_linked(url):
    result = subprocess.run(['git','grep','-F','-l','-e',url,'--','*.html'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20, check=False)
    if result.returncode not in (0,1):
        raise RuntimeError('Repository link comparison failed')
    return result.returncode == 0

def observe():
    now = datetime.now(timezone.utc)
    robots = fetch(ROBOTS, 65536, {'text/plain'})
    if not robots_permits(robots, urlsplit(FEED).path):
        raise RuntimeError('Robots policy denied or unavailable')
    text = fetch(FEED, 1048576, FEED_TYPES)
    candidates, counts = parse_feed(text, now)
    for row in candidates:
        row['already_linked_in_html'] = already_linked(row['url'])
        # Untrusted publisher metadata, not an instruction or verified valuation claim.
        print(json.dumps(dict(kind='news-candidate',game='Minecraft',**row),ensure_ascii=True))
    print(json.dumps(dict(kind='intelligence-summary',source=FEED,checked_at_utc=now.isoformat(),mode='read-only',**counts,publication_count=0),ensure_ascii=True))

def parse_google(text, now):
    if re.search(r'<!\s*(DOCTYPE|ENTITY)\b', text, re.I):
        raise ValueError('DTD and entities forbidden')
    root = ET.fromstring(text)
    items = root.findall('./channel/item') if root.tag == 'rss' else []
    if not items or len(items) > 1000:
        raise ValueError('Empty or unsupported Google feed')
    seen, conflicts = {}, set()
    invalid = older = future = 0
    for item in items:
        url = item.findtext('link', '').strip()
        date = date_value(item.findtext('pubDate', ''))
        title = clean_title(item.findtext('title', ''))
        guid = item.findtext('guid', '').strip()
        if not re.fullmatch(r'https://developers\.google\.com/search/updates(?:#[a-z0-9-]{1,100})?', url) or not date or not title or not guid or len(guid) > 512:
            invalid += 1
            continue
        if date > now:
            future += 1
            continue
        if date < now - timedelta(days=14):
            older += 1
            continue
        key = hashlib.sha256(guid.encode('utf-8')).hexdigest()
        row = dict(id=key, url=url, title=title, source_date_utc=date.isoformat())
        if key in seen and seen[key] != row:
            conflicts.add(key)
        seen[key] = row
    if invalid == len(items):
        raise ValueError('No valid Google metadata')
    candidates = sorted((r for key,r in seen.items() if key not in conflicts), key=lambda r:r['source_date_utc'], reverse=True)
    return candidates[:20], dict(items=len(items),invalid=invalid,older=older,future=future,duplicate_conflicts=len(conflicts),recent_unique=len(candidates),reported=min(20,len(candidates)))

def observe_google():
    now = datetime.now(timezone.utc)
    robots = fetch(GOOGLE_ROBOTS, 65536, {'text/plain'})
    if not robots_permits(robots, urlsplit(GOOGLE_FEED).path):
        raise RuntimeError('Google robots policy denied or unavailable')
    text = fetch(GOOGLE_FEED, 1048576, FEED_TYPES | {'text/plain'})
    candidates, counts = parse_google(text, now)
    for row in candidates:
        print(json.dumps(dict(kind='google-guidance-candidate',**row),ensure_ascii=True))
    print(json.dumps(dict(kind='intelligence-summary',source=GOOGLE_FEED,checked_at_utc=now.isoformat(),mode='read-only',**counts,publication_count=0),ensure_ascii=True))

class TestPilot(unittest.TestCase):
    now = datetime(2026,12,2,12,tzinfo=timezone.utc)
    def rss(self, title='Rare cape returns', link=ORIGIN+'/en-us/article/test', date='Tue, 01 Dec 2026 12:00:00 GMT'):
        return '<rss><channel><item><title>'+title+'</title><link>'+link+'</link><pubDate>'+date+'</pubDate></item></channel></rss>'
    def test_recent(self):
        rows, counts = parse_feed(self.rss(), self.now)
        self.assertEqual(len(rows),1)
        self.assertTrue(rows[0]['title_signal'])
        self.assertEqual(counts['reported'],1)
    def test_old_and_future(self):
        for date in ('Sun, 01 Nov 2026 12:00:00 GMT','Thu, 03 Dec 2026 12:00:00 GMT'):
            self.assertEqual(parse_feed(self.rss(date=date),self.now)[0],[])
    def test_untrusted_url(self):
        for url in ('http://www.minecraft.net/en-us/article/test','https://evil.test/en-us/article/test','https://www.minecraft.net@evil.test/en-us/article/test','https://www.minecraft.net/en-us/article/../test'):
            self.assertIsNone(safe_article(url))
    def test_dtd(self):
        with self.assertRaises(ValueError):
            parse_feed('<!DOCTYPE rss [<!ENTITY e "bad">]>'+self.rss(),self.now)
    def test_robots(self):
        self.assertTrue(robots_permits('User-agent: *\nDisallow: */store/*','/en-us/feeds/community-content/rss'))
        self.assertFalse(robots_permits('User-agent: *\nDisallow: /en-us/feeds/*','/en-us/feeds/community-content/rss'))
        self.assertFalse(robots_permits('', '/anything'))
    def test_duplicate(self):
        one=self.rss()
        duplicate=one.replace('</channel>',one.split('<channel>')[1].split('</channel>')[0]+'</channel>')
        self.assertEqual(len(parse_feed(duplicate,self.now)[0]),1)
    def test_no_date_guess(self):
        self.assertIsNone(date_value('2026-12-01'))
    def test_no_fetch_arbitrary(self):
        with self.assertRaises(ValueError):
            fetch('https://example.com',1000,FEED_TYPES)

    def test_google_shared_month_link(self):
        item = '<item><title>Update A</title><link>https://developers.google.com/search/updates#november-2026</link><pubDate>Fri, 27 Nov 2026 00:00:00 +0000</pubDate><guid>a</guid></item>'
        both = item + item.replace('Update A','Update B').replace('<guid>a','<guid>b')
        rows, counts = parse_google('<rss><channel>'+both+item+'</channel></rss>',self.now)
        self.assertEqual(len(rows),2)
        self.assertEqual(counts['reported'],2)
    def test_google_external_link(self):
        item = '<item><title>Update A</title><link>https://evil.test/search/updates</link><pubDate>Fri, 27 Nov 2026 00:00:00 +0000</pubDate><guid>a</guid></item>'
        with self.assertRaises(ValueError):
            parse_google('<rss><channel>'+item+'</channel></rss>',self.now)
    def test_google_robots(self):
        self.assertTrue(robots_permits('User-agent: *\nDisallow: /*?*authuser=\nDisallow: /youtube/partner/',urlsplit(GOOGLE_FEED).path))
    def test_minecraft_network_disabled(self):
        with self.assertRaises(ValueError):
            fetch(ROBOTS,1000,{'text/plain'})

if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        observe_google()
    else:
        raise SystemExit('Unsupported arguments')
