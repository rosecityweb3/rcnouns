// Sauvi's Nexus Overdrive • five concentric paths, eight sigils and four outer inscriptions.
// Coordinates are traced in the 1080-square film plane. Symbol angles come from
// the front view at 9.86 s, with the upper two read from the earlier orbit.
(() => {
  'use strict';
  const stage=document.querySelector('.nexusLens'), face=document.getElementById('orrery');
  if(!stage || !face || !face.getContext('2d'))return;
  const pause=document.getElementById('stopRings'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const pacific=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const tau=2*Math.PI, side=882, layers=[];
  const sky=layer(0,face), rings=layer(6),script=layer(11),glyphs=layer(14),star=layer(18),hands=layer(23),comet=layer(25);
  let width=0,ratio=1,animation=0,time=0,last=0,visible=false,paused=reduce.matches;
  let targetX=0,targetY=0,mx=0,my=0,stamp=-1,minutes=0,seconds=0;

  function layer(z,canvas=document.createElement('canvas')){
    canvas.style.transform='translateZ('+z+'px)';
    if(!canvas.parentNode)stage.append(canvas);
    const c=canvas.getContext('2d');
    layers.push(c);
    return c
  }
  function dot(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  }
  function light(c,x,y,r,hue){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,hue);g.addColorStop(1,hue.slice(0,7)+'00');dot(c,x,y,r,g)
  }
  const arc=r=>{const p=new Path2D();p.arc(0,0,r,0,tau);return p};
  // Bake the violet light into transparent layers once. Movement uses perspective
  // transforms, so even on mobile there is no per-frame blur or video decoding.
  function neon(c,shape,stroke=0,core='#f8deff',blur=1){
    c.save();c.lineWidth=stroke||1;c.lineCap='round';c.lineJoin='round';
    c.strokeStyle=c.fillStyle=core;
    for(const [size,color] of [[49,'#9020ff'],[23,'#a527ff'],[9,'#d980ff']]){
      c.shadowBlur=size*ratio*blur;c.shadowColor=color;
      if(stroke)c.stroke(shape);else c.fill(shape)
    }
    c.restore()
  }
  function skyField(){
    let seed=1911;
    function rand(){seed=seed*16807%2147483647;return seed/2147483647}
    light(sky,0,0,435,'#6810aa9e');light(sky,0,0,335,'#15062be0');
    for(let i=0;i<1210;i++){
      const t=rand()*tau,r=414*Math.sqrt(rand()),x=Math.cos(t)*r,y=Math.sin(t)*r;
      const size=.35+Math.pow(rand(),7)*1.95;
      if(size>1.78)light(sky,x,y,size*6,'#c676ff7c');
      dot(sky,x,y,size,i%4?'#e9dcffaa':'#ffffffef')
    }
  }
  function tracks(){
    for(const [radius,line] of [[308,7.5],[267,1.9],[216,4.4],[161,1.9],[104,1.4]]){
      neon(rings,arc(radius),line,line>3?'#f5d6ff':'#daa9ff',line>3?1:.62)
    }
    // The small inner index belongs to the clock. The floating numerals
    // are the original Nexus insignia and do not mark the hours.
    const ticks=new Path2D();
    for(let i=0;i<60;i++){
      const angle=tau*i/60,x=Math.sin(angle),y=-Math.cos(angle);
      if(i%5===0){
        const mark=new Path2D('M0 -209 L4 -197 L0 -186 L-4 -197Z');
        rings.save();rings.rotate(angle);neon(rings,mark,0,'#ffdea3',.37);rings.restore()
      }else{
        ticks.moveTo(201*x,201*y);ticks.lineTo(206*x,206*y)
      }
    }
    neon(rings,ticks,1.7,'#ead4ff',.2)
  }
  function inscriptions(){
    // Roman labels and the compound glyphs sit on separate planes.
    script.save();
    script.textAlign='center';script.textBaseline='middle';
    script.fillStyle='#f6d6ff';script.font='bold 74px Georgia, "Times New Roman", serif';
    script.rotate(-.442);
    for(const [s,x,y] of [['II',0,-351],['IV',355,0],['VII',0,353],['XI',-360,0]]){
      for(const size of [39,20,7]){
        script.shadowColor=size>10?'#ab32ff':'#ebadff';script.shadowBlur=ratio*size;
        script.fillText(s,x,y,119)
      }
    }
    script.restore();
    const symbols=[
      ['M352 315L389 329L399 340M358 327L349 313L364 308M371 338L394 295M379 299L395 294L400 307M361 350L382 336L372 355M387 327L410 343M393 320L414 332M402 338L414 320M381 324L417 324',5.3],
      ['M588 318L626 279M609 298L639 298M601 306L620 324',7.1],
      ['M709 411C749 400 766 443 737 464M752 424L771 416',5.2],
      ['M734 593L792 612L773 632L759 602M759 602L728 619',7.9],
      ['M623 734C655 719 665 744 638 757C607 769 600 745 623 734ZM639 757C669 744 673 773 651 782C625 794 613 770 639 757Z',6.3],
      ['M446 756L427 808L408 784M437 782L416 765',7.8],
      ['M250 675L311 647M252 653L273 666L266 687M254 663L275 665',8],
      ['M237 454L294 471M254 459L273 442L276 464',6.3]
    ];
    glyphs.save();glyphs.translate(-509,-543);
    for(const [path,sw] of symbols)neon(glyphs,new Path2D(path),sw,'#f6d8ff',.72);
    glyphs.restore()
  }
  function compassRose(){
    // Long points and interleaved short points surround the open hub.
    for(let i=0;i<8;i++){
      const r=i%2?122:201;
      star.save();star.rotate(i*tau/8);
      const blade=new Path2D('M-23 -54 L0 -'+r+' L23 -54 L0 -27 Z');
      neon(star,blade,0,'#efd5ff',.82);
      const facet=new Path2D('M0 -27 L0 -'+r+' L23 -54 Z');
      const g=star.createLinearGradient(0,-r,0,-29);
      g.addColorStop(0,'#f8dbff');g.addColorStop(.7,'#b965fb');g.addColorStop(1,'#7614ca');
      star.fillStyle=g;star.fill(facet);star.restore()
    }
    light(star,0,0,63,'#fff4ff');neon(star,arc(30),3,'#ffffff')
  }
  function clock(ms){
    const now=Math.floor(ms/1000);
    if(now===stamp)return;
    stamp=now;
    const [h,m,s]=pacific.formatToParts(ms).filter(p=>p.type!=='literal').map(p=>Number(p.value));
    seconds=s;
    if(minutes===h*60+m)return;
    minutes=h*60+m;
    hands.clearRect(-441,-441,882,882);
    function needle(turn,len,wide){
      hands.save();hands.rotate(tau*turn);
      const p=new Path2D('M0 -'+len+' L'+wide+' -'+(len-32)+' L5 18 L0 34 L-5 18 L-'+wide+' -'+(len-32)+'Z');
      hands.strokeStyle='#2c0d3a';hands.lineWidth=5;hands.stroke(p);
      hands.fillStyle='#ff913c';hands.fill(p);
      hands.fillStyle='#fff0ba';hands.fill(new Path2D('M0 -'+len+' L0 34 L-5 18 L-'+wide+' -'+(len-32)+'Z'));
      hands.restore()
    }
    needle(minutes/720,119,12);needle(m/60,182,9);
    dot(hands,0,0,19,'#210a34');dot(hands,0,0,15,'#ffad4d');
    dot(hands,0,0,10,'#bc4e17');dot(hands,-3,-4,6,'#fff5bc')
  }
  function spark(){
    for(let i=28;i>0;i--){
      const a=-i*.013;
      dot(comet,216*Math.sin(a),-216*Math.cos(a),.7+4.1*(28-i)/28,'#ffc368bb')
    }
    light(comet,0,-216,39,'#ff7023');light(comet,0,-216,22,'#ffea7b');
    dot(comet,0,-216,6,'#ffffef')
  }
  function paint(ms){
    clock(ms);
    const t=time;
    mx+=(targetX-mx)*.1;my+=(targetY-my)*.1;
    stage.style.transform='rotateX('+(4*Math.sin(t*.3)+my*12)+'deg) rotateY('+(3.5*Math.sin(t*.24)+mx*14)+'deg)';
    const spin=(layer,z,angle)=>{layer.canvas.style.transform='translateZ('+z+'px) rotate('+angle+'rad)'};
    spin(script,11,.13*Math.sin(t*.26));
    spin(glyphs,14,-t*.077);
    spin(star,18,-.14+t*.044);
    spin(comet,25,tau*(seconds+ms%1000/1000)/60);
    star.canvas.style.opacity=.93+.07*Math.sin(t*1.8)
  }
  function frame(t){
    if(!visible||paused||document.hidden)return;
    if(t-last>=32){time+=Math.min(80,t-last)/1000;last=t;paint(Date.now())}
    animation=requestAnimationFrame(frame)
  }
  function refresh(){
    cancelAnimationFrame(animation);last=performance.now();
    pause.textContent=paused?'Start motion':'Pause motion';
    if(!visible||document.hidden)return;
    paint(Date.now());
    if(!paused)animation=requestAnimationFrame(frame)
  }
  function resize(){
    const w=Math.min(1350,Math.round(stage.clientWidth*Math.min(2.5,Math.max(1.7,devicePixelRatio))));
    if(!w||w===width)return;
    width=w;ratio=width/side;
    for(const c of layers){
      c.canvas.width=width;c.canvas.height=width;c.setTransform(ratio,0,0,ratio,w/2,w/2)
    }
    minutes=-1;stamp=-1;skyField();tracks();inscriptions();compassRose();spark();refresh()
  }
  pause.hidden=false;pause.onclick=()=>{paused=!paused;refresh()};
  stage.parentElement.addEventListener('pointermove',e=>{
    if(paused||e.pointerType!=='mouse')return;
    const r=stage.parentElement.getBoundingClientRect();
    targetX=(e.clientX-r.left)/r.width-.5;targetY=.5-(e.clientY-r.top)/r.height
  });
  stage.parentElement.addEventListener('pointerleave',()=>{targetX=targetY=0});
  reduce.addEventListener('change',e=>{paused=e.matches;refresh()});
  document.addEventListener('visibilitychange',refresh);
  setInterval(()=>{if(visible&&paused&&!document.hidden&&Math.floor(stamp/60)!==Math.floor(Date.now()/60000))refresh()},1000);
  resize();new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(stage)
})();
