"""Read-only internal hyperlink and meta refresh audit of tracked source files."""
import json
import re
import subprocess
import sys
import unittest
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

ORIGIN = 'https://gameaccountvalue.com'
LANGS = set('ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split())

class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.links = []
        self.refresh = []
        self.canonicals = []
        self.base = None
        self.noindex = False
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = {k: v or '' for k,v in attrs}
        if a.get('id'):
            self.ids.add(a['id'])
        if tag == 'a':
            if a.get('name'):
                self.ids.add(a['name'])
            if 'href' in a:
                self.links.append((self.getpos()[0], a['href']))
        if tag == 'base' and self.base is None and 'href' in a:
            self.base = a['href']
        if tag == 'meta':
            if a.get('http-equiv','').lower() == 'refresh':
                self.refresh.append(a.get('content',''))
            if a.get('name','').lower() in ('robots','googlebot'):
                self.noindex |= bool({'noindex','none'} & set(re.split(r'[\s,]+',a.get('content','').lower())))
        if tag == 'link' and 'canonical' in a.get('rel','').lower().split():
            self.canonicals.append(a.get('href',''))

def page_url(p):
    return ORIGIN + '/' + (p[:-10] if p.endswith('index.html') and (p == 'index.html' or p.endswith('/index.html')) else p)

def local_target(base, href, files):
    u = urlsplit(urljoin(base, href.strip()))
    if u.scheme not in ('http','https') or u.hostname != 'gameaccountvalue.com':
        return None
    p = unquote(u.path).lstrip('/')
    if '..' in Path(p).parts or '\\' in p:
        return None
    if not p or p.endswith('/'):
        p += 'index.html'
    elif p not in files and p+'/index.html' in files:
        p += '/index.html'
    fragment = unquote(u.fragment).split(':~:text=',1)[0]
    return p, fragment

def parse_refresh(value):
    m = re.fullmatch(r'\s*(\d+(?:\.\d+)?)\s*;\s*url\s*=\s*(.*?)\s*',value,re.I)
    if not m or not m[2].strip("'\""):
        raise ValueError('invalid meta refresh')
    return float(m[1]), m[2].strip("'\"")

def language(p):
    first=p.split('/')[0]
    return first if first in LANGS else 'en'

def reachable(start, graph):
    seen = {start}
    pending = [start]
    while pending:
        for dest in graph.get(pending.pop(), ()):
            if dest not in seen:
                seen.add(dest)
                pending.append(dest)
    return seen

def audit():
    files = set(subprocess.check_output(['git','ls-files','-z']).decode().split('\0')) - {''}
    docs = {p:Document(Path(p).read_text(encoding='utf-8-sig')) for p in sorted(files) if p.endswith('.html')}
    findings=[]
    counts=Counter()
    def issue(level, code, source, **extra):
        findings.append(dict(kind='link-finding',level=level,code=code,source=source,**extra))
    redirects = {}
    incoming=defaultdict(set)
    outgoing=defaultdict(set)
    local_incoming=defaultdict(set)
    for p,d in docs.items():
        base=urljoin(page_url(p),d.base or '')
        if d.refresh:
            counts['redirect_pages']+=1
            if len(d.refresh)!=1:
                issue('error','multiple-refresh',p)
                continue
            try:
                delay, href=parse_refresh(d.refresh[0])
                target=local_target(base,href,files)
            except ValueError:
                issue('error','invalid-refresh',p,raw=d.refresh[0])
                continue
            if target is None:
                issue('error','nonlocal-refresh',p,target=href)
                continue
            dest, anchor=target
            redirects[p]=dest
            if delay!=0:
                issue('warning','delayed-refresh',p,delay=delay)
            if dest not in docs:
                issue('error','missing-refresh-page',p,target=href)
                continue
            if anchor and anchor not in docs[dest].ids:
                issue('error','missing-refresh-anchor',p,target=href)
            if not anchor and Path(p).name.startswith('news-'):
                issue('warning','news-refresh-no-anchor',p,target=href)
            if anchor and Path(p).stem.startswith('news-') and anchor!=Path(p).stem:
                issue('warning','news-anchor-name-mismatch',p,target=href)
            if language(p)!=language(dest):
                issue('warning','cross-language-refresh',p,target=href)
            if docs[dest].noindex:
                counts['refresh_to_noindex']+=1
                issue('warning','refresh-to-noindex',p,target=href)
            canonical_targets=[local_target(base,c,files) for c in d.canonicals]
            if canonical_targets!=[(dest,'')]:
                issue('warning','refresh-canonical-mismatch',p,target=href,canonical=d.canonicals)
            if not any(local_target(base,h,files)==target for _,h in d.links):
                issue('warning','missing-fallback-link',p,target=href)
            counts['refresh_existing_destination']+=1
            print(json.dumps(dict(kind='redirect-record',source=p,target=dest,anchor=anchor,
                                  delay=delay,anchor_exists=not anchor or anchor in docs[dest].ids,
                                  target_noindex=docs[dest].noindex),ensure_ascii=True))
        for line,href in d.links:
            counts['href_total']+=1
            try:
                target=local_target(base,href,files)
            except ValueError:
                issue('warning','malformed-link',p,line=line,href=href)
                continue
            if target is None:
                counts['nonlocal_or_nonhttp']+=1
                continue
            counts['internal_href']+=1
            dest,anchor=target
            if dest not in files:
                issue('error','missing-internal-file',p,line=line,href=href,target=dest)
                continue
            if dest!=p and not d.refresh:
                incoming[dest].add(p)
                if dest in docs and not docs[dest].refresh and language(p)==language(dest):
                    outgoing[p].add(dest)
                    local_incoming[dest].add(p)
            if dest in docs and anchor and anchor not in docs[dest].ids:
                issue('error','missing-internal-anchor',p,line=line,href=href,target=dest)
            if dest in docs and docs[dest].refresh and not d.refresh:
                counts['links_to_redirect']+=1
                issue('warning','link-to-redirect',p,line=line,href=href,target=dest)
    for p,dest in redirects.items():
        visited={p}
        current=dest
        while current in redirects and current not in visited:
            visited.add(current)
            current=redirects[current]
        if current in visited:
            issue('error','redirect-loop',p,target=dest)
        elif len(visited)>1:
            issue('warning','redirect-chain',p,target=dest,terminal=current)
    for p in sorted(docs):
        if not docs[p].refresh and not docs[p].noindex and not incoming[p] and p!='index.html':
            issue('warning','no-static-incoming',p)
    # A page can have incoming links and still be isolated in a disconnected cluster.
    # Follow real same-language HTML links, in both directions, from each locale home.
    for lang in sorted(LANGS | {'en'}):
        home = 'index.html' if lang=='en' else lang+'/index.html'
        if home not in docs:
            issue('error','missing-language-home',home)
            continue
        from_home = reachable(home,outgoing)
        to_home = reachable(home,local_incoming)
        for p,d in docs.items():
            if language(p)!=lang or d.noindex or d.refresh or p==home:
                continue
            counts['navigation_pages_checked']+=1
            if p not in from_home:
                issue('warning','unreachable-from-language-home',p,home=home)
            if p not in to_home:
                issue('warning','no-route-to-language-home',p,home=home)
            if p in from_home and p in to_home:
                counts['navigation_roundtrip_pages']+=1
    for f in findings:
        print(json.dumps(f,ensure_ascii=True))
    errors=sum(f['level']=='error' for f in findings)
    print(json.dumps(dict(kind='link-summary',html_files=len(docs),**counts,errors=errors,
                          warnings=len(findings)-errors,codes=dict(Counter(f['code'] for f in findings))),ensure_ascii=True))
    return bool(errors)

class Tests(unittest.TestCase):
    def test_relative_and_fragments(self):
        files={'ru/index.html','ru/game.html'}
        self.assertEqual(local_target(ORIGIN+'/ru/','./game.html?q=1#hello',files),('ru/game.html','hello'))
        self.assertEqual(local_target(ORIGIN+'/ru/game.html','./',files),('ru/index.html',''))
        self.assertIsNone(local_target(ORIGIN,'https://gameaccountvalue.com.evil.test/a',files))
    def test_document(self):
        d=Document('<a href="#a">link</a><section id="a"></section><meta http-equiv="refresh" content="0; url=./x#z">')
        self.assertEqual(d.ids,{'a'})
        self.assertEqual(d.links,[(1,'#a')])
        self.assertEqual(parse_refresh(d.refresh[0]),(0,'./x#z'))
    def test_reachable(self):
        graph={'home':{'a'}, 'a':{'b'}, 'b':{'home'}, 'isolated':{'other'}, 'other':{'isolated'}}
        self.assertEqual(reachable('home',graph),{'home','a','b'})
        self.assertEqual(reachable('isolated',graph),{'isolated','other'})
        self.assertEqual(reachable('missing',graph),{'missing'})
    def test_refresh(self):
        self.assertEqual(parse_refresh('0; URL="https://gameaccountvalue.com/x"'),(0,ORIGIN+'/x'))
        with self.assertRaises(ValueError):
            parse_refresh('invalid')

if __name__=='__main__':
    if '--self-test' in sys.argv:
        unittest.main(argv=[sys.argv[0]])
    else:
        sys.exit(audit())
