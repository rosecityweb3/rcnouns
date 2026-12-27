(()=>{
const el=id=>document.getElementById(id);
const eligible=item=>item&&item.approved===true&&item.consent===true&&typeof item.artist==='string'&&typeof item.title==='string'&&/^[a-z0-9-]{1,60}$/.test(item.id)&&/^reel\/[a-z0-9-]+\.(?:png|jpe?g|webp|gif)$/.test(item.file);
if(el('entryPrep')){
 const fields=['creditLine','entryName','mintReceipt'].map(el);
 const status=el('message'),draft=el('entryDraft');
 el('entryPrep').addEventListener('input',()=>{draft.hidden=true;draft.value='';status.textContent=''});
 el('copyEntry').onclick=async()=>{
 for(const field of fields){if(!field.value.trim()){field.focus();status.textContent='Please complete all three fields.';return;}}
 const [artist,title,proof]=fields.map(f=>f.value.trim());
 if(!/^0x[a-f0-9]{64}$/i.test(proof)&&!/^https:\/\/[^\s]+$/i.test(proof)){
  status.textContent='Add a public https receipt link or a transaction hash starting with 0x.';fields[2].focus();return;
 }
 draft.value=['Flagship Noggles Art Contest','Title — '+title,'Artist — '+artist,'Mint proof — '+proof,el('permission').checked?'You may include my art, title and credit on the RC Nouns reel if approved.':'Please keep my entry off the public reel.'].join('\n');
 draft.hidden=false;
 try{await navigator.clipboard.writeText(draft.value);status.textContent='Copied! Open X, paste your DM and attach your artwork before sending.'}
 catch{draft.focus();draft.select();status.textContent='Copy the message below. Paste it into your DM and attach your artwork.'}
 };
}
if(el('reel')){
 let list=[],n=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const status=el('reelStatus');
 function show(){
  const item=list[n];el('controls').hidden=list.length<2;
  if(!item){status.textContent='Approved artwork will appear here. Until then, explore the eight frames that started it all.';el('piece').src=el('fullPiece').href='lineup.webp';el('credit').textContent='The flagship lineup · Art by Giddy';el('piece').alt='Giddy’s eight Noggles designs, including gold RoseVines, orange RC Boxers and a holographic purple visor.';return}
  el('piece').alt=item.alt||item.title;el('piece').src=el('fullPiece').href=item.file;
  el('credit').textContent=item.title+' — '+item.artist;
  status.textContent='Artwork '+(n+1)+' of '+list.length;el('pauseReel').textContent=playing?'Pause':'Play';
 }
 function step(dir){if(list.length){n=(n+dir+list.length)%list.length;show()}}
 el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1);el('pauseReel').onclick=()=>{playing=!playing;show()};
 async function load(){
  try{const response=await fetch('approved.json',{cache:'no-cache'});if(!response.ok)throw Error('Unavailable');
 const items=(await response.json()).filter(eligible);const current=list[n]?.id;list=items;n=Math.max(0,list.findIndex(t=>t.id===current));show()}
  catch{list=[];show();status.textContent='The reel is temporarily unavailable. Explore the original lineup by Giddy.'}
 }
 load();document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
 setInterval(()=>{if(!document.hidden&&playing&&list.length>1)step(1)},6500);
}
})();
