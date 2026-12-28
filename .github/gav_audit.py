"""Read-only GAV source audit. No network or third-party dependencies."""
import hashlib
import json
import re
import subprocess
import sys
import unittest
from collections import Counter
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
from xml.etree import ElementTree as ET

BASE = 'https://gameaccountvalue.com'
LANGS = 'en ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split()
NS = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}

class Head(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.in_head = False
        self.lang = ''
        self.robots = []
        self.canonical = []
        self.alternates = []
        self.refresh = []
        self.titles = []
        self.descriptions = []
        self.jsonld = []
        self._title = None
        self._jsonld = None
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = {k: v or '' for k, v in attrs}
        if tag == 'html':
            self.lang = a.get('lang', '')
        if tag == 'head':
            self.in_head = True
        if tag == 'script' and a.get('type', '').lower() == 'application/ld+json':
            self._jsonld = []
        if not self.in_head:
            return
        if tag == 'title':
            self._title = []
        if tag == 'meta':
            if a.get('name', '').lower() == 'description':
                self.descriptions.append(a.get('content', ''))
            if a.get('name', '').lower() in ('robots', 'googlebot'):
                self.robots.extend(re.split(r'[,\s]+', a.get('content', '').lower()))
            if a.get('http-equiv', '').lower() == 'refresh':
                self.refresh.append(a.get('content', ''))
        if tag == 'link':
            rel = a.get('rel', '').lower().split()
            if 'canonical' in rel:
                self.canonical.append(a.get('href', ''))
            if 'alternate' in rel and 'hreflang' in a:
                self.alternates.append((a['hreflang'], a.get('href', '')))

    def handle_data(self, data):
        if self._title is not None:
            self._title.append(data)
        if self._jsonld is not None:
            self._jsonld.append(data)

    def handle_endtag(self, tag):
        if tag == 'title' and self._title is not None:
            self.titles.append(''.join(self._title))
            self._title = None
        if tag == 'script' and self._jsonld is not None:
            self.jsonld.append(''.join(self._jsonld))
            self._jsonld = None
        if tag == 'head':
            self.in_head = False

    @property
    def blocked(self):
        return bool({'noindex', 'none'} & set(self.robots))

def url_path(url):
    u = urlsplit(url)
    if u.scheme != 'https' or u.netloc != 'gameaccountvalue.com' or u.query or u.fragment:
        raise ValueError('not a canonical GAV HTTPS URL')
    p = unquote(u.path).lstrip('/')
    if '..' in Path(p).parts or '\\' in p:
        raise ValueError('unsafe path')
    return p + 'index.html' if not p or p.endswith('/') else p

def read_map(path):
    tree = ET.parse(path).getroot()
    if tree.tag != '{' + NS['s'] + '}urlset':
        raise ValueError('expected sitemap urlset')
    return [(x.findtext('s:loc', '', NS).strip(), x.findtext('s:lastmod', '', NS))
            for x in tree.findall('s:url', NS)]

def audit(root):
    errors, warnings = [], []
    def issue(level, code, path, detail):
        (errors if level == 'error' else warnings).append(dict(code=code, path=path, detail=detail))
    files = subprocess.check_output(['git', '-C', str(root), 'ls-files', '-z']).decode('utf-8').split('\0')
    html = {}
    for p in sorted(x for x in files if x.endswith('.html')):
        raw = (root / p).read_bytes()
        try:
            h = Head(raw.decode('utf-8-sig'))
            html[p] = h
            for block in h.jsonld:
                try:
                    value = json.loads(block)
                    if not isinstance(value, (dict, list)):
                        raise ValueError('expected a JSON object or array')
                except ValueError as e:
                    issue('error', 'jsonld', p, str(e))
            print(json.dumps(dict(kind='html', path=p, sha256=hashlib.sha256(raw).hexdigest(),
                                  lang=h.lang, noindex=h.blocked, refresh=bool(h.refresh),
                                  canonical=h.canonical, hreflang=len(h.alternates)), ensure_ascii=True))
        except Exception as e:
            issue('error', 'parse', p, str(e))
    for lang in LANGS:
        p = 'index.html' if lang == 'en' else lang + '/index.html'
        source = (root / p).read_text(encoding='utf-8-sig')
        stats = [unescape(x).strip() for x in re.findall(r'<div class="stat-num">([^<]*)</div>', source)]
        if len(stats) != 5 or stats[0] != '10' or stats[2] != '24':
            issue('error', 'home-stats', p, repr(stats))
        for value in stats:
            digits = re.findall(r'\d+', value)
            if not value or (digits and all(int(x) == 0 for x in digits)):
                issue('error', 'zero-stat', p, repr(value))
        # Each localized home FAQ is both visible and available as structured data.
        # Match normalized text, not just a count of Question nodes.
        def plain(value):
            return re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]*>', '', value))).strip()
        try:
            section = re.search(r'<div class="faq">(.*?)</div>\s*</section>', source, re.S)
            if section is None:
                raise ValueError('visible FAQ not found')
            visible = [(plain(q), plain(a)) for q, a in re.findall(
                r'<details(?:\s[^>]*)?>\s*<summary>(.*?)</summary>\s*(.*?)</details>', section[1], re.S)]
            documents = [json.loads(x) for x in html[p].jsonld]
            faq = [node for doc in documents if isinstance(doc, dict)
                   for node in doc.get('@graph', [doc]) if node.get('@type') == 'FAQPage']
            if len(faq) != 1:
                raise ValueError('expected exactly one FAQPage')
            structured = [(plain(q['name']), plain(q['acceptedAnswer']['text']))
                          for q in faq[0]['mainEntity']]
            if len(visible) != 6 or visible != structured:
                raise ValueError('expected six matching visible/structured questions')
        except (KeyError, TypeError, AttributeError, ValueError) as e:
            issue('error', 'home-faq', p, str(e))
    master = read_map(root / 'sitemap.xml')
    m = dict(master)
    for u, n in Counter(u for u, d in master).items():
        if n > 1:
            issue('error', 'duplicate-url', 'sitemap.xml', u)
    union = {}
    for lang in LANGS:
        p = 'sitemaps/sitemap-' + lang + '.xml'
        try:
            rows = read_map(root / p)
        except Exception as e:
            issue('error', 'sitemap-read', p, str(e))
            continue
        for u, n in Counter(u for u, d in rows).items():
            if n > 1:
                issue('error', 'duplicate-url', p, u)
        for u, d in rows:
            if u in union:
                issue('error', 'duplicate-language-url', p, u)
            union[u] = d
            if u not in m or m[u] != d:
                issue('error', 'sitemap-mismatch', p, u)
            try:
                path = url_path(u)
                actual = path.split('/')[0] if path.split('/')[0] in LANGS[1:] else 'en'
                if actual != lang:
                    issue('error', 'sitemap-language', p, u)
            except ValueError as e:
                issue('error', 'url', p, str(e) + ': ' + u)
    for u in sorted(m.keys() - union.keys()):
        issue('error', 'missing-language-url', 'sitemap.xml', u)
    indexed = set()
    for u in m:
        try:
            p = url_path(u)
        except ValueError as e:
            issue('error', 'url', 'sitemap.xml', str(e) + ': ' + u)
            continue
        indexed.add(p)
        h = html.get(p)
        if h is None:
            issue('error', 'missing-html', p, u)
            continue
        for name, values in [('title', h.titles), ('description', h.descriptions)]:
            if len(values) != 1 or not values[0].strip():
                issue('error', 'missing-or-duplicate-' + name, p, repr(values))
        if h.blocked or h.refresh:
            issue('error', 'sitemap-excluded', p, 'noindex or meta refresh')
        if h.canonical != [u]:
            issue('error', 'canonical', p, repr(h.canonical) + ' expected ' + u)
        expected_lang = p.split('/')[0] if p.split('/')[0] in LANGS[1:] else 'en'
        if h.lang.lower().split('-')[0] != expected_lang:
            issue('warning', 'html-lang', p, h.lang)
        if not h.alternates:
            issue('warning', 'no-hreflang', p, 'manual review: may be intentional')
            continue
        alt = dict(h.alternates)
        if len(alt) != len(h.alternates):
            issue('error', 'duplicate-hreflang', p, repr(h.alternates))
        if alt.get(expected_lang) != u:
            issue('error', 'hreflang-self', p, expected_lang)
        for lang, target in alt.items():
            try:
                dest = html.get(url_path(target))
            except ValueError as e:
                issue('error', 'hreflang-url', p, target + ': ' + str(e))
                continue
            if dest is None or dest.blocked or dest.refresh:
                issue('error', 'hreflang-target', p, target)
            elif (expected_lang, u) not in dest.alternates:
                issue('error', 'hreflang-return', p, target)
    for p, h in html.items():
        if p not in indexed and not h.blocked and not h.refresh:
            issue('warning', 'outside-sitemap', p, 'manual review; not necessarily an error')
    for level, items in [('error', errors), ('warning', warnings)]:
        for item in items:
            print(json.dumps(dict(level=level, **item), ensure_ascii=True))
    print(json.dumps(dict(kind='summary', html_parsed=len(html), sitemap_urls=len(master),
                          errors=len(errors), warnings=len(warnings),
                          error_codes=dict(Counter(e['code'] for e in errors)),
                          warning_codes=dict(Counter(e['code'] for e in warnings))), ensure_ascii=True))
    return int(bool(errors))

