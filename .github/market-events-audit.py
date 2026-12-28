"""Validate manually reviewed event evidence. No external access or price changes."""
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
def require(ok, message):
    if not ok:
        raise ValueError(message)
doc=json.loads(Path('data/market-events.json').read_text(encoding='utf-8'))
require(doc['schema_version']==1 and doc['price_basis']=='not price observations','schema and price basis')
seen=set()
for e in doc['events']:
    key=e['id']
    require(bool(re.fullmatch(r'[a-z0-9-]+',key)) and key not in seen,'duplicate or invalid event ID')
    seen.add(key)
    published,start,checked=(date.fromisoformat(e[k]) for k in ('announcement_date','event_start','checked_date'))
    require(published<=checked and published<=start,key+': chronology')
    if e['event_end'] is not None:
        require(start<=date.fromisoformat(e['event_end']),key+': end date')
    u=urlsplit(e['source_url'])
    require(u.scheme=='https' and u.netloc=='www.fortnite.com' and bool(re.fullmatch(r'/news/[a-z0-9-]+',u.path)) and u.query in ('','lang=en-US') and not u.fragment,key+': unapproved source')
    require(e['game']=='Fortnite' and e['status']=='announced',key+': unsupported event type')
    require(e['observed_price_effect'] is None and type(e['matched_market_sample_size']) is int and e['matched_market_sample_size']==0 and e['calculator_adjusted'] is False,key+': unsupported market claim')
    require(all(isinstance(e[k],str) and e[k].strip() for k in ('fact','potential_mechanism')),key+': missing explanation')
    a=urlsplit(e['analysis_url'])
    require(a.scheme=='https' and a.netloc=='gameaccountvalue.com' and a.path=='/fortnite.html' and bool(re.fullmatch(r'[a-z0-9-]+',a.fragment)),key+': analysis URL')
    html=Path('fortnite.html').read_text(encoding='utf-8')
    require('id="'+a.fragment+'"' in html and 'href="'+e['source_url']+'"' in html,key+': missing visible source or analysis anchor')
require(bool(seen),'no events')
print(json.dumps(dict(kind='market-events-audit',events=len(seen),unmeasured_price_effects=len(seen),errors=0)))


# Require every existing language page to expose the same reviewed events.
from html.parser import HTMLParser
import xml.etree.ElementTree as ET

class EventPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.language = None
        self.canonical = []
        self.alternates = {}
        self.ids = []
        self.links = []
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='html':
            self.language=a.get('lang')
        if tag=='link' and a.get('rel')=='canonical':
            self.canonical.append(a.get('href'))
        if tag=='link' and a.get('rel')=='alternate' and 'hreflang' in a:
            self.alternates[a['hreflang']]=a.get('href')
        if 'id' in a:
            self.ids.append(a['id'])
        if tag=='a' and 'href' in a:
            self.links.append(a['href'])

languages='en ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split()
def page_url(lang):
    return 'https://gameaccountvalue.com/'+('' if lang=='en' else lang+'/')+'fortnite.html'
# Pages marked noindex are published for readers only: no hreflang, no sitemap entry.
def is_open(lang):
    text=Path('fortnite.html' if lang=='en' else lang+'/fortnite.html').read_text(encoding='utf-8')
    return not re.search(r'<meta name="robots" content="noindex',text)
open_languages=[lang for lang in languages if is_open(lang)]
require('en' in open_languages,'fortnite.html: English page must stay open')
cluster={lang:page_url(lang) for lang in open_languages}
cluster['x-default']=page_url('en')
def sitemap_date(path,url):
    ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
    nodes=[e for e in ET.parse(path).findall('s:url',ns) if e.findtext('s:loc',namespaces=ns)==url]
    require(len(nodes)==1,str(path)+': missing or duplicate URL '+url)
    return nodes[0].findtext('s:lastmod',namespaces=ns)

for lang in languages:
    path=Path('fortnite.html' if lang=='en' else lang+'/fortnite.html')
    text=path.read_text(encoding='utf-8')
    p=EventPage()
    p.feed(text)
    require(p.language==lang,str(path)+': language')
    require(p.canonical==[page_url(lang)],str(path)+': canonical')
    require(p.alternates==(cluster if lang in open_languages else {}),str(path)+': hreflang')
    require(p.ids.count('market-impact')==1 and p.ids.count('event-reward-impact')==1,str(path)+': event anchors')
    require('#market-impact' in p.links and './fortnite-news.html' in p.links,str(path)+': navigation')
    require(('./' if lang=='en' else '../')+'data/market-events.json' in p.links,str(path)+': event data link')
    for e in doc['events']:
        require(e['source_url'] in p.links,str(path)+': missing official event source')
    revisions=re.findall(r'"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"',text)
    require(len(revisions)==1,str(path)+': dateModified')
    modified=date.fromisoformat(revisions[0])
    require(modified>=max(date.fromisoformat(e['checked_date']) for e in doc['events']),str(path)+': outdated revision')
    if lang not in open_languages:
        for f in ('sitemap.xml','sitemaps/sitemap-'+lang+'.xml'):
            require(page_url(lang)+'<' not in Path(f).read_text(encoding='utf-8'),str(path)+': noindex page in '+f)
        continue
    require(sitemap_date('sitemap.xml',page_url(lang))==revisions[0],str(path)+': main sitemap date')
    require(sitemap_date('sitemaps/sitemap-'+lang+'.xml',page_url(lang))==revisions[0],str(path)+': language sitemap date')
print(json.dumps(dict(kind='market-event-localization',languages=len(languages),events=len(seen),errors=0)))
