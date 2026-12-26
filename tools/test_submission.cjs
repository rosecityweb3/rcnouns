const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const code=fs.readFileSync('reel.js','utf8');
const ui=(file)=>Object.fromEntries([...fs.readFileSync(file,'utf8').matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],{value:'',textContent:'',checked:false,focus(){},select(){},addEventListener(type,fn){this[type]=fn}}]));
test('message is private, supports consent, rejects empty proof and invalid hashes',async()=>{
 const d=ui('submit.html');let copied='';
 const document={getElementById:id=>d[id]};
 vm.runInNewContext(code,{document,navigator:{clipboard:{writeText:t=>{copied=t}}}});
 await d.copyEntry.onclick();assert.equal(copied,'');
 d.creditLine.value='Test';d.entryName.value='Test art';d.mintReceipt.value='bad';
 await d.copyEntry.onclick();assert.equal(copied,'');
 d.mintReceipt.value='0x'+'1'.repeat(64);await d.copyEntry.onclick();
 assert.match(copied,/keep my entry off/);assert.ok(copied.includes(d.mintReceipt.value));
 d.permission.checked=true;d.entryPrep.input();assert.equal(d.entryDraft.hidden,true);
 d.mintReceipt.value='https://example.org/receipt';await d.copyEntry.onclick();
 assert.match(copied,/if approved/);assert.ok(copied.includes('Test art'));
});
test('only consented approvals render, fallback appears on removal',async()=>{
 const d=ui('contest.html'),document={getElementById:id=>d[id],addEventListener(type,fn){this[type]=fn}};
 let list=[{id:'ok',file:'reel/ok.webp',approved:true,consent:true,artist:'QA',title:'Art'}];
 list.unshift({...list[0],artist:'pending',approved:false},{...list[0],artist:'private',consent:false});
 vm.runInNewContext(code,{document,matchMedia:()=>({matches:true}),setInterval(){},fetch:async()=>({ok:true,json:async()=>list})});
 await new Promise(setImmediate);assert.equal(d.credit.textContent,'Art — QA');assert.equal(d.controls.hidden,true);
 list=[];document.visibilitychange();await new Promise(setImmediate);assert.equal(d.piece.src,'lineup.webp');
});
