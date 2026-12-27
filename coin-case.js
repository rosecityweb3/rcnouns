/* Fund the First Yes. Publish only a reviewed aggregate in cents. No wallet access.
   To report a period, supply a full snapshot with a YYYY-MM-DD asOf date,
   positive goalCents and four nonnegative netCents in the order of #caseList.
   Keep private records and restricted amounts out of the public source. */
(() => {
  'use strict';
  const snapshot = null;
  const stage=document.querySelector('#caseCanvas'), play=document.querySelector('#casePause');
  const report=document.getElementById('caseStatus');
  let level=null;
  function verified(row){
    if (!row || !/^\d{4}-\d{2}-\d{2}$/.test(row.asOf) || !Number.isSafeInteger(row.goalCents) || row.goalCents<=0) return;
    const cells=[...document.querySelectorAll('#caseList dd')];
    if (!Array.isArray(row.netCents) || cells.length!==4 || row.netCents.length!==4 || !row.netCents.every(n=>Number.isSafeInteger(n)&&n>=0)) return;
    const date=new Date(row.asOf+'T00:00:00Z');
    if (!isFinite(date) || date.toISOString().slice(0,10)!==row.asOf || date>Date.now()) return;
    const sum=row.netCents.reduce((a,b)=>a+b,0);
    if (!Number.isSafeInteger(sum)) return;
    const usd=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
    level=Math.min(1,sum/row.goalCents);
    cells.forEach((el,i)=>el.textContent=usd(row.netCents[i]));
    report.textContent='Net campaign receipts through '+row.asOf+' · updated after review.';
    const amount=document.getElementById('caseAmount');
    amount.textContent=usd(sum)+' of '+usd(row.goalCents);
    amount.hidden=false;
    stage.setAttribute('aria-label','RoseVine vault. '+amount.textContent+' in net receipts.');
    document.querySelector('.yesCab figcaption span').textContent='Reviewed total · illustrative coins';
  }
  verified(snapshot);
  if (!stage || !stage.getContext || !play) return;
  const c=stage.getContext('2d'); if(!c) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
  let time=2.71, last=0, frame=0, active=false, paused=reduced.matches;
  // A seeded star map keeps the resting frame identical on every device.
  let seed=7127;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const stars=Array.from({length:390},()=>[rand()*880,rand()*880,rand()**4*2.7+.32,rand()*tau]);
  const shades=['#2e0e24','#8d4518','#f8a246','#ffe6ac','#8c431e','#ffd08a','#602715','#371125','#fbb763','#fff6d9','#905025','#311124'];
  const gradient=(x,y,x2,y2,colors)=>{const g=c.createLinearGradient(x,y,x2,y2); colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
  function oval(x,y,w,h,color,line=0){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke()}else {c.fillStyle=color;c.fill()}
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function band(y,w,h,d){
    const metal=gradient(440-w,0,440+w,0,shades);
    oval(440,y+d,w,h,'#481731');
    c.fillStyle=metal;c.fillRect(440-w,y,w*2,d);oval(440,y+d-3,w,h,metal);
    oval(440,y,w,h,'#491638');oval(440,y,w,h,metal,8);
    c.save();c.shadowColor='#ffc580';c.shadowBlur=17;oval(440,y,w,h,'#ffeab9',3);c.restore()
  }
  const art=new Image();
  art.onload=()=>draw(time);
  art.src=stage.dataset.art||'10-RoseVine-Frames-Gold.png';
  const bg=document.createElement('canvas');bg.width=bg.height=880;
  c.fillStyle='#080415';c.fillRect(0,0,880,880);
  glow(615,410,500,'#632b9d');glow(225,630,390,'#70204b');
  for(const [x,y,r] of stars) oval(x,y,r*.72,r*.72,'#e9d5ffbc');
  for(let i=0;i<4;i++) oval(440,772,323+i*46,58+i*13,'#d7a3ff77',2);
  glow(440,734,338,'#cc88ffb0');
  band(733,307,61,37);band(701,287,59,38);band(665,279,56,45);
  for(let i=0;i<23;i++){let a=i/22*Math.PI;c.fillStyle='#ffdf96';c.fillRect(438+274*cos(a),677+56*sin(a),4+4*sin(a),14)}
  oval(440,665,268,53,'#1c072f');oval(440,665,245,47,'#fd9dff',4);
  oval(440,664,237,42,'#b078e3',2);
  c.fillStyle=gradient(182,0,698,0,['#ffdaaf7a','#d180f22a','#301b6f20','#9741b423','#ffb26945']);
  c.fillRect(182,215,516,448);
  for(const x of [178,695]){c.fillStyle=gradient(x,0,x+11,0,shades);c.fillRect(x,213,11,460)}
  bg.getContext('2d').drawImage(stage,0,0);
  // A coin is projected from two tilted in-plane axes plus its rim normal.
  // World y is height above the tray. z determines depth, scale and draw order.
  function coin(x,y,z,tilt,yaw,r,lit){
    const q=1250/(1250-z), ux=cos(yaw),uz=-sin(yaw),vx=sin(yaw)*cos(tilt),vz=cos(yaw)*cos(tilt),vy=sin(tilt);
    const nx=-sin(yaw)*sin(tilt),ny=cos(tilt),nz=-cos(yaw)*sin(tilt);
    c.save();c.translate(440+x*q,663+(.196*z-y)*q);
    const d=9*q,dx=nx*d,dy=(nz*.196-ny)*d;
    for(let i=0;i<2;i++){
      c.save();if(i)c.translate(dx,dy);
      c.transform(q*ux,q*uz*.196,q*vx,q*(.196*vz-vy),0,0);
      oval(0,0,r,r,i?gradient(-r,0,r,r,['#fffbcb','#f8ae30','#a7410c','#ffd663']):'#ae4c16');
      if(i){oval(0,0,r-2,r-2,'#fff2ad',2.6);oval(0,0,r-7,r-7,'#80380d',1.6);
        if(lit){c.rotate(.3);c.fillStyle='#762806';c.fillRect(-20,-8,16,16);c.fillRect(4,-8,16,16);c.fillRect(-5,-3,10,5);c.fillStyle='#ffe891';for(let k of [-16,8])c.fillRect(k,-4,7,8)}}
      c.restore()
    }
    if(!lit){c.fillStyle=gradient(-r,0,r,0,shades);c.fillRect(-r,-3,2*r,8);oval(0,-4,r,r*.19,'#ffbf54');oval(0,-4,r,r*.19,'#ffefa3',1.6)}
    c.restore()
  }
  function draw(t){
    c.drawImage(bg,0,0);
    for(const [x,y,r,u] of stars) if(r>1.25){
      c.globalAlpha=.53+.46*sin(u+t*2.1);glow(x,y,6*r,'#bd95ffca');oval(x,y,r,r,'#fff');
      if(r>2.78){oval(x,y,r*3,.75,'#ffe8fa');oval(x,y,.75,r*3,'#fff')}
    }
    c.globalAlpha=1;
    // Orbit lights and the original RoseVine artwork sit behind the drop path.
    c.save();c.translate(440,401+8*sin(t*1.65));c.rotate(-.1+.03*sin(t));
    glow(0,0,240,'#fdb6546e');
    if(art.naturalWidth){c.shadowBlur=24;c.shadowColor='#ffa64d';const w=770+17*cos(t*1.4);c.drawImage(art,-w*.494,-w*.385,w,w)}
    c.restore();
    const places=[[-149,-46],[-57,-66],[42,-62],[144,-42],[-112,50],[-13,76],[92,58]];
    const preview=level===null;
    const step=t/1.74, n=Math.floor(step), u=step-n;
    const count=preview?15+n%14:Math.round(level*84);
    let stack=0;
    places.forEach(([x,z],i)=>{
      const k=Math.floor(count/7)+(i<count%7?1:0);
      for(let j=0;j<k;j++)coin(x,4+j*8.5,z,0,0,39,false);
      if(i===count%7)stack=k
    });
    // A decorative drop never changes the ledger. Rebound height decays at each impact.
    if(preview){
      const [x,z]=places[n%7], floor=4+stack*8.5;
      const a=Math.min(1,u/.69),bounce=Math.max(0,(u-.69)/.31);
      const y=floor+(481-floor)*(1-a*a)+Math.abs(sin(bounce*Math.PI*2))*65*(1-bounce)**2;
      glow(440+x,665+z*.19-y,61,'#ffd37d66');
      coin(x+22*sin(a*Math.PI*2)*(1-a),y,z,Math.PI*2.55*(1-a)+bounce*(1-bounce),2.5*(1-a),39,true);
      if(bounce>0)oval(440+x,662+z*.19-floor,46+58*bounce,9+12*bounce,'rgba(255,226,145,'+(1-bounce)+')',2);
    }
    c.fillStyle=gradient(184,0,690,0,['#fff2c378','#fff0dc0c','#ffffff00','#ffcfff00','#f5e4ff2a']);
    c.fillRect(187,209,508,453);
    for(const x of [192,206,680,689]){c.fillStyle='#fffce680';c.fillRect(x,222,x===206?2:4,426)}
    c.save();c.shadowColor='#ffe69a';c.shadowBlur=16;
    c.beginPath();c.ellipse(440,666,256,51,0,0,Math.PI);c.strokeStyle='#ffe6b1';c.lineWidth=3;c.stroke();c.restore();
    band(171,275,38,41);band(152,245,34,17);oval(440,150,195,26,'#1d0b26');oval(440,150,178,20,'#ffce93',3);
    c.save();c.shadowBlur=22;c.shadowColor='#ffc765';oval(440,215,273,38,'#fff3c9',4);c.restore();
    for(let i=0;i<2;i++){const a=t*.84+i*Math.PI;glow(440+274*cos(a),213+38*sin(a),27,'#fffdec')}
    c.fillStyle='#24102c';c.fillRect(310,743,260,45);c.strokeStyle='#eabb79';c.lineWidth=2;c.strokeRect(310,743,260,45);
    c.fillStyle='#ffd595';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('R C   N O U N S',440,774);
  }
  function tick(now){
    frame=0;if(paused||!active||document.hidden)return;
    if(now-last>32){time+=last?Math.min(80,now-last)/1000:0;last=now;draw(time)}
    frame=requestAnimationFrame(tick)
  }
  function start(){
    cancelAnimationFrame(frame);last=0;
    play.hidden=false;play.textContent=paused?'Play':'Pause';
    play.setAttribute('aria-label',play.textContent+' vault animation');
    if(active&&!paused&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  // Preview animation is independent of money movement.
  play.addEventListener('click',()=>{paused=!paused;start()});
  reduced.addEventListener('change',()=>{paused=reduced.matches;start()});
  document.addEventListener('visibilitychange',start);
  draw(time);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{active=entry.isIntersecting;start()}).observe(stage);
  else{active=true;start()}
})();
