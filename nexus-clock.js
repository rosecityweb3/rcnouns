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
      const cal=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RCNouns//Noggle Adventure//EN','BEGIN:VEVENT',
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
    if(!by('cardEnvelope').open||active>index){choose(index);sel.value=String(index)}
    else sel.value=String(active)
  }
  function tick(){
    const now=Date.now();
    let i=releases.findIndex(r=>Date.parse(r.date)>now);
    if(i===-1)i=releases.length;
    if(i!==upcoming){
      const initial=upcoming===-1;
      plan(i,now);upcoming=i;
      if(initial||!by('cardEnvelope').open)page=Math.floor(i/perPage);
      renderBinder()
    }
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
  // Issue 00 is the prologue. Use release dates so inserting a new
  // issue or updating a label preserves existing pockets. Store one flag per card.
  const modal=by('cardEnvelope'),paper=by('collectible');
  const pocketKey=i=>'rcnouns.sauvi.2027.'+(i?book[i].date.slice(0,10):'prologue');
  const holdings=new Set(),perPage=4;
  const pages=Math.ceil(book.length/perPage);
  const releaseDay=new Intl.DateTimeFormat('en-US',{timeZone,month:'short',day:'numeric'});
  let page=0,local=true,front=null,reverse=null,printUrl='',selected=0,bindFocus=false;
  // The pilot is a collection checklist. The code represents the 12 regular
  // pockets in this season, with two check digits for typing errors. It
  // contains no identity, account, credentials or proof of ownership.
  const bonus=book.length;
  const special={label:'The Nexus',file:'stars.webp',story:'Sauvi holds all twelve cards up to the light. The compass turns. This time it points to the empty chair beside him.',prompt:'Who would you invite to draw the next chapter? Leave a clue for them.'};
  const cardFor=i=>i===bonus?special:book[i];
  const numberFor=i=>i===bonus?'XIII':pad(i);
  const complete=()=>upcoming===bonus-1&&book.every((_,i)=>holdings.has(i));
  function keep(i){
    if(local)try{localStorage.setItem(pocketKey(i),'1')}catch{temporary()}
    holdings.add(i)
  }
  function makeCode(mask){
    return 'RC27-'+String(mask).padStart(4,'0')+'-'+pad(mask%97)
  }
  function backupInfo(){
    const mask=book.reduce((v,_,i)=>holdings.has(i)&&i<=upcoming?v|(1<<i):v,0);
    by('backupRow').hidden=!mask;
    by('myCode').value=mask?makeCode(mask):'';
    by('bonusPocket').hidden=!complete()
  }
  by('copyBinder').onclick=async()=>{
    const field=by('myCode'),status=by('binderStatus');
    try{
      await navigator.clipboard.writeText(field.value);
      status.textContent='Copied. Paste this code into Notes or a message to yourself.'
    }catch{
      field.focus();field.select();field.setSelectionRange(0,field.value.length);
      status.textContent='Copy the selected code or take a screenshot.'
    }
  };
  by('restoreForm').onsubmit=e=>{
    e.preventDefault();
    const field=by('restoreCode'),status=by('binderStatus');
    const code=field.value.toUpperCase().replace(/[\s-]/g,'');
    const mask=Number(code.slice(4,8));
    if(!/^RC27\d{6}$/.test(code)||mask<1||mask>=(1<<bonus)||makeCode(mask).replaceAll('-','')!==code){
      status.textContent='Check the code. It should start with RC27 and have six more digits.';return
    }
    if(mask>>>(upcoming+1)){
      status.textContent='This code includes a later issue. Check your device date or try again on release day.';return
    }
    let added=0;
    book.forEach((_,i)=>{
      if((mask&(1<<i))&&!holdings.has(i)){keep(i);added++;page=Math.floor(i/perPage)}
    });
    renderBinder();field.value='';
    status.textContent=(added?'Restored '+added+(added===1?' card. ':' cards. '):'You already have those cards. ')+
      (complete()?'A secret pocket has opened above. ': '')+
      (local?'Save the latest code for the full binder.':'Storage is off. Save the code before leaving.')
  };
  by('bonusPocket').onclick=()=>{if(complete())openCard(bonus)};
  function temporary(){
    local=false;
    by('binderNote').textContent='Storage is unavailable. This binder lasts until you reload. Save your code before leaving.'
  }
  function loadPocketFlags(){
    try{
      book.forEach((item,i)=>{
        if(localStorage.getItem(pocketKey(i))==='1')holdings.add(i);else holdings.delete(i)
      })
    }catch{temporary()}
  }
  function node(tag,style,text){
    const el=document.createElement(tag);if(style)el.className=style;
    if(text)el.textContent=text;return el
  }
  function renderBinder(){
    const total=book.reduce((n,item,i)=>n+Number(i<=upcoming && holdings.has(i)),0);
    by('cardCount').textContent=total+' of '+book.length+' collected';
    by('progressMarks').replaceChildren(...book.map((item,i)=>node('i',holdings.has(i)&&i<=upcoming?'inked':'')));
    const slots=by('pockets');
    const oldFocus=slots.contains(document.activeElement)?document.activeElement.dataset.index:null;
    const items=[];
    book.slice(page*perPage,page*perPage+perPage).forEach((item,j)=>{
      const i=page*perPage+j,released=i<=upcoming,owned=released&&holdings.has(i);
      const slot=node(released?'button':'div','pocket '+(owned?'kept':released?'open':'sealed'));
      const art=node('span','sleeve');
      const num='No. '+pad(i);
      slot.dataset.index=i;
      if(released){
        slot.type='button';slot.setAttribute('aria-haspopup','dialog');
        const pic=node('img');pic.alt='';pic.src=item.file;
        if(item.portrait||!i)pic.className='portrait';
        art.append(node('span','printNo',num),pic,node('strong','',item.label));
        slot.onclick=()=>openCard(i);
      }else{
        art.append(node('span','printNo',num),node('i','seal'),node('strong','','Sealed'))
      }
      slot.append(art,node('span','slotLabel',owned?'✓ Collected':released?'Unwrap card':'Opens '+releaseDay.format(Date.parse(item.date))));
      items.push(slot)
    });
    slots.replaceChildren(...items);
    if(oldFocus!=null)slots.querySelector('[data-index="'+oldFocus+'"]')?.focus({preventScroll:true});
    by('pageNum').textContent='Page '+(page+1)+' of '+pages;
    by('prevPage').disabled=page===0;by('nextPage').disabled=page===pages-1;
    backupInfo();
    if(modal.open)buttonLabel()
  }
  function buttonLabel(){
    if(selected===bonus){by('addCard').textContent='Back to my binder';return}
    by('addCard').textContent=holdings.has(selected)?'View in my binder ↓':'Add to my binder'
  }
  function turn(step){
    page=Math.max(0,Math.min(pages-1,page+step));renderBinder();
    const btn=step<0?by('prevPage'):by('nextPage');
    if(btn.disabled)by(step<0?'nextPage':'prevPage').focus({preventScroll:true})
  }
  by('prevPage').onclick=()=>turn(-1);
  by('nextPage').onclick=()=>turn(1);
  by('addCard').onclick=()=>{
    if(selected===bonus){bindFocus=true;modal.close();return}
    if(selected>upcoming||!front)return;
    page=Math.floor(selected/perPage);
    if(holdings.has(selected)){
      bindFocus=true;modal.close();return
    }
    keep(selected);renderBinder();
    by('binderStatus').textContent='';
    by('cardMsg').textContent=(complete()?'Secret pocket unlocked! ':local?'Added! ':'For this visit. ')+
      'Keep this code · '+by('myCode').value
  };
  window.addEventListener('storage',e=>{
    if(local&&(e.key===null||e.key.startsWith('rcnouns.sauvi.2027.'))){
      loadPocketFlags();renderBinder()
    }
  });
  let fromShelf=false;
  function openCard(i,shelf=false){
    if(modal.open||(i===bonus?!complete():i<0||i>upcoming))return;
    selected=i;back=false;bindFocus=false;fromShelf=shelf;
    const serial=++drawing,item=cardFor(i);
    by('envelopeTitle').textContent='Collector card · '+numberFor(i);
    for(const id of ['getCard','paperCard','addCard','flipCard'])by(id).hidden=true;
    by('cardMsg').textContent='Opening your card…';
    paper.getContext('2d').clearRect(0,0,paper.width,paper.height);
    paper.setAttribute('aria-label',item.label+' collector card');
    modal.showModal();modal.scrollTop=0;
    const img=new Image();img.src=item.file;
    Promise.all([img.decode(),document.fonts.ready]).then(()=>{
      if(serial!==drawing||!modal.open)return;
      front=paintCard(i,item,img,false);reverse=paintCard(i,item,img,true);
      buttonLabel();by('flipCard').hidden=by('addCard').hidden=false;
      by('cardMsg').textContent=i===bonus?'All twelve collected. The compass is yours.':holdings.has(i)?'In your binder · No. '+numberFor(i):'Free to collect. No wallet needed.';
      flip();
      makeSheet(front,reverse,i).then(url=>{
        if(serial!==drawing||!modal.open){URL.revokeObjectURL(url);return}
        const print=by('paperCard');
        print.href=printUrl=url;print.download='RCNouns-Sauvi-'+numberFor(i)+'-fold.pdf';print.hidden=false
      }).catch(()=>{by('cardMsg').textContent='Print copy unavailable. You can still download both sides.'})
    }).catch(()=>{by('cardMsg').textContent='Card art unavailable. Close and try again.'})
  }
  function flip(){
    const i=selected,item=cardFor(i),side=back?'back':'front',canvas=back?reverse:front;
    const save=by('getCard');save.hidden=true;
    by('flipCard').textContent=back?'See front':'Flip card';
    paper.setAttribute('aria-label',item.label+'. '+(back?item.story+' '+item.prompt:'Collector card artwork'));
    paper.getContext('2d').drawImage(canvas,0,0);
    if(downloadUrl)URL.revokeObjectURL(downloadUrl);
    canvas.toBlob(blob=>{
      if(!blob||!modal.open||canvas!==(back?reverse:front))return;
      if(downloadUrl)URL.revokeObjectURL(downloadUrl);
      save.href=downloadUrl=URL.createObjectURL(blob);
      save.download='RCNouns-Sauvi-'+numberFor(i)+'-'+side+'.png';
      save.textContent='Save '+side;save.hidden=false
    },'image/png')
  }
  by('openCard').onclick=()=>openCard(active,true);
  by('flipCard').onclick=()=>{back=!back;flip()};
  modal.onclose=()=>{
    drawing++;front=reverse=null;
    if(downloadUrl)URL.revokeObjectURL(downloadUrl);
    if(printUrl)URL.revokeObjectURL(printUrl);
    printUrl=downloadUrl='';
    if(bindFocus){
      renderBinder();by('binderTitle').focus({preventScroll:true});
      by('binder').scrollIntoView({block:'start'})
    }else{
      // Collecting replaces the pocket that opened the dialog.
      const target=selected===bonus?by('bonusPocket'):fromShelf?by('openCard'):by('pockets').querySelector('button[data-index="'+selected+'"]');
      requestAnimationFrame(()=>{if(!modal.open&&(document.activeElement===document.body||modal.contains(document.activeElement)))(target||by('binderTitle')).focus({preventScroll:true})})
    }
  };
  function paintCard(active,item,img,back){
    const sheet=document.createElement('canvas');sheet.width=900;sheet.height=1260;
    const ctx=sheet.getContext('2d');
    const gold=active===bonus?'#efd1ff':'#ffda81',cream='#fff0d5',ink='#190f2c',orange=active===bonus?'#c99aff':'#ff7935';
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
    type('RCNouns     ✦     PORTLAND, OR',78,100,'700 30px Body',back?cream:ink);
    type('NO. '+numberFor(active),700,100,'700 31px Body',back?gold:ink);
    if(!back){
      type('SAUVI’S',62,261,'italic 700 148px Display',orange);
      type('NOGGLE ADVENTURE',62,364,'700 103px Display',cream);
      rect(59,415,782,453,gold);
      if(active===bonus){
        ctx.drawImage(img,66,422,768,439);
        ctx.fillStyle='#18083988';ctx.fillRect(66,422,768,439);
        // Use the same five face layers as the clock, without the hands.
        const layers=[...document.querySelectorAll('.nexusLens canvas')].slice(0,5);
        layers.forEach((layer,n)=>{
          ctx.save();ctx.translate(450,642);ctx.rotate([0,0,0,.23,-.14][n]);
          ctx.drawImage(layer,-212,-212,424,424);ctx.restore()
        });
        if(layers.length<5)type('✦',372,712,'bold 206px serif',gold);
      }else if(active){
        rect(66,422,768,439,item.portrait?'#271b43':'#ead9ff');
        const [x,y,w,h]=item.crop,scale=Math.min(695/w,396/h);
        ctx.drawImage(img,x,y,w,h,450-w*scale/2,642-h*scale/2,w*scale,h*scale);
      }else ctx.drawImage(img,66,422,768,439);
      type(item.label.toUpperCase(),60,1005,'italic 700 128px Display',gold);
      type(active===bonus?'SECRET EDITION   ·   SET COMPLETE':item.portrait?'SAUVI   ·   PORTLAND, OR':active?'NOGGLES BY GIDDY':'HALL OF FAME   ·   AFTER HOURS',64,1078,'700 37px Body',cream)
    }else{
      type('FIELD NOTES',80,260,'italic 700 114px Display',ink);
      const end=block(item.story,362,'400 42px Body',ink);
      rect(87,end+8,725,6,orange);
      type('YOUR TURN',84,end+108,'italic 700 74px Display','#943615');
      block(item.prompt,end+186,'700 39px Body',ink)
    }
    rect(57,1136,786,68,orange);
    type('RCNouns.com',82,1184,'700 36px Body',ink);
    rect(658,1160,33,8,ink);
    for(const x of [684,755]){rect(x,1150,56,44,ink);rect(x+7,1157,21,30,orange)}
    rect(738,1166,18,8,ink);
    return sheet
  }
  // Single-page US Letter PDF, built on the visitor's device from the same
  // front and back canvases. 180 x 252 pt is a standard 2.5 x 3.5 inch card.
  async function makeSheet(a,b,i){
    const jpeg=c=>new Promise((ok,fail)=>c.toBlob(v=>v?ok(v):fail(),'image/jpeg',.965));
    const [frontImage,backImage]=await Promise.all([jpeg(a),jpeg(b)]);
    const pageArt=[
      '0.12 0.05 0.19 rg 0.12 0.05 0.19 RG',
      'BT /Bold 13 Tf 126 676 Td (RCNouns     *     PORTLAND, OR                                    NO. '+numberFor(i)+') Tj ET',
      "BT /Bold 25 Tf 126 635 Td (Sauvi's Noggle Adventure) Tj ET",
      '0.96 0.34 0.08 rg 126 615 360 4 re f',
      'q 180 0 0 252 126 300 cm /Front Do Q',
      'q 180 0 0 252 306 300 cm /Back Do Q',
      '0.6 w 126 300 360 252 re S [3 2] 0 d 306 555 m 306 570 l 306 297 m 306 282 l S',
      '0.12 0.05 0.19 rg BT /Bold 9 Tf 294 577 Td (FOLD) Tj ET',
      'BT /Bold 15 Tf 126 243 Td (Make your collector card) Tj ET',
      'BT /Body 11 Tf 126 220 Td (1. Print at actual size on US Letter paper.) Tj',
      '0 -18 Td (2. Cut around the outside edge. Keep the two halves together.) Tj',
      '0 -18 Td (3. Fold at the center with the art facing out. Glue the blank sides.) Tj ET',
      'BT /Bold 11 Tf 126 115 Td (Find the next issue at RCNouns.com/adventure.html) Tj ET'
    ].join('\n');
    const pdf=['%PDF-1.4\n'],offsets=[0];
    function obj(...parts){
      const id=offsets.length;offsets.push(new Blob(pdf).size);
      pdf.push(id+' 0 obj\n',...parts,'\nendobj\n')
    }
    obj('<< /Type /Catalog /Pages 2 0 R >>');
    obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /Bold 4 0 R /Body 5 0 R >> /XObject << /Front 6 0 R /Back 7 0 R >> >> /Contents 8 0 R >>');
    for(const name of ['Helvetica-Bold','Helvetica'])obj('<< /Type /Font /Subtype /Type1 /BaseFont /'+name+' >>');
    for(const file of [frontImage,backImage]){
      obj('<< /Type /XObject /Subtype /Image /BitsPerComponent 8 /Width 900 /Height 1260 /ColorSpace /DeviceRGB /Filter /DCTDecode /Length '+file.size+' >>\nstream\n',file,'\nendstream')
    }
    obj('<< /Length '+pageArt.length+' >>\nstream\n',pageArt,'\nendstream');
    const start=new Blob(pdf).size;
    pdf.push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const n of offsets.slice(1))pdf.push(String(n).padStart(10,'0')+' 00000 n \n');
    pdf.push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return URL.createObjectURL(new Blob(pdf,{type:'application/pdf'}))
  }
  loadPocketFlags();
  by('binder').hidden=by('jumpBinder').hidden=false;
  tick();setInterval(tick,1000);
  window.addEventListener('pageshow',()=>{tick();if(local){loadPocketFlags();renderBinder()}});
  document.addEventListener('visibilitychange',tick);
})();
