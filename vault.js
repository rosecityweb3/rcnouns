(() => {
 const btn=document.querySelector('#copyVault'), address=document.querySelector('#vaultAddress'), msg=document.querySelector('#copyResult');
 btn.addEventListener('click', async () => {
   try {await navigator.clipboard.writeText(address.textContent.trim()); msg.textContent='Address copied.'}
   catch {const range=document.createRange();range.selectNodeContents(address);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);msg.textContent='Address selected. Use Copy.'}
 });
})();
