"""Pull bounded public Portland listings for the static RC Nouns calendar."""
import datetime as dt
import json, re, time, sys, urllib.parse as url, urllib.request as req
from urllib.error import HTTPError
from urllib.robotparser import RobotFileParser
from pathlib import Path
from html.parser import HTMLParser
from html import unescape
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
PT = ZoneInfo('America/Los_Angeles')
BOT = 'RCNounsCalendar'
# Only public listings, no API keys, cookies, event submissions or visitor input.
SOURCES = {
 'Calagator': ('https://calagator.org/events.ics', None),
 'Luma': ('https://luma.com/portland', r'/[a-z0-9_-]{6,40}/?$'),
 'Meetup': ('https://www.meetup.com/portland-art-happy-hour-meetup/events/',r'/portland-art-happy-hour-meetup/events/\d+/?$'),
 'Portland Art Museum': ('https://portlandartmuseum.org/calendar/list/',r'/event/[^/]+/?$'),
 'SCRAP PDX': ('https://events.humanitix.com/host/scrap-pdx',r'/[^/]+/?$'),
 'Travel Portland': ('https://www.travelportland.com/events/',r'/event/[^/]+/?$'),
 'Portland.gov': ('https://www.portland.gov/events',r'/.*/events/2027/.*'),
 'Eventbrite': ('https://www.eventbrite.com/d/or--portland/events/',r'/e/[^/]+/?$')
}
RULES = {
 'hack':r'hackathon|game jam|hack day',
 'game':r'e-?sports|gaming league|gaming tournament',
 'lab':r'co-?creation|collaborative art|creative cod|makers? space|maker lab|art jam',
 'work':r'workshop|bookbind|art class|drawing class|screen print|printmaking|pottery|ceramics|collage|craft night',
 'network':r'founder|networking|artist meetup|design meetup|creative business|creative morning|portfolio review',
 'social':r'artist happy hour|art walk|drink .{1,3} draw|open mic|sketch night|open studio',
 'arts':r'\barts?\b|gallery|museum|design|exhibit|comic|zine|photograph|poetry|film|theat(er|re)|illustrat|mural|sculpt|animat|textile|dance|music|painting|makers? fair|makers? market'
}
HOSTS = {url.urlparse(x[0]).hostname for x in SOURCES.values()}
def public_link(link,host=None):
 try:
  p=url.urlsplit(link)
  if p.scheme!='https' or p.netloc not in HOSTS or (host and host!=p.netloc):return ''
  if re.search(r'[\s\\\x00-\x1f]',link):return ''
  return url.urlunsplit(('https',p.netloc,p.path,'',''))
 except Exception:return ''

