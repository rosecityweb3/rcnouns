'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const dlg=el('studio'), c=el('surface'), ctx=c.getContext('2d');
 const frameSelect=el('pair-select'), choose=el('loadArt'), size=el('width'), angle=el('spin'), save=el('export');
 // Lens center x, lens center y and visible width on each unmodified PNG.
 const specs=[[957,695,855],[962,750,847],[989,713,913],[982,686,907],[981,706,875],[519,516,565],[515,345,482],[518,504,558]];
 const originals=[...document.querySelectorAll('a.pair')];
 const frames=originals.map(a=>a.querySelector('img'));
 let art=null, pointer=null, left=.5,top=.5, version=0, rendering=false, hasFrame=false;
 const fit=n=>Math.max(0,Math.min(1,n));
 const msg=text=>{el('save-state').textContent=text};
 function paint(){
   const i=+frameSelect.value, pair=frames[i];
   const w=c.width,h=c.height;
   ctx.clearRect(0,0,w,h);
   ctx.imageSmoothingEnabled=true;
   ctx.imageSmoothingQuality='high';
   if(art)ctx.drawImage(art,0,0,w,h);
   if(pair.complete&&pair.naturalWidth){
     const [x,y,span]=specs[i], factor=Math.min(w,h)*Number(size.value)/100/span;
     ctx.save();ctx.translate(left*w,top*h);ctx.rotate(Number(angle.value)*Math.PI/180);
     ctx.scale(factor,factor);ctx.drawImage(pair,-x,-y);ctx.restore();
     hasFrame=true;
   }else hasFrame=false;
   el('widthValue').textContent=size.value+'%';
   el('spinValue').textContent=angle.value+'°';
   save.disabled=!art||!hasFrame||rendering;
 }
 function select(){const i=+frameSelect.value;frames[i].loading='eager';paint()}
 frames.forEach((im,i)=>{
  im.addEventListener('load',()=>{if(dlg.open&&i===+frameSelect.value)paint()});
  im.addEventListener('error',()=>{if(dlg.open&&i===+frameSelect.value){msg('Frame unavailable. Choose another pair.');paint()}});
 });
 function reset(){size.value=art?'43':'65';angle.value=0;left=.5;top=art ? .43 : .5;paint()}
 function clear(){
   version++;art=null;pointer=null;board.classList.remove('dropHere');c.width=1000;c.height=1000;choose.value='';
   el('choose').textContent='Choose artwork';el('clearArt').hidden=true;
   el('file-state').textContent='PNG, JPEG or WebP up to 20 MB';
   msg('Add your own artwork to save a composition.');reset()
 }
 el('try').addEventListener('click',()=>{dlg.showModal();dlg.scrollTop=0;select()});
 dlg.addEventListener('close',()=>{clear();frameSelect.value='0'});
 el('choose').addEventListener('click',()=>choose.click());
 el('clearArt').addEventListener('click',clear);
 choose.addEventListener('change',()=>loadArtwork(choose.files[0]));
 const board=el('surface').parentElement;
 dlg.addEventListener('dragover',e=>{e.preventDefault();if(e.dataTransfer.types.includes('Files')){board.classList.add('dropHere');e.dataTransfer.dropEffect='copy'}});
 dlg.addEventListener('dragleave',e=>{if(!dlg.contains(e.relatedTarget))board.classList.remove('dropHere')});
 dlg.addEventListener('drop',e=>{e.preventDefault();board.classList.remove('dropHere');loadArtwork(e.dataTransfer.files[0])});
 async function loadArtwork(file){
   if(!file)return;
   const request=++version;choose.value='';
   if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>20*1024*1024){el('file-state').textContent='Use a PNG, JPEG or WebP file under 20 MB.';return}
   const url=URL.createObjectURL(file), photo=new Image();
   try{
     photo.src=url;await photo.decode();
     if(request!==version)return;
     const w=photo.naturalWidth,h=photo.naturalHeight;
     if(!w||!h||Math.min(w,h)/Math.max(w,h)<.065)throw new Error('size');
     const ratio=Math.min(1,3072/Math.max(w,h));
     c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
     art=photo;el('choose').textContent='Change artwork';el('clearArt').hidden=false;
     el('file-state').textContent='PNG export · '+c.width+' × '+c.height+' px'+(ratio<1?' (resized)':'');
     msg('Saving creates a copy on your device.');reset();
   }catch{if(version===request)el('file-state').textContent='Couldn’t load that image. Try another drawing.'}
   finally{URL.revokeObjectURL(url)}
 }
 frameSelect.addEventListener('change',select);
 [size,angle].forEach(e=>e.addEventListener('input',paint));
 el('restart').addEventListener('click',reset);
 const move=e=>{
  const r=c.getBoundingClientRect();
  left=fit((e.clientX-r.left)/r.width);top=fit((e.clientY-r.top)/r.height);paint()
 };
 c.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   pointer=e.pointerId;c.setPointerCapture(pointer);c.focus({preventScroll:true});move(e);
 });
 c.addEventListener('pointermove',e=>{if(pointer===e.pointerId)move(e)});
 ['pointerup','pointercancel','lostpointercapture'].forEach(type=>c.addEventListener(type,e=>{if(pointer===e.pointerId)pointer=null}));
 c.addEventListener('keydown',e=>{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!delta)return;e.preventDefault();
   const step=e.shiftKey ? .05 : .005;
   left=fit(left+delta[0]*step);top=fit(top+delta[1]*step);paint()
 });
 save.addEventListener('click',()=>{
   if(!art||rendering||!hasFrame)return;
   const request=version;
   const stem=frameSelect.selectedOptions[0].text.replace(/\s+/g,'-');
   rendering=true;paint();msg('Preparing PNG…');
   function done(blob){
    rendering=false;paint();
    if(request!==version)return;
    if(!blob){msg('Export failed. Open the hosted studio and try again.');return}
    const href=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=href;link.download='RCNouns-'+stem+'.png';
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(href),30000);msg('PNG ready. Check your downloads.');
   }
   try{c.toBlob(done,'image/png')}catch{done(null)}
 });
})();
