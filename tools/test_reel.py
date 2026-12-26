import unittest,tempfile,json
from pathlib import Path
from reel import publish
class TestReel(unittest.TestCase):
 def setUp(self):
  t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup)
  self.root=Path(t.name);(self.root/'reel').mkdir()
  (self.root/'reel/test.webp').write_bytes((Path(__file__).resolve().parents[1]/'lineup.webp').read_bytes())
  self.row=dict(id='test',artist='Local QA',title='Example',alt='Frames',file='reel/test.webp',consent=True,approved=True)
 def run_case(self,rows,name):
  out=self.root/name;out.mkdir()
  (self.root/'approved.json').write_text(json.dumps(rows))
  publish(self.root,out)
  return json.loads((out/'approved.json').read_text())
 def test_approve_and_remove(self):
  self.assertEqual(self.run_case([self.row],'approved'),[self.row])
  self.assertTrue((self.root/'approved/reel/test.webp').is_file())
  self.assertEqual(self.run_case([],'removed'),[])
  self.assertFalse((self.root/'removed/reel/test.webp').exists())
 def test_no_private_or_unapproved(self):
  for i,bad in enumerate([dict(consent=False),dict(approved=False),dict(proof='private'),dict(file='../test.webp'),dict(artist='<img>')]):
   with self.assertRaises(ValueError):self.run_case([{**self.row,**bad}],str(i))
if __name__=='__main__':unittest.main()
