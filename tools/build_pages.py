"""Produce one static release, including only the reviewed public files."""
from pathlib import Path
import json,hashlib,os
ROOT=Path(__file__).resolve().parents[1]
def build(root=ROOT):
 out=root/'_site'
 out.mkdir(exist_ok=False)
 for file,expected in json.loads((root/'tools'/'public-files.json').read_text()).items():
  if Path(file).name!=file:raise ValueError(file)
  source=root/file
  if source.is_file():
   data=source.read_bytes()
  elif file.endswith('.mp4'):
   data=b''.join((root/'media'/(file+'.%02d'%i)).read_bytes() for i in range(2))
  else:raise FileNotFoundError(file)
  if file=='city-events.json':
   if not isinstance(json.loads(data),list):raise ValueError('Calendar must be a list')
  if expected and hashlib.sha256(data).hexdigest()!=expected:raise ValueError('Video mismatch: '+file)
  (out/file).write_bytes(data)
 # The existing daily Pages run also updates the public artist boards.
 if os.environ.get('GITHUB_EVENT_NAME') in ('schedule','workflow_dispatch','push'):
  from opportunities import refresh
  feed=out/'opportunities.json'
  feed.write_text(json.dumps(refresh(json.loads(feed.read_text())),ensure_ascii=False)+'\n')
 from reel import publish
 publish(root,out)
 print('Release built and video digests checked.',len(list(out.iterdir())),'public files.')
if __name__=='__main__':build()
