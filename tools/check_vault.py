"""Read only. Test Safe deployment on both chains, never request a signature or log signers."""
import json, urllib.request, re
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
vault='0x51b31773446AFF76aCE85A76eC1a4296307ff0C1'
def read(url,method,args):
    assert method in ('eth_chainId','eth_getCode','eth_call')
    body=json.dumps(dict(id=1,jsonrpc='2.0',method=method,params=args)).encode()
    request=urllib.request.Request(url,body,{'Content-Type':'application/json','User-Agent':'RCNouns-public-site-check/1'})
    with urllib.request.urlopen(request,timeout=7) as f:
        return json.load(f)['result']
def check(pair):
    chain,url=pair
    try:
        assert int(read(url,'eth_chainId',[]),16)==chain
        if read(url,'eth_getCode',[vault,'latest']) in ('0x','0x0'):return 'undeployed'
        def call(selector):
            return read(url,'eth_call',[{'to':vault,'data':selector},'latest'])
        threshold=int(call('0xe75235b8'),16) # Safe.getThreshold()
        raw=call('0xa0e67e2b')[2:] # Safe.getOwners()
        assert int(raw[:64],16)==32
        count=int(raw[64:128],16)
        assert len(raw)==128+count*64 and 1<=threshold<=count
        owners=frozenset(int(raw[i:i+64],16) for i in range(128,len(raw),64))
        assert len(owners)==count and all(0<x<2**160 for x in owners)
        return (owners,threshold)
    except Exception:return 'unavailable'
def verify():
    pairs=[(1,'https://ethereum-rpc.publicnode.com'),(1,'https://eth.llamarpc.com'),
           (8453,'https://mainnet.base.org'),(8453,'https://base-rpc.publicnode.com')]
    with ThreadPoolExecutor(max_workers=4) as pool:res=list(pool.map(check,pairs))
    def consensus(name,values):
        known=set(values)-{'unavailable'}
        v=next(iter(known)) if len(known)==1 else 'unknown or conflicting'
        print(name, 'active Safe interface' if isinstance(v,tuple) else v)
        return v if isinstance(v,tuple) else None
    eth=consensus('Ethereum',res[:2])
    base=consensus('Base',res[2:])
    print('Both Safe owner sets and thresholds match:',bool(eth and base==eth))
    return bool(eth),bool(eth and base==eth)
if __name__=='__main__':
    eth,base=verify()
    file=Path('_site/index.html')
    page=file.read_text()
    assert page.count(vault)==3
    if not eth:
        start=page.index('<div class="vaultBox">')
        stop=page.index('<p>See how contributions',start)
        page=page[:start]+'<p>Onchain giving is paused while we confirm the vault. <a href="https://x.com/RCNouns">Contact @RCNouns</a> for updates.</p>\n'+page[stop:]
        page=page.replace('<script defer src="vault.js"></script>','')
    elif not base:
        page=re.sub(r'<a href="https://basescan\.org/address/[^"]+".*?</a>','',page)
        page=page.replace('Choose a network above to view the address on its explorer.','Ethereum mainnet only. Do not send on Base.')
    file.write_text(page)
