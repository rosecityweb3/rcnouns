'use strict';
// Empty until the organization approves each hosted destination. Never store payment keys here.
// An approved public store host and HTTPS URL must both match to show a shop link.
(()=>{
 const approved=Object.freeze({oneTime:'',monthly:'',storeHost:'',storeUrl:''});
 const byId=id=>document.getElementById(id);
 function check(raw,domain){
   if(!raw||!domain)return null;
   try{
     const u=new URL(raw);
     if(u.protocol!=='https:'||u.host!==domain||u.username||u.password)return null;
     return u;
   }catch{return null}
 }
 function external(u,text){
   const a=document.createElement('a');a.className='button orange';a.target='_blank';a.rel='noopener noreferrer';
   a.href=u.href;a.textContent=text;return a
 }
 const links=[['oneTime','Give once'],['monthly','Support monthly']].flatMap(([k,label])=>{
   const u=check(approved[k],'buy.stripe.com');
   return u&&!/^\/(?:test_|$)/.test(u.pathname)?[external(u,label)]:[]
 });
 if(links.length){
   const dest=byId('funding-links');
   dest.replaceChildren(...links);
   dest.parentElement.querySelector('p').textContent='Choose a hosted checkout below. The example amounts show possible fundraising totals.';
 }
 const store=check(approved.storeUrl,approved.storeHost);
 if(store)byId('shop-status').replaceChildren(external(store,'Visit the shop'));
})();