class Tests(unittest.TestCase):
    def test_head(self):
        h = Head('<html lang="ru"><head><meta content="NOINDEX, follow" name="robots">'
                 '<link href="https://gameaccountvalue.com/ru/" rel="canonical">'
                 '<link hreflang="ru" rel="alternate" href="https://gameaccountvalue.com/ru/">'
                 '</head><body><a hreflang="en" href="/">en</a></body></html>')
        self.assertTrue(h.blocked)
        self.assertEqual(h.lang, 'ru')
        self.assertEqual(h.canonical, [BASE + '/ru/'])
        self.assertEqual(h.alternates, [('ru', BASE + '/ru/')])

    def test_metadata(self):
        h = Head('<head><title>GAV &amp; test</title><meta name="description" content="Real text">'
                 '<script type="application/ld+json">{"@type":"WebPage"}</script></head>'
                 '<body><script type="application/ld+json">{"@type":"Article"}</script></body>')
        self.assertEqual(h.titles, ['GAV & test'])
        self.assertEqual(h.descriptions, ['Real text'])
        self.assertEqual([json.loads(x)['@type'] for x in h.jsonld], ['WebPage', 'Article'])

    def test_googlebot_none(self):
        self.assertTrue(Head('<head><meta name="googlebot" content="none"></head>').blocked)

    def test_refresh(self):
        self.assertEqual(Head('<head><meta http-equiv="refresh" content="0;url=/"></head>').refresh, ['0;url=/'])

    def test_paths(self):
        self.assertEqual(url_path(BASE + '/'), 'index.html')
        self.assertEqual(url_path(BASE + '/ru/'), 'ru/index.html')
        self.assertEqual(url_path(BASE + '/roblox.html'), 'roblox.html')
        for u in (BASE + '.evil.test/', BASE + '/a#b', BASE + '/%2e%2e/a'):
            with self.assertRaises(ValueError):
                url_path(u)

if __name__ == '__main__':
    if '--self-test' in sys.argv:
        unittest.main(argv=[sys.argv[0]])
    else:
        sys.exit(audit(Path('.').resolve()))
