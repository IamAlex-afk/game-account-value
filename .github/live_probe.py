"""One-shot public HTTP diagnostics. Read-only, bounded, no third-party dependencies."""
import hashlib
import json
import time
from pathlib import Path
from urllib.parse import urljoin,urlsplit
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.error import HTTPError
from gav_audit import Head
from link_audit import Document

BASE='https://gameaccountvalue.com'
HOSTS={'gameaccountvalue.com','www.gameaccountvalue.com','iamalex-afk.github.io'}
URLS=[
 ('https://gameaccountvalue.com/','index.html',200),
 (BASE+'/roblox.html','roblox.html',200),
 (BASE+'/pt/fortnite.html','pt/fortnite.html',200),
 (BASE+'/es/free-fire.html','es/free-fire.html',200),
 (BASE+'/methodology.html','methodology.html',200),
 (BASE+'/trust.html','trust.html',200),
 (BASE+'/ru/trust.html','ru/trust.html',200),
 (BASE+'/es/trust.html','es/trust.html',200),
 (BASE+'/pt/trust.html','pt/trust.html',200),
 (BASE+'/id/trust.html','id/trust.html',200),
 (BASE+'/tr/trust.html','tr/trust.html',200),
 (BASE+'/ar/trust.html','ar/trust.html',200),
 (BASE+'/de/trust.html','de/trust.html',200),
 (BASE+'/fr/trust.html','fr/trust.html',200),
 (BASE+'/vi/trust.html','vi/trust.html',200),
 (BASE+'/hi/trust.html','hi/trust.html',200),
 (BASE+'/it/trust.html','it/trust.html',200),
 (BASE+'/ja/trust.html','ja/trust.html',200),
 (BASE+'/ko/trust.html','ko/trust.html',200),
 (BASE+'/zh/trust.html','zh/trust.html',200),
 (BASE+'/pl/trust.html','pl/trust.html',200),
 (BASE+'/th/trust.html','th/trust.html',200),
 (BASE+'/tl/trust.html','tl/trust.html',200),
 (BASE+'/sw/trust.html','sw/trust.html',200),
 (BASE+'/ms/trust.html','ms/trust.html',200),
 (BASE+'/uz/trust.html','uz/trust.html',200),
 (BASE+'/kk/trust.html','kk/trust.html',200),
 (BASE+'/tk/trust.html','tk/trust.html',200),
 (BASE+'/ky/trust.html','ky/trust.html',200),
 (BASE+'/verification.json','verification.json',200),
 (BASE+'/ru/fortnite-news.html','ru/fortnite-news.html',200),
 (BASE+'/ru/genshin-impact-news.html','ru/genshin-impact-news.html',200),
 (BASE+'/ru/news-fortnite-2026-08-chapter-7-season-4-override.html','ru/news-fortnite-2026-08-chapter-7-season-4-override.html',200),
 (BASE+'/robots.txt','robots.txt',200),
 (BASE+'/sitemap.xml','sitemap.xml',200),
 (BASE+'/assets/calculators.js','assets/calculators.js',200),
 (BASE+'/gav-qa-nonexistent-page-20261201.html',None,404),
 ('http://gameaccountvalue.com/','index.html',200),
 ('https://www.gameaccountvalue.com/','index.html',200),
 ('https://iamalex-afk.github.io/game-account-value/','index.html',200)
]
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
opener=build_opener(NoRedirect())
def run(url,local,expected):
    current=url
    hops=[]
    for _ in range(6):
        u=urlsplit(current)
        if u.hostname not in HOSTS or u.scheme not in ('http','https') or u.username or u.password or u.port not in (None,80,443):
            raise ValueError('Redirect outside permitted public hosts')
        time.sleep(0.7)
        req=Request(current,headers={'User-Agent':'GAV-owner-QA/1.0 (public HTTP diagnostics)','Accept-Encoding':'identity'})
        try: response=opener.open(req,timeout=10)
        except HTTPError as e: response=e
        with response as r:
            status=r.code
            headers={k.lower():r.headers.get_all(k) for k in ('Location','Content-Type','X-Robots-Tag','Cache-Control','Age','Server','CF-Cache-Status','Content-Security-Policy','Strict-Transport-Security','X-Content-Type-Options','X-Frame-Options') if r.headers.get_all(k)}
            hops.append({'url':current,'status':status,'headers':headers})
            if status in (301,302,303,307,308) and r.headers.get('Location'):
                current=urljoin(current,r.headers['Location'])
                continue
            body=r.read(4*1024*1024+1)
            if len(body)>4*1024*1024: raise ValueError('body exceeds limit')
            out=dict(kind='http-probe',url=url,expected=expected,status=status,final_url=current,hops=hops,bytes=len(body),sha256=hashlib.sha256(body).hexdigest())
            if local:
                raw=Path(local).read_bytes()
                out['source_sha256']=hashlib.sha256(raw).hexdigest()
                out['matches_source_bytes']=body==raw
            if 'text/html' in r.headers.get('Content-Type','').lower():
                h=Head(body.decode('utf-8',errors='replace'))
                doc=Document(body.decode('utf-8',errors='replace'))
                out.update(canonical=h.canonical,robots=h.robots,meta_noindex=doc.noindex,refresh=h.refresh,hreflang=len(h.alternates))
                if local and local.endswith('.html'):
                    sh=Head(raw.decode('utf-8',errors='replace'))
                    sd=Document(raw.decode('utf-8',errors='replace'))
                    out['matches_source_meta']=(h.canonical==sh.canonical and h.robots==sh.robots and h.alternates==sh.alternates and h.refresh==sh.refresh and doc.noindex==sd.noindex)
            return out
    raise ValueError('Redirect limit exceeded')
rows=[]
for url,local,expected in URLS:
    try: row=run(url,local,expected)
    except Exception as e: row=dict(kind='http-probe',url=url,expected=expected,error=str(e))
    rows.append(row)
    print(json.dumps(row,ensure_ascii=True),flush=True)
print(json.dumps(dict(kind='http-summary',probes=len(rows),status_matches=sum(r.get('status')==r['expected'] for r in rows),errors=sum('error' in r for r in rows),byte_matches=sum(r.get('matches_source_bytes') is True for r in rows),byte_differences=sum(r.get('matches_source_bytes') is False for r in rows),meta_differences=sum(r.get('matches_source_meta') is False for r in rows)),ensure_ascii=True))

# A successful workflow must mean more than a diagnostic script exiting normally.
failures=[]
for row in rows:
    if 'error' in row or row.get('status') != row['expected'] or not row.get('final_url','').startswith(BASE+'/'):
        failures.append((row['url'],'HTTP status, final HTTPS origin or transport'))
    if row.get('matches_source_bytes') is False or row.get('matches_source_meta') is False:
        failures.append((row['url'],'deployed content differs from checkout'))
    if row.get('status')==200 and row.get('final_url','').endswith('/') and row.get('hops'):
        headers=row['hops'][-1]['headers']
        if not headers.get('strict-transport-security') or not any(v.lower()=='nosniff' for v in headers.get('x-content-type-options',[])) or not any(v.upper()=='DENY' for v in headers.get('x-frame-options',[])):
            failures.append((row['url'],'required homepage security headers'))
print(json.dumps({'kind':'http-assertions','failures':failures,'passed':not failures}))
if failures: raise SystemExit(1)
