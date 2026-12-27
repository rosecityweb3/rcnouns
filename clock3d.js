/* The Nexus. Perspective-projected solid annuli, satellite paths and a Portland dial.
   A short focal length makes the closer arcs cross in front of the dial. */
(() => {
  'use strict';
  const canvas = document.getElementById('orrery');
  if (!canvas || !canvas.getContext('2d')) return;
  const ctx = canvas.getContext('2d'), TAU = Math.PI * 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = document.getElementById('stopRings');
  const here = new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hourCycle:'h23',hour:'numeric',minute:'numeric',second:'numeric'});
  const gold = new Image();
  gold.src = '10-RoseVine-Frames-Gold.png';
  const cos = Math.cos, sin = Math.sin;
  let visible=false, paused=reduce.matches, raf=0, phase=0, prev=0, tilt=0, aim=0, cachedTime=0;
  function line(x,y,u,v,c,w){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
  }
  function disc(x,y,r,fill,stroke,width=1){
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  }
  function light(x,y,r,col){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');disc(x,y,r,g)
  }
  function jewel(x,y,r,violet){
    const g=ctx.createRadialGradient(x-r*.36,y-r*.44,.1,x,y,r);
    g.addColorStop(0,'#ffffff');g.addColorStop(.21,violet?'#fceaff':'#fff5a8');
    g.addColorStop(.55,violet?'#9266f9':'#fc9c30');g.addColorStop(.88,violet?'#320e69':'#8e2911');
    g.addColorStop(1,violet?'#c69aff':'#ffe395');disc(x,y,r,g)
  }
  function burst(x,y,r,shade){
    light(x,y,r*1.6,shade+'88');ctx.beginPath();
    for(let i=0;i<8;i++){const n=i%2?r*.14:r;ctx.lineTo(x+cos(i*TAU/8)*n,y+sin(i*TAU/8)*n)}
    ctx.closePath();ctx.fillStyle='#fffbea';ctx.fill();
  }
  const foil=ctx.createLinearGradient(-170,-110,150,140);
  ['#7b391c','#ffb54f','#fff6bb','#9a461e','#ffda80','#fa9733','#763019','#fff2a9','#ffb058'].forEach((c,i)=>foil.addColorStop(i/8,c));
  // Solid, closed rings in world space. Rotate in x and z, project and sort near/far faces.
  function orbit(r,rx,rz,thick,purple,angle){
    const cx=cos(rx),sx=sin(rx),cz=cos(rz),sz=sin(rz);
    function point(a,radius,h){
      const x=cos(a)*radius, y=sin(a)*radius*cx-h*sx, z=sin(a)*radius*sx+h*cx;
      const k=830/(830-z);
      return [(x*cz-y*sz)*k,(x*sz+y*cz)*k,z,k]
    }
    const front=[],back=[];
    const n=120;
    function section(a){return [point(a,r,thick*.52),point(a,r-thick,thick*.52),point(a,r-thick,-thick*.52),point(a,r,-thick*.52)]}
    let start=section(0);
    for(let i=1;i<=n;i++){
      const a=i*TAU/n,end=section(a),z=(start[0][2]+end[0][2])/2;
      const faces=z>0?front:back, shine=(1+cos(4*a+rz+phase*.42))*.5;
      for(let j=0;j<4;j++){
        const k=(j+1)%4,A=start[j],B=end[j],C=end[k],D=start[k];
        if((B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0])<0)continue;
        let l=(j===0?49:21)+shine*34+(z>0?8:-8);
        faces.push({z,p:[A,B,C,D],color:'hsl('+(purple?268:28+shine*15)+' 88% '+Math.round(l)+'%)'});
      }
      start=end
    }
    const moon=point(angle,r-thick/2,1);
    (moon[2]>0?front:back).push({z:moon[2]+5,moon,purple});
    return {front,back}
  }
  function render(faces){
    faces.sort((a,b)=>a.z-b.z);
    for(const face of faces){
      if(face.moon){
        const [x,y,,k]=face.moon;
        light(x,y,28*k,face.purple?'#ba73ff99':'#ff9d3f99');jewel(x,y,7.8*k,face.purple);continue
      }
      ctx.beginPath();for(const pt of face.p)ctx.lineTo(pt[0],pt[1]);ctx.closePath();
      ctx.fillStyle=ctx.strokeStyle=face.color;ctx.lineWidth=.64;ctx.fill();ctx.stroke();
    }
  }
  function dial(ms){
    const [hr,m,s]=here.formatToParts(ms).filter(p=>p.type!=='literal').map(p=>Number(p.value));
    const sec=s+(ms%1000)/1000,minute=m+sec/60,hour=hr+minute/60;
    disc(0,5,182,'#301638','#905534',2);disc(0,0,182,foil);
    disc(0,0,175,'#271537','#fff2bf',1.4);
    const pane=ctx.createRadialGradient(-30,-70,5,0,0,173);
    pane.addColorStop(0,'#702e9e');pane.addColorStop(.48,'#27154d');pane.addColorStop(.85,'#0d0722');pane.addColorStop(1,'#281936');
    disc(0,0,169,pane,foil,3);
    for(let i=0;i<100;i++){
      const r=133*Math.sqrt((i*47%109)/109),a=i*2.4;
      disc(r*cos(a),r*sin(a),i%9===0?1.22:.67,'#eee4ffbf')
    }
    for(let i=0;i<60;i++){
      const a=i*TAU/60,r=i%5===0?146:155;
      line(cos(a)*r,sin(a)*r,162*cos(a),162*sin(a),i%5===0?'#ffdd97':'#c999ee',i%5===0?3.5:1.6);
    }
    disc(0,0,138,null,'#cda1ff80',1);
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#ffe6ae';ctx.font='bold 21px Body, sans-serif';
    for(let i=1;i<=12;i++){
      const a=i*TAU/12;
      ctx.fillText(i,121*sin(a),-121*cos(a))
    }
    light(0,0,104,'#b264ff66');
    for(let i=0;i<8;i++){
      ctx.save();ctx.rotate(i*TAU/8+phase*.04);
      ctx.beginPath();ctx.ellipse(0,-47,18,48,0,0,TAU);ctx.strokeStyle='#ebbbff4a';ctx.lineWidth=1;ctx.stroke();ctx.restore()
    }
    if(gold.complete && gold.naturalWidth)ctx.drawImage(gold,502,450,975,634,-54,-84,108,70);
    ctx.fillStyle='#ffe3b1';ctx.font='bold 11px Body,sans-serif';ctx.fillText('P  D  X',0,60);
    function hand(a,w,len,col){
      ctx.save();ctx.rotate(a*TAU);ctx.beginPath();ctx.moveTo(0,-len);
      ctx.lineTo(w,-len*.69);ctx.lineTo(w*.47,12);ctx.lineTo(-w*.47,12);ctx.lineTo(-w,-len*.69);
      ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#401834';ctx.lineWidth=1;ctx.stroke();ctx.restore()
    }
    hand(hour/12,7.2,87,foil);hand(minute/60,5.3,115,'#fff1ca');
    ctx.save();ctx.rotate(sec*TAU/60);line(0,26,0,-157,'#ff7544',2.4);jewel(0,-147,5,false);ctx.restore();
    jewel(0,0,11,false);
  }
  function draw(now){
    const s=canvas.width/600;
    ctx.setTransform(s,0,0,s,300*s,278*s);ctx.clearRect(-300,-278,600,556);
    light(0,0,274,'#8a40edbb');
    const r1=orbit(241,.85+sin(phase*.22)*.12+tilt*.24,-.48+.10*sin(phase*.26),5,false,phase*.44);
    const r2=orbit(227,1.02+.10*cos(phase*.24),.59+tilt*.45+.1*cos(phase*.29),4,true,Math.PI-phase*.35);
    const r3=orbit(204,.27+tilt*.18,phase*.1,3,false,-phase*.21-1.4);
    render([...r1.back,...r2.back,...r3.back]);dial(now);render([...r1.front,...r2.front,...r3.front]);
    for(const [x,y,r] of [[-195,-136,12],[186,-153,9],[228,75,6],[-112,193,6],[120,166,7]])burst(x,y,r*(.9+.28*sin(phase*1.8+x)),'#ffe9b8')
  }
  function run(t){
    if(!visible || document.hidden || paused)return;
    if(t-prev>=40){phase+=Math.min(80,t-prev)/1000;prev=t;tilt+=(aim-tilt)*.09;draw(Date.now())}
    raf=requestAnimationFrame(run)
  }
  function refresh(){
    cancelAnimationFrame(raf);prev=performance.now();
    pause.textContent=paused?'Start motion':'Pause motion';
    pause.setAttribute('aria-pressed',String(paused));
    if(visible && !document.hidden){cachedTime=Date.now();draw(cachedTime);if(!paused)raf=requestAnimationFrame(run)}
  }
  function size(){canvas.width=Math.max(360,Math.min(1220,Math.ceil(canvas.clientWidth*Math.min(devicePixelRatio||1,2))));canvas.height=Math.round(canvas.width*556/600);refresh()}
  pause.hidden=false;pause.onclick=()=>{paused=!paused;refresh()};
  canvas.onpointermove=e=>{if(!paused)aim=(e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth-.5};
  canvas.onpointerleave=()=>{aim=0};
  reduce.addEventListener('change',()=>{paused=reduce.matches;refresh()});
  gold.onload=refresh;
  document.addEventListener('visibilitychange',refresh);
  // The dial still tells time once a minute in the reduced motion setting.
  setInterval(()=>{if(visible&&paused&&!document.hidden&&Math.floor(cachedTime/60000)!==Math.floor(Date.now()/60000))refresh()},1000);
  size();new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(canvas)
})();
