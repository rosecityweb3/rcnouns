(() => {
  'use strict';
  const by=id=>document.getElementById(id);
  const timeZone='America/Los_Angeles';
  const display=new Intl.DateTimeFormat('en-US',{timeZone,weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  const watch=new Intl.DateTimeFormat('en-US',{timeZone,hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  const releases=(window.SauviIssues||[]).filter(r=>Number.isFinite(Date.parse(r.date))).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  if(!releases.length)return;
  const pad=n=>String(n).padStart(2,'0');
  const digits=by('countdown').querySelectorAll('b');
  const prologue={label:'The first clue',story:by('miniStory').textContent,prompt:by('challenge').textContent,file:'hall-still.webp'};
  const book=[prologue,...releases];
  let active=0,upcoming=-1,downloadUrl='',calendarUrl='',back=false,drawing=0;
  function plan(index,now){
    const current=releases[index],calendar=by('saveDate');
    calendar.hidden=by('countdown').hidden=!current;
    if(calendarUrl)URL.revokeObjectURL(calendarUrl);
    by('nextLabel').textContent=current?'Next episode · Issue '+pad(index+1):"From the Hall of Fame";
    by('nextTime').textContent=current?display.format(new Date(current.date))+' · Portland':'Watch for the next date from @RCNouns.';
    by('rhythm').textContent=current?'First Saturday of the month at 10 a.m. Pacific. Come back for a new story and a collector card to keep.':'All the collector cards are open. Revisit your favorite clues below.';
    if(current){
      const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
      const start=Date.parse(current.date);
      const cal=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RC Nouns//Noggle Adventure//EN','BEGIN:VEVENT',
      'UID:sauvi-2027-'+pad(index+1)+'@rcnouns.com','DTSTAMP:'+utc(now),'DTSTART:'+utc(start),'DTEND:'+utc(start+1800000),
      'SUMMARY:Sauvi’s Noggle Adventure · Issue '+pad(index+1),'STATUS:CONFIRMED','DESCRIPTION:Issue day and collector card at RCNouns.com',
      'URL:https://rcnouns.com/adventure.html#nexus','END:VEVENT','END:VCALENDAR',''].join('\r\n');
      calendarUrl=URL.createObjectURL(new Blob([cal],{type:'text/calendar;charset=utf-8'}));
      calendar.href=calendarUrl;calendar.download='Sauvi-'+pad(index+1)+'.ics';
    }
    const film=by('latestFilm');
    film.hidden=true;
    for(let i=index-1;i>=0;i--){
      const url=releases[i].video;
      if(!url||!/^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|rcnouns\.com)\//i.test(url))continue;
      film.href=url;film.hidden=false;film.textContent='Watch episode '+pad(i+1)+' →';
      by('airStatus').textContent='Episode '+pad(i+1)+' is ready to watch.';
      const a=document.querySelector('[data-out="youtube"]');a.href=url;a.textContent='Watch episode '+pad(i+1)+' ↗';
      break;
    }
    const sel=by('issueSelect');
    sel.replaceChildren();
    for(let k=index;k>=0;k--)sel.add(new Option('No. '+pad(k)+' · '+book[k].label,String(k)));
    by('pastIssues').hidden=index===0;
    if(!by('cardEnvelope').open||active>index)choose(index);
    else sel.value=String(active)
  }
  function tick(){
    const now=Date.now();
    let i=releases.findIndex(r=>Date.parse(r.date)>now);
    if(i===-1)i=releases.length;
    if(i!==upcoming){plan(i,now);upcoming=i}
    const time='PDX · '+watch.format(now);
    if(by('portlandTime').textContent!==time)by('portlandTime').textContent=time;
    if(!releases[i])return;
    const s=Math.ceil((Date.parse(releases[i].date)-now)/1000);
    [Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].forEach((n,j)=>{
      if(digits[j].textContent!==pad(n))digits[j].textContent=pad(n)
    })
  }
  function choose(i){
    active=i;
    const item=book[i];
    by('issueTag').textContent='No. '+pad(i);
    by('shelfTitle').textContent=item.label+'.';
    if(i===0)by('shelfTitle').innerHTML='The first <em>clue.</em>';
    by('miniStory').textContent=item.story;by('challenge').textContent=item.prompt;
    const art=document.querySelector('.issueArt img');
    if(i){
      art.src=item.file;art.alt=item.portrait?'Sauvi · '+item.label:item.label+' Noggles by Giddy';
      art.style.cssText='object-fit:contain;background:#ebd7ff;aspect-ratio:5/4';
    }else{
      art.src=prologue.file;art.alt='Sauvi looking up at the golden RoseVine frames in the Hall of Fame';art.style.cssText=''
    }
    by('openCard').hidden=false;
  }
  by('issueSelect').onchange=e=>choose(Number(e.target.value));
  const paper=by('collectible'),ctx=paper.getContext('2d'),modal=by('cardEnvelope');
  async function drawCard(){
    const id=++drawing,item=book[active],side=back?'back':'front';
    const save=by('getCard');save.hidden=true;
    by('flipCard').textContent=back?'See front':'Flip card';
    by('cardMsg').textContent='Opening your card…';
    by('envelopeTitle').textContent='Collector card · '+pad(active);
    paper.setAttribute('aria-label',item.label+'. '+(back?item.story+' '+item.prompt:'Collector card artwork'));
    const img=new Image();img.src=item.file;
    try{
      await Promise.all([img.decode(),document.fonts.ready]);
      if(id!==drawing)return;
      const gold='#ffda81',cream='#fff0d5',ink='#190f2c',orange='#ff7935';
      const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
      function type(text,x,y,font,color){
        ctx.font=font;ctx.fillStyle=color;ctx.fillText(text,x,y,770)
      }
      function block(text,y,font,col){
        ctx.font=font;let line='';
        for(const w of text.split(' ')){
          if(ctx.measureText(line+w).width>720){type(line,88,y,font,col);y+=54;line=''}
          line+=w+' ';
        }
        type(line,88,y,font,col);return y+54
      }
      rect(0,0,900,1260,gold);rect(12,12,876,1236,ink);rect(26,26,848,1208,back?cream:ink);
      if(!back){
        for(let n=0;n<660;n++)rect(38+n*283%823,38+n*n*19%1181,3,3,n%7?'#543b76':'#fbdaaa');
      }
      rect(52,52,796,72,back?ink:gold);
      type('RC NOUNS     ✦     PORTLAND, OR',78,100,'700 30px Body',back?cream:ink);
      type('NO. '+pad(active),700,100,'700 31px Body',back?gold:ink);
      if(!back){
        type('SAUVI’S',62,261,'italic 700 148px Display',orange);
        type('NOGGLE ADVENTURE',62,364,'700 103px Display',cream);
        rect(59,415,782,453,gold);
        if(active){
          rect(66,422,768,439,item.portrait?'#271b43':'#ead9ff');
          const [x,y,w,h]=item.crop,scale=Math.min(695/w,396/h);
          ctx.drawImage(img,x,y,w,h,450-w*scale/2,642-h*scale/2,w*scale,h*scale);
        }else ctx.drawImage(img,66,422,768,439);
        type(item.label.toUpperCase(),60,1005,'italic 700 128px Display',gold);
        type(item.portrait?'SAUVI   ·   PORTLAND, OR':active?'NOGGLES BY GIDDY':'HALL OF FAME   ·   AFTER HOURS',64,1078,'700 37px Body',cream)
      }else{
        type('FIELD NOTES',80,260,'italic 700 114px Display',ink);
        const end=block(item.story,362,'400 42px Body',ink);
        rect(87,end+8,725,6,orange);
        type('YOUR TURN',84,end+108,'italic 700 74px Display','#943615');
        block(item.prompt,end+186,'700 39px Body',ink)
      }
      rect(57,1136,786,68,orange);
      type('RCNOUNS.COM',82,1184,'700 36px Body',ink);
      type('⌐◨-◨',670,1184,'700 43px sans-serif',ink);
      paper.toBlob(blob=>{
        if(!blob||id!==drawing)return;
        if(downloadUrl)URL.revokeObjectURL(downloadUrl);
        save.href=downloadUrl=URL.createObjectURL(blob);
        save.download='RCNouns-Sauvi-'+pad(active)+'-'+side+'.png';
        save.textContent='Save '+side;save.hidden=false;
        by('cardMsg').textContent='Free to collect. No wallet needed.';
      },'image/png')
    }catch(e){by('cardMsg').textContent='Card art unavailable. Close and try again.'}
  }
  by('openCard').onclick=()=>{back=false;modal.showModal();drawCard()};
  by('flipCard').onclick=()=>{back=!back;drawCard()};
  modal.onclose=()=>{drawing++;if(downloadUrl)URL.revokeObjectURL(downloadUrl)};
  tick();setInterval(tick,1000);
  window.addEventListener('pageshow',tick);document.addEventListener('visibilitychange',tick);
})();