class NoRedirect(req.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
opener=req.build_opener(NoRedirect)
robots, last = {}, {}
def get(link,reading_rules=False):
 host=url.urlsplit(link).netloc
 if not public_link(link,host):raise ValueError('unsupported origin')
 if not reading_rules and host not in robots:
  r=RobotFileParser()
  try:r.parse(get('https://'+host+'/robots.txt',True).splitlines())
  except HTTPError as ex:
   if ex.code!=404:raise
   r.parse([])
  robots[host]=r
 delay=1.5
 if not reading_rules:
  if not robots[host].can_fetch(BOT,link):raise PermissionError('robots')
  delay=max(delay,robots[host].crawl_delay(BOT) or 0)
  if delay>20:raise PermissionError('crawl delay')
 time.sleep(max(0,delay+last.get(host,0)-time.monotonic()))
 last[host]=time.monotonic()
 with opener.open(req.Request(link,headers={'User-Agent':BOT+'/1.0 (+https://rcnouns.com/calendar.html)'}),timeout=10) as response:
  data=response.read(3500001)
  if len(data)>3500000:raise ValueError('oversize')
  return data.decode('utf-8-sig','replace')

class Listings(HTMLParser):
 def __init__(self):
  super().__init__();self.blocks=[];self.links=[];self.ld=False
 def handle_starttag(self,tag,pairs):
  attrs=dict(pairs)
  if tag=='script':self.ld=attrs.get('type')=='application/ld+json'
  if tag=='a' and attrs.get('href'):self.links.append(attrs['href'])
 def handle_endtag(self,tag):
  if tag=='script':self.ld=False
 def handle_data(self,data):
  if self.ld:
   try:self.blocks.append(json.loads(data))
   except ValueError:pass
def walk(obj):
 if isinstance(obj,list):
  for x in obj:yield from walk(x)
 if isinstance(obj,dict):
  if 'Event' in str(obj.get('@type','')) and obj.get('startDate'):yield obj
  for key in ('@graph','itemListElement','item','mainEntity','event','subEvent'):
   if key in obj:yield from walk(obj[key])
def local_date(value,zone=PT):
 if not value:return None
 if 'T' not in value:return dt.date.fromisoformat(value)
 d=dt.datetime.fromisoformat(value)
 return (d if d.tzinfo else d.replace(tzinfo=zone)).astimezone(PT)
def record(source, title, place, link, start, finish=None, city='',region='',context=''):
 host=url.urlsplit(SOURCES[source][0]).netloc
 link=public_link(link,host)
 title=' '.join(unescape(title).split())[:135]
 place=' '.join(unescape(place).split())[:110]
 if not link or not title or not start or start.year!=2027 or (finish and finish<start):return
 if re.search(r'@|https?://|[<>]|[0-9]{3}[-. ][0-9]{3}[-. ][0-9]{4}|\b(cancelled|canceled|postponed|private|online only|virtual only)\b',title+' '+place,re.I):return
 if city and city.lower().strip()!='portland':return
 if region and region.lower().strip() not in ('or','oregon','us-or'):return
 loc=place+' '+city+' '+region
 if re.search(r'\b(?:Maine|ME|WA|Washington State|Vancouver|Hillsboro|Beaverton|Tigard)\b',loc,re.I):return
 if source not in ('Portland Art Museum','SCRAP PDX') and not re.search(r'\bPortland\b.{0,8}\b(OR|Oregon|97[12]\d\d)\b|\bPDX\b',loc,re.I):return
 tags=[k for k,expr in RULES.items() if re.search(expr,title+' '+context,re.I)]
 if not tags and source in ('Portland Art Museum','SCRAP PDX'):tags=['arts']
 if not tags:return
 event=dict(title=title,place=place or 'Portland, OR',start=start.isoformat()[:10],tags=tags,url=link,source=source,cast={'game':'sage','hack':'dark','lab':'glyph','social':'mask','work':'taylor'}.get(tags[0],'sage'))
 if isinstance(start,dt.datetime):event['time']=start.strftime('%H:%M')
 if finish:
  if finish.isoformat()[:10]>event['start']:event['end']=finish.isoformat()[:10]
  if isinstance(finish,dt.datetime) and 'time' in event:event['until']=finish.strftime('%H:%M')
 return event

def from_html(source,text,base,detail=False):
 parser=Listings();parser.feed(text);rows=[]
 for item in walk(parser.blocks):
  try:
   if re.search('cancel|postpone|onlineevent',str(item.get('eventStatus'))+str(item.get('eventAttendanceMode')),re.I):continue
   where=item.get('location',{})
   if isinstance(where,list):where=where[0]
   if isinstance(where,str):where={'name':where}
   address=where.get('address',{})
   if isinstance(address,str):address={'streetAddress':address}
   place=where.get('name') or address.get('streetAddress','')
   if not address.get('addressLocality') and address.get('streetAddress') and place!=address['streetAddress']:place+=' · '+address['streetAddress']
   link=item.get('url') or (base if detail else '')
   if not link:continue
   row=record(source,item['name'],place,url.urljoin(base,link),local_date(item['startDate']),local_date(item.get('endDate')),address.get('addressLocality',''),address.get('addressRegion',''),'')
   if row:rows.append(row)
  except (ValueError,TypeError,AttributeError,IndexError,KeyError):continue
 return rows,parser.links
def from_ics(source,text):
 if 'BEGIN:VCALENDAR' not in text:raise ValueError('Calendar unavailable')
 rows=[]
 for block in re.findall(r'BEGIN:VEVENT(.*?)END:VEVENT',re.sub(r'\r?\n[ \t]','',text),re.S):
  fields={};zones={}
  try:
   for line in block.splitlines():
    left,_,value=line.partition(':');key=left.split(';')[0]
    fields[key]=value.replace(r'\,',',').replace(r'\n',' ')
    tz=re.search('TZID=([^;]+)',left)
    if tz:zones[key]=ZoneInfo(tz[1].strip('"'))
   if fields.get('STATUS')=='CANCELLED' or fields.get('CLASS','PUBLIC')!='PUBLIC':continue
   start=local_date(fields['DTSTART'],zones.get('DTSTART',PT));end=local_date(fields.get('DTEND'),zones.get('DTEND',PT))
   if end and type(end) is dt.date:end-=dt.timedelta(days=1)
   link=fields.get('URL','').replace('http://calagator.org/','https://calagator.org/')
   if not public_link(link,'calagator.org'):
    ident=re.search(r'calagator.org/events/(\d+)',block)
    if not ident:continue
    link='https://calagator.org/events/'+ident[1]
   row=record(source,fields['SUMMARY'],fields.get('LOCATION',''),link,start,end,context=fields.get('CATEGORIES',''))
   if row:rows.append(row)
  except (KeyError,TypeError,ValueError):continue
 return rows
def pull(source):
 start,pattern=SOURCES[source];text=get(start)
 if not pattern:return from_ics(source,text)
 rows,links=from_html(source,text,start);seen={e['url'] for e in rows}
 for raw in links:
  link=public_link(url.urljoin(start,raw),url.urlsplit(start).netloc)
  if not link or link==start or link in seen or not re.fullmatch(pattern,url.urlsplit(link).path,re.I):continue
  if len(seen)>=12:break
  seen.add(link)
  try:rows.extend(from_html(source,get(link),link,True)[0])
  except (HTTPError,PermissionError):break
  except Exception:continue
 return rows
def merge(rows):
 seen=set();out=[]
 for row in sorted(rows,key=lambda r:(r['start'],r.get('time',''),r['title'])):
  key=row['start']+re.sub('[^a-z0-9]','',row['title'].lower())
  alt=row['start']+row['url']
  if alt not in seen and key not in seen:out.append(row);seen.update([key,alt])
 return out
def main():
 dest=ROOT/'city-events.json'
 old=json.loads(dest.read_text());rows=[]
 for source in SOURCES:
  try:
   got=pull(source);print(source,len(got),'matching listings')
   rows.extend(got)
  except Exception as exc:
   print(source,type(exc).__name__,'retaining prior listings',file=sys.stderr)
   rows.extend(r for r in old if r.get('source')==source)
 rows=merge(rows)
 if not rows:
  print('No usable records. Keeping existing file.');return
 tmp=dest.with_suffix('.tmp');tmp.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n');tmp.replace(dest)
if __name__=='__main__':main()
