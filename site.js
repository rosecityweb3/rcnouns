'use strict';
const one = (selector, el=document) => el.querySelector(selector);
const all = (selector, el=document) => [...el.querySelectorAll(selector)];
const nav=one('#nav'), menu=one('.menu');
function showMenu(open) {
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
}
menu.addEventListener('click',()=>showMenu(!nav.classList.contains('open')));
document.addEventListener('click',e=>{if(!menu.contains(e.target)) showMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){showMenu(false);menu.focus()}
});
const viewer=one('#viewer');
function display(src,title,detail){
  const img=one('#large');
  img.src=src;img.alt=detail;
  one('#art-title').textContent=title;
  one('#art-note').textContent=detail;
  viewer.showModal();
}
all('.showart').forEach(el=>el.addEventListener('click',()=>display(one('img',el).src,el.dataset.title,el.dataset.detail)));
all('dialog').forEach(d=>{
  one('.close',d).addEventListener('click',()=>d.close());
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
});
const amounts=all('.amounts button');
amounts.forEach(btn=>btn.addEventListener('click',()=>{
  amounts.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  const value=Number(btn.dataset.amount), count=value/25;
  one('#impact').textContent=count+' supporters giving $25 each would raise '+btn.textContent+'.';
}));
if(one('#note')){
const note=one('#note'), statusText=one('#copied');
note.addEventListener('input',()=>{statusText.textContent='Draft locally. This page sends nothing.'});
one('#copy').addEventListener('click',async()=>{
  if(!note.value.trim()){note.focus();statusText.textContent='Write a short note first.';return}
  try{await navigator.clipboard.writeText(note.value);statusText.textContent='Note copied. You can paste it into a message.'}
  catch{note.focus();note.select();statusText.textContent='Note selected. Use your device’s copy command.'}
});
}
