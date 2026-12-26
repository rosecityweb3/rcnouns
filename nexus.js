'use strict';
(() => {
  // Only approved, public destinations belong here. The preview does not accept funds.
  const episode = Object.freeze({youtube:'',mint:'',donate:''});
  const paths = {
    youtube:['airStatus','Follow the series and catch the latest release on YouTube.','Watch on YouTube'],
    mint:['collectStatus','Review the edition details, artist credits and price before you collect.','View the edition'],
    donate:['donateStatus','Help us pay the artists and crew bringing the next chapter to life.','Donate to the series']
  };
  const offer=one('#offer');
  if(offer){
    for (const a of all('[data-out]')){
      const k=a.dataset.out,href=episode[k];
      if(!href)continue;
      try {
        const url=new URL(href);
        if(url.protocol!=='https:'||url.username||url.password)continue;
        const [id,body,label]=paths[k];
        one('#'+id).textContent=body;
        a.href=url.href;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';
      } catch {}
    }
    const select=one('#pledge'), msg=one('#episodeNote'), feedback=one('#offerStatus');
    function draft(){
      return 'Hi RC Nouns! I’d like to help with '+select.value+' for Sauvi’s Noggle Adventure. What would make the biggest difference for the next episode?';
    }
    let last=draft();
    msg.value=last;
    select.addEventListener('change',()=>{
      if(msg.value===last||!msg.value.trim()){
        msg.value=last=draft();
        feedback.textContent='';
      }else feedback.textContent='Your edited note is saved in this box. Clear it and choose an option for a new draft.';
    });
    msg.addEventListener('input',()=>feedback.textContent='');
    const reveal=()=>{offer.open=true;offer.scrollIntoView({block:'start'})};
    one('a[href="#offer"]')?.addEventListener('click',reveal);
    if(location.hash==='#offer')reveal();
    one('#copyOffer').addEventListener('click',async()=>{
      if(!msg.value.trim()){msg.focus();feedback.textContent='Add a message first.';return}
      try{await navigator.clipboard.writeText(msg.value.trim());feedback.textContent='Note copied. You can paste it into a message to @RCNouns.'}
      catch{msg.select();feedback.textContent='Your message is selected. Use Copy to keep it.'}
    });
  }
  const session=one('#session');
  if(session){
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    // A soft projection fill for the two strips beside the square film.
    // Use a single video stream so scrubbing and film changes stay in sync.
    const reflection=one('#projectionFill'),brush=reflection.getContext('2d',{alpha:false});
    let lastDraw=0,drawID;
    const shade=(timestamp=0)=>{
      if(reduce.matches||document.hidden||session.readyState<2)return;
      if(!timestamp||timestamp-lastDraw>=80){
        brush.drawImage(session,0,0,reflection.width,reflection.height);
        lastDraw=timestamp;
      }
    };
    function stopFill(){
      if(session.cancelVideoFrameCallback)session.cancelVideoFrameCallback(drawID);
      else cancelAnimationFrame(drawID);
    }
    function follow(now){
      shade(now);
      if(session.paused||session.ended||document.hidden||reduce.matches)return;
      drawID=session.requestVideoFrameCallback?session.requestVideoFrameCallback(follow):requestAnimationFrame(follow);
    }
    const startFill=()=>{stopFill();follow(0)};
    session.addEventListener('playing',startFill);
    session.addEventListener('pause',stopFill);
    session.addEventListener('seeked',()=>shade());
    session.addEventListener('emptied',()=>brush.clearRect(0,0,reflection.width,reflection.height));
    reduce.addEventListener('change',startFill);
    const sound=one('#audioCue'),cuts=all('[data-cut]'),loop=one('#loopToggle'),still=one('.sketch img');
    let inView=false,allowed=true,exiting=false,starting=false;
    const auto=()=>{
      if(!inView||!allowed||reduce.matches||document.hidden||session.ended||!session.paused||one('dialog[open]')||one('.show-film'))return;
      session.muted=true;
      session.play().catch(()=>{});
    };
    const leave=()=>{
      if(!session.paused && !document.fullscreenElement && !session.webkitDisplayingFullscreen){
        exiting=true;session.pause();
      }
    };
    new IntersectionObserver(([entry])=>{
      if(entry.intersectionRatio>=.58){inView=true;auto()}
      else if(entry.intersectionRatio<.22){inView=false;leave()}
    },{threshold:[0,.21,.58,1]}).observe(session);
    session.addEventListener('play',()=>{allowed=true;exiting=false});
    session.addEventListener('pause',()=>{
      if(!exiting&&!starting&&!document.hidden&&!session.ended&&inView)allowed=false;
      exiting=false;
    });
    session.addEventListener('ended',()=>{allowed=false});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)auto()});
    document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!inView)leave()});
    const update=()=>{sound.textContent=session.muted?'Sound on':'Mute';sound.setAttribute('aria-label',session.muted?'Enable film sound':'Mute film')};
    session.addEventListener('volumechange',update);update();
    sound.addEventListener('click',()=>{
      session.muted=!session.muted;
      if(!session.muted && session.paused)session.play().catch(()=>{});
    });
    cuts.forEach(btn=>btn.addEventListener('click',()=>{
      if(btn.getAttribute('aria-pressed')!=='true'){
        starting=true;
        cuts.forEach(k=>k.setAttribute('aria-pressed',String(k===btn)));
        session.poster=btn.dataset.cover;session.src=btn.dataset.file;
        session.setAttribute('aria-label',btn.textContent.trim());
      }
      session.play().catch(()=>{}).finally(()=>{starting=false});
    }));
    const cook=go=>{
      still.src=go?'giddy-cooks.gif':'giddy-still.webp';
      loop.textContent=go?'Pause GIF':'Play GIF';loop.setAttribute('aria-pressed',String(go))
    };
    cook(!reduce.matches);
    loop.addEventListener('click',()=>cook(loop.getAttribute('aria-pressed')!=='true'));
    reduce.addEventListener('change',()=>{cook(!reduce.matches);if(reduce.matches)leave();else auto()});
    one('.sketch').addEventListener('click',()=>{
      display(still.src,'Let Giddy Cook','Giddy’s self-portrait, reimagined in the Nexus kitchen.');
    });
  }
  // Stagger short pulses in the sky and leave the center of the screens untouched.
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const layers=all('.twinkles').map(canvas=>{
    const ctx=canvas.getContext('2d');
    const item={canvas,ctx,stars:[],visible:true};
    const fit=()=>{
      const bounds=canvas.getBoundingClientRect();
      const w=Math.ceil(bounds.width),h=Math.ceil(bounds.height),scale=Math.min(devicePixelRatio,1.5);
      if(!w||!h)return;
      canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale);
      item.w=w;item.h=h;item.stars=[];
      let seed=41274;
      const r=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let i=0;i<Math.max(46,Math.min(205,w*h/6100));i++){
        const u=r(),v=r()**1.45;

        item.stars.push([u*w,v*h,r()*6.28,.74+r()*1.5,.48+r()**4*1.41,r()>.64?'#c690ff':'#fffff7']);
      }
    };
    new ResizeObserver(fit).observe(canvas);fit();return item;
  });
  let tick=0,frame;
  function sparkle(t){
    if(t-tick>45){
      tick=t;
      for(const {canvas,ctx,stars,w,h,visible} of layers){
        if(!visible||!w||canvas.closest('#cinema')&&!one('.show-film'))continue;
        ctx.clearRect(0,0,w,h);
        for(const [x,y,p,s,b,color] of stars){
          const f=(.5+.5*Math.sin(t*.001*s+p))**3;
          const size=b*(.53+.65*f);
          ctx.globalAlpha=.08+.91*f;
          ctx.fillStyle=color;
          ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
          if(b>1&&f>.1){
            ctx.globalAlpha=f*.51;
            ctx.beginPath();
            ctx.moveTo(x-4.9*size,y);ctx.lineTo(x-size*.5,y-.42*size);
            ctx.lineTo(x,y-6*size);ctx.lineTo(x+.5*size,y-.42*size);
            ctx.lineTo(x+4.9*size,y);ctx.lineTo(x+.5*size,y+.42*size);
            ctx.lineTo(x,y+6*size);ctx.lineTo(x-.5*size,y+.42*size);
            ctx.closePath();ctx.fill();
          }
        }
      }
    }
    frame=requestAnimationFrame(sparkle);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(!reduce.matches&&!document.hidden)frame=requestAnimationFrame(sparkle);
  }
  const view=new IntersectionObserver(entries=>entries.forEach(e=>layers.find(l=>l.canvas===e.target).visible=e.isIntersecting));
  layers.forEach(l=>view.observe(l.canvas));
  document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);sync();
})();
