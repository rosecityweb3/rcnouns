'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const el=(tag,cls='',s='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=s;return x};
 const cats={
 work:['Workshops','#ff9a63','M4 16 16 4q4-3 4 2L9 18M3 21Q3 12 8 17T3 21Z'],
 inhouse:['In-house events','#ffcf62','M2 11 12 3 22 11M5 10v11h14V10M10 21v-7h4v7'],
 network:['Networking','#74e8d2','M9 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 15l3-6m4 0 3 6M8 18h8'],
 social:['Social gatherings','#ff96c3','M3 4h18v13H11l-6 4v-4H3zM7 9h.1m5 0h.1m5 0h.1M9 13q3 2 6 0'],
 lab:['Co-creation labs','#c398ff','M9 3h6M10 3v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M8 14q3-2 8 1'],
 hack:['Hackathons','#a6e984','M7 6l-5 6 5 6m10-12 5 6-5 6M14 4 10 20'],
 game:['Esports league','#7ccaff','M2 17 4 8q1-4 5-2h6q4-2 5 2l2 9q0 4-6-1H8q-6 5-6 1M6 11h4m-2-2v4m7-1h.1m2-2h.1'],
 arts:['Arts & culture','#ffc6a3','M12 2q1 9 10 10-9 1-10 10Q11 13 2 12 11 11 12 2Z']
 };
 const now=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'});
 let month=now.startsWith('2027-')?Number(now.slice(5,7))-1:0,day='',scope='all',filter='';
 const date=(m,d)=>new Date(2027,m,d,12), stamp=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const when=(s,opt={month:'short',day:'numeric'})=>new Date(s+'T12:00:00').toLocaleDateString('en-US',opt);
 const full=m=>date(m,1).toLocaleString('en-US',{month:'long'});
 const wall=t=>new Date('2027-01-01T'+t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
 let entries=window.rcPicks;
 const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
 function choose(m){month=m;day='';render()}
 for(const [key,[label,color,path]] of Object.entries(cats)){
   const b=el('button');b.dataset.cat=key;b.style.setProperty('--tint',color);
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';b.append(label);
   b.onclick=()=>{filter=filter===key?'':key;day='';if(key==='inhouse')scope='rc';else if(scope==='rc')scope='all';render()};$('categories').append(b)
 }
 for(const b of $('scope').children)b.onclick=()=>{scope=b.dataset.scope;day=filter='';render()};
 for(let m=0;m<12;m++){const b=el('button','',full(m).slice(0,3));b.onclick=()=>choose(m);$('monthStrip').append(b)}
 for(const d of ['Su','Mo','Tu','We','Th','Fr','Sa'])$('week').append(el('span','',d));
 $('prevMonth').onclick=()=>choose(month-1);$('nextMonth').onclick=()=>choose(month+1);
 $('reset').onclick=()=>{scope='all';filter=day='';render()};
 function portrait(id){
  const c=window.rcCast[id]||window.rcCast.taylor, frame=el('div','cast'),rig=el('div','rig'),img=el('img');
  frame.style.backgroundColor=c.mat;rig.style.transformOrigin=c.pivot.join('% ')+'%';rig.style.setProperty('--tilt',c.tilt+'deg');
  img.src=c.file;img.loading='lazy';img.alt=c.name+' by '+c.by;
  const shine=el('i','','✦');shine.style.left=c.lens[0]+'%';shine.style.top=c.lens[1]+'%';shine.setAttribute('aria-hidden','true');
  rig.append(img,shine);frame.append(rig);return frame
 }
 function calendarFile(e){
  const ymd=s=>s.replaceAll('-',''), clean=s=>s.replace(/[\\,;]/g,'\\$&').replace(/[\r\n]+/g,' ');
  const next=new Date((e.end||e.start)+'T12:00:00');next.setDate(next.getDate()+1);
  const dt=(s,t)=>';TZID=America/Los_Angeles:'+ymd(s)+'T'+t.replace(':','')+'00';
  const link=new URL(e.url,location.href);if(e.scope==='rc')link.href='https://rcnouns.com/contest.html';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RCNouns//Portland 2027//EN','BEGIN:VTIMEZONE','TZID:America/Los_Angeles','BEGIN:DAYLIGHT','DTSTART:20070311T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU','TZOFFSETFROM:-0800','TZOFFSETTO:-0700','END:DAYLIGHT','BEGIN:STANDARD','DTSTART:20071104T020000','RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU','TZOFFSETFROM:-0700','TZOFFSETTO:-0800','END:STANDARD','END:VTIMEZONE','BEGIN:VEVENT',
   'UID:'+ymd(e.start)+'-'+encodeURIComponent(e.title)+'@rcnouns.com','DTSTAMP:'+new Date().toISOString().replaceAll(/[-:]/g,'').slice(0,15)+'Z',
   'DTSTART'+(e.time?dt(e.start,e.time):';VALUE=DATE:'+ymd(e.start))];
  if(!e.time)lines.push('DTEND;VALUE=DATE:'+ymd(stamp(next)));else if(e.until)lines.push('DTEND'+dt(e.end||e.start,e.until));
  lines.push('SUMMARY:'+clean(e.title),'LOCATION:'+clean(e.place),'URL:'+link.href,'END:VEVENT','END:VCALENDAR','');
  const fold=line=>{let out='',n=0;for(const c of line){const size=new TextEncoder().encode(c).length;if(n+size>75){out+='\r\n ';n=1}out+=c;n+=size}return out};
  const a=el('a');a.download='RCNouns-'+e.start+'.ics';a.href=URL.createObjectURL(new Blob([lines.map(fold).join('\r\n')],{type:'text/calendar'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function card(e){
   const own=e.scope==='rc', row=el('article','eventCard'+(own?' local':'')), info=el('div','eventBody');
   const dates=when(e.start)+(e.end&&e.end!==e.start?' – '+when(e.end):'')+(e.time?' · '+wall(e.time)+(e.until?' – '+wall(e.until):''):'');
   const top=el('div','eventTop');top.append(el('span',own?'brandName':'',own?'RCNouns':'Citywide'),el('span','',dates));
   const link=el('a','',own?'How to enter':'Event details');link.href=e.url;if(!own){link.target='_blank';link.rel='noopener noreferrer'}
   const save=el('button','','+ Calendar');save.onclick=()=>calendarFile(e);save.setAttribute('aria-label','Save '+e.title+' as a calendar file');
   const act=el('div','eventActions');act.append(link,save);
   const meta=el('div','eventMeta');meta.append(el('span','',cats[e.tags[0]][0]),el('span','',e.place));
   info.append(top,el('h3','',e.title),meta,el('p','',e.body||'Check the organizer’s listing for program details and registration.'),act);
   const side=el('div','eventVisual');side.append(portrait(e.cast),el('small','',window.rcCast[e.cast]?.by||'RCNouns'));row.append(side,info);return row
 }
 function render(focus){
   const first=stamp(date(month,1)),last=stamp(date(month+1,0));
   $('monthLabel').textContent=full(month)+' 2027';$('prevMonth').disabled=!month;$('nextMonth').disabled=month===11;
   [...$('monthStrip').children].forEach((b,i)=>press(b,i===month));
   for(const b of $('categories').children)press(b,b.dataset.cat===filter);
   for(const b of $('scope').children)press(b,b.dataset.scope===scope);
   const pool=entries.filter(e=>(scope==='all'||(e.scope||'city')===scope)&&(!filter||e.tags.includes(filter)));
   const matches=pool.filter(e=>e.start<=last&&(e.end||e.start)>=first);
   const on=s=>matches.filter(e=>s>=e.start&&s<=(e.end||e.start));
   const dates=$('dates');dates.replaceChildren();
   for(let d=1;d<=date(month+1,0).getDate();d++){
     const s=stamp(date(month,d)),events=on(s),b=el('button','',d);b.dataset.date=s;
     if(d===1)b.style.gridColumnStart=date(month,1).getDay()+1;
     if(s===now)b.setAttribute('aria-current','date');
     const dots=el('span','dots');for(const ev of events.slice(0,4))dots.append(el('i',ev.scope||'city'));b.append(dots);
     b.setAttribute('aria-label',full(month)+' '+d+', '+events.length+' event'+(events.length===1?'':'s'));press(b,day===s);
     b.onclick=()=>{day=day===s?'':s;render(s)};dates.append(b)
   }
   if(focus)dates.querySelector('[data-date="'+focus+'"]')?.focus({preventScroll:true});
   const shown=(day?on(day):matches).sort((a,b)=>Number(b.scope==='rc')-Number(a.scope==='rc')|| (a.start+(a.time||'')).localeCompare(b.start+(b.time||'')));
   $('listing').textContent=(day?when(day):full(month))+' · '+shown.length+(shown.length===1?' event':' events');
   $('reset').disabled=!day&&!filter&&scope==='all';
   const out=$('results');out.replaceChildren(...shown.map(card));
   if(!shown.length){
    const msg=el('div','empty');msg.append(el('h3','','No listings yet'),el('p','',filter==='work'?'RCNouns workshops begin in 2028. Look for Portland workshops in the citywide listings.':'Try another month or browse all categories.'));
    const next=pool.map(e=>e.start).sort().find(s=>s>(day||last))||pool.map(e=>e.start).sort()[0];
    const jump=el('button','',next?'Show '+when(next)+'':'See all January events');
    jump.onclick=()=>{if(!next){scope='all';filter=''}choose(next?Number(next.slice(5,7))-1:0)};msg.append(jump);out.append(msg)
   }
 }
 render();
 if(location.protocol!=='file:')fetch('city-events.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
   const key=e=>e.start+e.title.toLowerCase().replace(/[^a-z0-9]/g,'');
   const used=new Set(entries.flatMap(e=>[key(e),e.url+e.start]));
   for(const e of data){
    if(!e.start?.startsWith('2027-')||!e.title||!e.url?.startsWith('https://')||!e.tags?.length||!e.tags.every(t=>Object.hasOwn(cats,t)&&t!=='inhouse')||used.has(key(e))||used.has(e.url+e.start))continue;
    entries.push({...e,scope:'city'});used.add(key(e));used.add(e.url+e.start)
   }
   if(data.length)render()
 }).catch(()=>{ /* Editorial listings work independently. */ });
})();
