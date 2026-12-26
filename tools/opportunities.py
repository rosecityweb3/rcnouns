"""Import only public listing metadata. No accounts, visitor requests or wallet connections."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from html import unescape
from urllib.request import build_opener, HTTPRedirectHandler, Request
import json, re, sys

PT = ZoneInfo('America/Los_Angeles')
SOURCES = {
    'Gnars DAO': 'https://www.gnars.com/community/bounties',
    'POIDH': 'https://poidh.xyz/?sort=date',
    'RACC': 'https://racc.org/resources/listings/opportunity/calls-for-artists/'
}
NETWORKS = {'8453':'base', '42161':'arbitrum', '1':'mainnet', '666666666':'degen'}
# When a board still says Open during voting, honor the submission deadline.
CUTOFFS = {
    'https://www.gnars.com/community/bounties/sopa/9':'2026-12-26T00:00:00Z',
    'https://poidh.xyz/base/bounty/1609':'2026-12-30T23:59:00Z',
    'https://poidh.xyz/base/bounty/1635':'2026-12-31T18:00:00Z',
    'https://poidh.xyz/base/bounty/1629':'2026-12-30T23:59:00Z',
    'https://poidh.xyz/base/bounty/1625':'2026-12-31T23:59:00Z',
    'https://poidh.xyz/base/bounty/1621':'2026-12-31T23:59:00Z'
}

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def download(url, mime):
    request = Request(url, headers={'User-Agent':'RCNounsOpportunities/1.0 (+https://rcnouns.com/opportunities.html)'})
    with build_opener(NoRedirect).open(request,timeout=9) as response:
        data = response.read(2500001)
        if len(data)>2500000 or response.headers.get_content_type() != mime:
            raise ValueError('Unexpected source format')
        return data.decode('utf-8',errors='replace')

def get(name):
    return download(SOURCES[name], 'text/html')

def details(url):
    if not re.fullmatch(r'https://poidh\.xyz/(?:base|mainnet|arbitrum|degen)/bounty/[0-9]{1,12}',url):
        raise ValueError('Unexpected bounty URL')
    return json.loads(download(url+'/data','application/json'))

def plain(s):
    return ' '.join(unescape(re.sub(r'<[^>]*>', ' ', s)).split())

def field(pattern,s):
    m = re.search(pattern,s,re.I|re.S)
    return plain(m[1]) if m else ''

def title_ok(title):
    return 3 <= len(title) <= 155 and not re.search(r'[<>@]|https?:|www\.|[\u202a-\u202e\u2066-\u2069]|seed phrase|private key|airdrop|nsfw',title,re.I)

def discipline(title,body):
    # Require an explicit creative brief, rather than a generic request for proof.
    if re.search(r'\b(invest|build a social feed|test|software|bot|playtest|agent|agents|developer|smart contract|onboarding)\b',title,re.I):
        return ''
    if re.search(r'\b(poll|survey|build a web app|transaction receipt|account balance)\b',body,re.I):
        return ''
    for regex,label in [
        (r'logo|illustrat\w*|poster|packaging|design|graphic|3d art','Design'),
        (r'photograph one|(?:take|one|original|your|share|a) (?:a )?(?:photograph|photo)\b|photography|photo challenge','Photography'),
        (r'draw(?:ing)?|sketch|meme|artwork|painting|pixel art|art contest|sculpture|mural|graffiti|art','Visual art'),
        (r'music|song|remix|beats?|soundtrack|produce a track','Music'),
        (r'short film|animation|animate|edit a video|music video|film contest','Film'),
        (r'poetry|poem|short story|zine','Writing')]:
        if re.search(r'\b(?:'+regex+r')\b',title+' '+body[:1100],re.I):
            return label
    return ''

def parse(name,html,now):
    rows=[]
    if name=='RACC':
        articles=re.findall(r'<article\b.*?</article>',html,re.S)
        if not articles:raise ValueError('No articles')
        for card in articles[:30]:
            url=field(r'<h2[^>]*>\s*<a[^>]+href="(https://racc\.org/resources/listings/[a-zA-Z0-9_-]+/)"',card)
            title=field(r'<h2[^>]*>(.*?)</h2>',card)
            deadline=field(r'<span>Deadline:</span>(.*?)</p>',card)
            medium=field(r'<a href="https://racc.org/resources/listings/discipline/[^"]+"[^>]*>(.*?)</a>',card)
            try:
                due=datetime.strptime(deadline,'%B %d, %Y').date()
            except ValueError:continue
            if not url or not title_ok(title) or due < now.astimezone(PT).date():continue
            rows.append(dict(source=name,title=title,kind='call',url=url,medium=medium[:35] or 'Open call',date=due.isoformat()))
        return rows

    if name=='Gnars DAO':
        cards=html.split('data-slot="card"')[1:]
    else:
        cards=re.findall(r'<a\b[^>]+href="/(?:base|mainnet|arbitrum|degen)/bounty/\d+"[^>]*>.*?</a>',html,re.S)
    found=0
    for card in cards[:80]:
        title=field(r'<h3\b[^>]*>(.*?)</h3>',card)
        if not title:continue
        source=name
        if name=='Gnars DAO':
            path=field(r'href="(/community/bounties/(?:sopa|\d+)/\d+)"',card)
            if not path or not re.search(r'>\s*Open\s*<',card.split('<h3')[0]):continue
            net,idx=path.split('/')[-2:]
            if net=='sopa':url='https://www.gnars.com'+path
            elif net in NETWORKS:
                url=f'https://poidh.xyz/{NETWORKS[net]}/bounty/{idx}'
                source='POIDH'
            else:continue
        else:
            path=field(r'href="(/(?:base|mainnet|arbitrum|degen)/bounty/\d+)"',card)
            if not path:continue
            url='https://poidh.xyz'+path
        found+=1
        body=field(r'<p\b[^>]*>(.*?)</p>',card)
        medium=discipline(title,body)
        if not medium or not title_ok(title):continue
        cutoff=CUTOFFS.get(url,'')
        if cutoff and now>=datetime.fromisoformat(cutoff.replace('Z','+00:00')):continue
        reward=re.search(r'\b(\d{1,7}(?:\.\d{1,10})?)\s+(ETH|USDC)\b',plain(card.split('</p>')[-1])[:200],re.I)
        rows.append(dict(source=source,title=title,kind='bounty',url=url,medium=medium,
                         deadline=cutoff,reward=reward[1]+' '+reward[2].upper() if reward else ''))
    if not found:raise ValueError('Board unavailable')
    return rows

def verify(result, extra, lookup, now):
    # Recent artwork sometimes points to an older brief still taking entries.
    # Only include those extra links after verifying the original claim status.
    rows={r['url']:r for s in result.values() for r in s['items'] if r['source']=='POIDH'}
    candidates=list(dict.fromkeys([*rows,*extra]))[:12]
    def inspect(url):
        try:
            info=lookup(url)
            if info.get('url')!=url or 'acceptingClaims' not in info:return None
            if info['acceptingClaims'] is not True or info.get('isCanceled') or info.get('isVoting'):
                return False
            title=plain(info['title'])
            medium=discipline(title,plain(info['description']))
            if not title_ok(title) or not medium:return False
            deadline=CUTOFFS.get(url,'')
            if deadline and now>=datetime.fromisoformat(deadline.replace('Z','+00:00')):return False
            if url in rows:return None
            row=dict(source='POIDH',title=title,kind='bounty',url=url,medium=medium,deadline=deadline)
            if url=='https://poidh.xyz/base/bounty/1587':
                row['date']='2026-12-30'
                if now.astimezone(PT).date().isoformat()>row['date']:return False
            if info.get('currency')=='eth' and str(info['amount']).isdigit():
                amount=int(info['amount'])
                row['reward']=(str(amount//10**18)+'.'+str(amount%10**18).zfill(18)).rstrip('0').rstrip('.')+' ETH'
            return row
        except Exception:
            # Keep board metadata when a detail endpoint is unavailable.
            return None
    with ThreadPoolExecutor(max_workers=4) as pool:
        results=dict(zip(candidates,pool.map(inspect,candidates)))
    for group in result.values():
        group['items']=[row for row in group['items'] if results.get(row['url']) is not False]
    result['POIDH']['items'].extend(r for r in results.values() if r)

def refresh(snapshot, fetch=get, now=None, lookup=details):
    now=now or datetime.now(timezone.utc)
    extra=[]
    def update(name):
        try:
            html=fetch(name)
            items=parse(name,html,now)
            if name=='POIDH':
                links=re.findall(r'aria-label="view bounty: ([^"]{3,160})" href="(/(?:base|arbitrum|mainnet|degen)/bounty/[0-9]{1,12})"',html)
                extra.extend('https://poidh.xyz'+path for title,path in links if discipline(plain(title),''))
            print('Artist board',name,len(items),'matching listings')
            return name,dict(checked=now.isoformat(timespec='seconds'),items=items)
        except Exception as exc:
            print(name,type(exc).__name__,'using dated fallback',file=sys.stderr)
            return name,dict(snapshot.get(name,dict(checked=None,items=[])))
    with ThreadPoolExecutor(max_workers=3) as pool:
        result=dict(pool.map(update,SOURCES))
    verify(result,extra,lookup,now)
    return result

if __name__=='__main__':
    dest=Path(__file__).resolve().parents[1]/'opportunities.json'
    result=refresh(json.loads(dest.read_text()) if dest.exists() else {})
    dest.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
