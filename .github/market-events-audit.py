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
