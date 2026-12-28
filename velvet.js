(async function(){
const one=s=>document.querySelector(s);
const wrap=one('.parade'),reel=one('.ribbonStage'),canvas=one('#fabric');
if(!reel || !canvas || matchMedia('(forced-colors: active)').matches)return;
const frames=[...document.querySelectorAll('.sequence:first-child img')];
const words=[...document.querySelectorAll('.sequence:first-child span')].map(s=>s.textContent.toUpperCase());
const silk=one('#nap');
let now=0,last=0,raf=0,stopped=wrap.classList.contains('stopped'),visible=false,w=0,h=0,d=0;
const wind=1;
let gl=null;
const vertexSource=`attribute vec2 grid;
uniform vec2 size;
uniform float time,wind,depth,speed;
varying vec2 v;
varying vec3 base, normal;
const float TAU=6.2831853;
// Two long travelling bends carry the shorter, twisting pleats in the hem.
vec3 cloth(float x,float u){
 float y=(u-.5)*depth;
 float q=x*(100./depth),t=time;
 float bend=q*.0087-t*1.17+0.53*sin(q*.003-.55*t)+1.2;
 float roll=q*.0168-t*1.55+1.75+0.34*cos(q*.009-1.2*t);
 float ripple=q*.0314-t*1.81+1.7*sin(bend-.95)+y*.009;
 float a=.21*sin(roll+1.)+.135*cos(bend+.7)+.061*cos(ripple+1.2);
 float sag=10.*sin(bend)+4.8*sin(roll-.45)+1.8*sin(ripple+.45);
 float z=35.*sin(bend-.9)+14.*sin(roll+.57)+6.3*cos(ripple)+3.2*sin(q*.044-1.5*t+.026*y);
 float fold=(.125+.875*pow(abs(2.*u-1.),2.0));
 z+=y*sin(a) + 4.*fold*cos(ripple*1.2-.019*y) + 3.*sin(u*3.14159);
 float s=wind*depth*.01;
 float X=x+s*(2.9*cos(roll+.2)+1.3*sin(ripple+.4))+y*(.08*sin(roll-.8)+.045*sin(bend+.2))*wind;
 float Y=y*cos(a*wind)+s*(sag+fold*2.25*sin(ripple+u*2.8));
 return vec3(X,Y,z*s);
}
void main(){
 float x=mix(-48.,size.x+48.,grid.x);
 float u=grid.y;
 vec3 p=cloth(x,u);
 vec3 dx=cloth(x+.7,u)-cloth(x-.7,u);
 vec3 dy=cloth(x,u+.01)-cloth(x,u-.01);
 normal=normalize(cross(dx,dy));
 base=p;
 gl_Position=vec4(2.*p.x/size.x-1.,-2.*p.y*(1.+p.z/1160.)/size.y,0.,1.);
 v=vec2(x,u);
}
`;
const fragmentSource=`precision highp float;
varying vec2 v;
varying vec3 base,normal;
uniform sampler2D velvet,art;
uniform float depth,speed,time;
uniform vec2 size, texSize;
float grain(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
 float u=v.y,x=v.x+speed;
 float ed=min(u,1.-u);
 vec2 uv=vec2((x-.42*depth)/texSize.x,u);
 vec2 weave=vec2((x+20.)/(depth*4.55),u);
 vec3 raw=texture2D(velvet,weave).rgb;
 float fib=texture2D(velvet,weave*vec2(.32,.47)+vec2(.97,.1)).g;
 float grit=grain(floor(vec2(x,u*depth)*1.8))-.5;
 float surface=raw.r*.57+raw.g*1.27+.19*fib;
 float pattern=(surface-.957)*1.12+grit*.145;
 vec3 N=normalize(normal);
 float s=dot(N,normalize(vec3(-.88,-.51,.74)));
 float h=pow(max(dot(N,normalize(vec3(-.39,-.29,1.))),0.),13.);
 float fuzz=pow(1.-abs(N.z),.59);
 float warm=clamp(.77*s+.21*h+.11+.22*fuzz+.00285*base.z,0.,1.);
 float core=1.-smoothstep(.19,.46,abs(u-.5));
 float e=1.-smoothstep(.045,.145,ed);
 vec3 shade=vec3(.65,.115,.018);
 vec3 light=vec3(1.08,.515,.133);
 vec3 c=mix(shade,light,smoothstep(-.03,.85,warm));
 c+=vec3(.08,.148,.13)*h+vec3(.11,.08,.04)*fuzz;
 c+=vec3(.24,.15,.12)*pattern;
 c=mix(c,vec3(1.,.422,.066)+vec3(.18,.16,.1)*pattern,core*.53);
 c+=pattern*vec3(.20,.29,.18);
 c*=1.-(.305-.054*h)*e;
 // Rolled woven edges, double binding, spaced glints from individual threads.
 float pitch=fract(x/(depth*.065)+.08*sin(u*20.));
 float stitch=smoothstep(.05,.19,pitch)*(1.-smoothstep(.76,.91,pitch));
 float seam=exp(-pow(abs(ed-.063)*142.,2.));
 c+=vec3(1.,.69,.28)*(.26+.63*warm)*seam*(.3+.7*stitch);
 c*=1.-.34*exp(-pow(abs(ed-.075)*130.,2.));
 c+=vec3(.67,.42,.17)*exp(-pow(abs(ed-.027)*93.,2.))*(.46+.5*warm+.33*grit);
 c+=vec3(.48,.33,.135)*exp(-pow(ed*202.,2.));
 vec4 mark=texture2D(art,uv);
 vec2 stepUV=vec2(0.,.012);
 float lightEdge=texture2D(art,uv-stepUV).a;
 float darkEdge=texture2D(art,uv+stepUV).a;
 c+=vec3(.37,.235,.12)*lightEdge;
 c*=1.-.42*darkEdge;
 vec3 ink=mark.rgb*(.91+.135*warm+.12*pattern);
 c=mix(c,ink,mark.a);
 gl_FragColor=vec4(c,1.);
}
`;
function createGPU(){
 let g=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:true,depth:false,stencil:false,preserveDrawingBuffer:true});
 if(!g)return null;
 const program=g.createProgram();
 const shader=(id,type)=>{
  const s=g.createShader(type);
  g.shaderSource(s,id==='#vs'?vertexSource:fragmentSource);
  g.compileShader(s);
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
  g.attachShader(program,s);
 };
 shader('#vs',g.VERTEX_SHADER);shader('#fs',g.FRAGMENT_SHADER);
 g.linkProgram(program);
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);
 const loc=(k)=>g.getUniformLocation(program,k);
 const put=(i,id,s,wrap)=>{
  g.activeTexture(g.TEXTURE0+i);
  g.bindTexture(g.TEXTURE_2D,g.createTexture());
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,wrap);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,s);
  g.generateMipmap(g.TEXTURE_2D);g.uniform1i(loc(id),i);
 };
 put(0,'velvet',silk,g.MIRRORED_REPEAT);
 const grid=g.createBuffer();
 g.bindBuffer(g.ARRAY_BUFFER,grid);
 const attr=g.getAttribLocation(program,'grid');
 g.enableVertexAttribArray(attr);g.vertexAttribPointer(attr,2,g.FLOAT,false,0,0);
 let count=0,tex;
 const time=loc('time'),breeze=loc('wind'),pos=loc('speed');
 return {gpu:true,limit:Math.min(16384,g.getParameter(g.MAX_TEXTURE_SIZE)),resize(art){
  const cols=Math.ceil((w+96)/3),rows=16,coords=[];
  for(let y=0;y<rows;y++){
   if(y>0)coords.push(0,y/rows);
   for(let x=0;x<=cols;x++)coords.push(x/cols,y/rows,x/cols,(y+1)/rows);
   if(y<rows-1)coords.push(1,(y+1)/rows);
  }
  count=coords.length/2;
  g.bufferData(g.ARRAY_BUFFER,new Float32Array(coords),g.STATIC_DRAW);
  if(tex)g.deleteTexture(tex);
  put(1,'art',art,g.REPEAT);tex=g.getParameter(g.TEXTURE_BINDING_2D);
  g.uniform2f(loc('size'),w,h);g.uniform1f(loc('depth'),d);g.uniform2f(loc('texSize'),cycle,d);
  g.viewport(0,0,canvas.width,canvas.height);
 },frame(t,force,move){
  g.uniform1f(time,t);g.uniform1f(breeze,force);g.uniform1f(pos,move);
  g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
  g.drawArrays(g.TRIANGLE_STRIP,0,count);
 }};
}
function createSoft(){
 const c=one("#soft"),ctx=c.getContext('2d');
 c.hidden=false;canvas.hidden=true;
 const tex=document.createElement("canvas"),tc=tex.getContext('2d');
 return {limit:8192,resize(){
  c.width=canvas.width;c.height=canvas.height;tex.width=canvas.width;tex.height=Math.round(d*canvas.width/w);
 },frame(t,force,m,art){
  const ratio=c.width/w,D=tex.height;
  const tw=D*4.55;
  tc.save();
  tc.translate(-(m*ratio%(tw*2)),0);
  for(let x=0;x<tex.width+tw*2+2;x+=tw*2){
   tc.drawImage(silk,x,0,tw+1,D);
   tc.save();tc.translate(x+tw*2,0);tc.scale(-1,1);tc.drawImage(silk,0,0,tw+1,D);tc.restore();
  }
  tc.restore();
  tc.fillStyle="rgba(255,157,51,.39)";tc.fillRect(0,0,tex.width,D);
  let shade=tc.createLinearGradient(0,0,0,D);
  for(let [v,a] of [[0,.22],[.06,.44],[.23,.02],[.73,.01],[.96,.46],[1,.21]])shade.addColorStop(v,'rgba(81,6,0,'+a+')');
  tc.fillStyle=shade;tc.fillRect(0,0,tex.width,D);
  tc.save();tc.setLineDash([D*.043,D*.022]);tc.lineWidth=D*.013;tc.lineDashOffset=m*ratio;
  tc.strokeStyle='#ffbf6a';tc.shadowColor='#551318';tc.shadowOffsetY=D*.014;
  tc.beginPath();for(const v of [.061,.939]){tc.moveTo(0,D*v);tc.lineTo(tex.width,D*v)}
  tc.stroke();tc.restore();
  tc.drawImage(art,-64*ratio,0,(w+148)*ratio,D);
  ctx.clearRect(0,0,c.width,c.height);
  for(let i=0;i<c.width;i+=2){
   let q=i/D*100,f=q*.0087-t*1.17+.53*Math.sin(q*.003-.55*t)+1.2,r=q*.0168-t*1.55+1.75+.34*Math.cos(q*.009-1.2*t),s=q*.0314-t*1.81+1.7*Math.sin(f-.95);
   let y=(10*Math.sin(f)+4.8*Math.sin(r-.45)+1.8*Math.sin(s+.45))*force*D/100,
    z=D*(1+.035*force*Math.sin(f-.9)),start=(c.height-z)*.5+y;
   ctx.drawImage(tex,i,0,2,D,i,start,2,z);
   const u=(.17*Math.cos(r+.3)+.12*Math.cos(f-.3)+.078*Math.cos(s))*force;
   ctx.fillStyle=u>0?'rgba(255,214,141,'+u*.57+')':'rgba(63,2,0,'+(-u*.69)+')';
   ctx.fillRect(i,start,2,z);
  }
 }};
}
// Render ink separately at display density, then sample it in fabric coordinates.
const art=document.createElement('canvas'),a=art.getContext('2d');
let layouts=[],cycle=0,px=0;
function size(){
 w=Math.max(1,Math.round(reel.clientWidth));d=Math.round(Math.max(74,Math.min(124,0.070*w+25)));
 h=Math.round(d*1.75);
 reel.style.height=h+'px';
 px=Math.min(2.25,Math.max(1.6,devicePixelRatio),gl.limit/(w+148));
 canvas.width=Math.round(w*px);canvas.height=Math.round(h*px);
 art.width=Math.round((w+148)*px);art.height=Math.round(d*px);
 a.setTransform(art.width/(w+148),0,0,art.height/d,0,0);
 a.font='700 '+(d*.379)+'px Display, sans-serif';
 a.textBaseline="middle";a.fillStyle="#170a19";a.textAlign='left';
 cycle=0;
 layouts=words.map((word,i)=>{
  const text=cycle,end=text+a.measureText(word).width;
  const dim=i%7===0?.73:.84;
  const sw=d*dim,sh=sw*frames[i].naturalHeight/frames[i].naturalWidth;
  const x=end+.25*d;
  cycle=x+sw+.25*d;
  return {word,text,x,end,sw,sh,img:frames[i]};
 });
 // Draw a single repeat once per size. Each GPU frame then moves only the UVs.
 if(gl.gpu){
  art.width=Math.min(gl.limit,Math.ceil(cycle*px));
  a.setTransform(art.width/cycle,0,0,art.height/d,0,0);
  a.font='700 '+(d*.379)+'px Display, sans-serif';
  a.textBaseline='middle';a.fillStyle='#170a19';a.textAlign='left';
  for(let {text,word,img,x,sw,sh} of layouts){
   a.fillText(word,text,d*.484);a.drawImage(img,x,(d-sh)*.5,sw,sh);
  }
 }
 gl.resize(art);render();
}
function render(){
 if(!gl||!cycle)return;
 let flow=now*Math.max(26,d*.36);
 if(gl.gpu){gl.frame(now,wind,flow);return}
 a.clearRect(0,0,w+148,d);
 for(let off=64+d*.42-(flow%cycle);off<w+148;off+=cycle)for(let item of layouts){
  let {text,end,x,img,sw,sh,word}=item;
  if(off+x+sw<0||off+text>w+148)continue;
  if(off+end>0)a.fillText(word,off+text,d*.484);
  a.drawImage(img,off+x,(d-sh)*.5,sw,sh);
 }
 gl.frame(now,wind,flow,art)
}
function run(ms){
 raf=0;
 if(stopped||!visible||document.hidden){last=0;return}
 if(!last||ms-last>=1000/(gl.gpu?60:30)-1){
  now+=last?Math.min(.075,(ms-last)*.001):0;last=ms;render();
 }
 raf=requestAnimationFrame(run);
}
function active(){
 cancelAnimationFrame(raf);raf=0;last=0;
 if(!stopped&&visible&&!document.hidden)raf=requestAnimationFrame(run);
}
// The original text and controls stay available if graphics or assets fail.
try{
 await Promise.all([document.fonts.load('700 36px Display'),...frames.map(im=>im.decode()),silk.decode()]);
 if(!words.length || frames.length!==words.length)return;
 try{gl=createGPU();if(gl)size()}catch{gl=null}
 if(!gl){gl=createSoft();size()}
 stopped=wrap.classList.contains('stopped');
 new MutationObserver(()=>{
  stopped=wrap.classList.contains('stopped');active();
 }).observe(wrap,{attributes:true,attributeFilter:['class']});
let resizeFrame=0;
function handleResize(){
 if(reel.clientWidth===w)return;
 cancelAnimationFrame(resizeFrame);
 resizeFrame=requestAnimationFrame(()=>{if(reel.clientWidth!==w)size()});
}
const measure=new ResizeObserver(handleResize);
measure.observe(reel);
window.addEventListener("resize",handleResize);
new IntersectionObserver(q=>{visible=q[0].isIntersecting;active()}).observe(reel);
document.addEventListener('visibilitychange',active);
canvas.addEventListener('webglcontextlost',ev=>{
 ev.preventDefault();
 try{gl=createSoft();size()}catch{reel.classList.remove('ready');cancelAnimationFrame(raf)}
},{once:true});
reel.classList.add('ready');
}catch{reel.classList.remove('ready')}
})();
