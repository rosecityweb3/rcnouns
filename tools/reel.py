"""Only consented, reviewed art belongs in this public repository."""
import json, re
from pathlib import Path

def publish(root, out):
    items=json.loads((root/'approved.json').read_text())
    if not isinstance(items,list):raise ValueError('Expected an approval list')
    safe=[]; seen=set()
    for item in items:
        fields={'id','artist','title','alt','file','consent','approved'}
        if set(item)!=fields or item['consent'] is not True or item['approved'] is not True:
            raise ValueError('Only approved, consented records may be added. Never commit submissions or mint receipts.')
        key=item['id']
        if not re.fullmatch('[a-z0-9-]{1,60}',key) or key in seen:raise ValueError('Bad or duplicate reel id')
        seen.add(key)
        for k,n in [('artist',60),('title',90),('alt',260)]:
            if not isinstance(item[k],str) or not (1<=len(item[k].strip())<=n) or re.search(r'[\r\n<>]|https?://|0x[0-9a-fA-F]{40}',item[k]):raise ValueError('Invalid public credit')
        if not re.fullmatch(r'reel/'+key+r'\.(png|jpe?g|webp|gif)',item['file']):raise ValueError('File must match the reel ID')
        path=root/item['file']
        if path.resolve().parent!=root.resolve()/'reel' or path.is_symlink() or path.stat().st_size>10000000:raise ValueError('Bad file')
        data=path.read_bytes()
        if not (data.startswith((b'\x89PNG\r\n\x1a\n',b'\xff\xd8\xff',b'GIF89a',b'GIF87a')) or (data.startswith(b'RIFF') and data[8:12]==b'WEBP')):raise ValueError('Expected image')
        (out/'reel').mkdir(exist_ok=True)
        (out/item['file']).write_bytes(data)
        safe.append(item)
    (out/'approved.json').write_text(json.dumps(safe,ensure_ascii=False)+'\n')
