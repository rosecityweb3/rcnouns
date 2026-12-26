"""Offline smoke tests. No sample row is shipped to the calendar."""
import import_events as app
import json, unittest
from unittest.mock import patch
from pathlib import Path
from tempfile import TemporaryDirectory

class Calendar(unittest.TestCase):
 def event(self,**kw):
  obj=dict(name='Illustration workshop',startDate='2027-07-12T18:00:00Z',endDate='2027-07-12T19:30:00Z',
   url='https://luma.com/demoevent?tracking=omit',location={'name':'Example','address':{'addressLocality':'Portland','addressRegion':'OR'}})
  obj.update(kw);obj['@type']='Event'
  return '<script type="application/ld+json">'+json.dumps({'@graph':[obj]})+'</script>'
 def rows(self,**kw):return app.from_html('Luma',self.event(**kw),'https://luma.com/portland')[0]
 def test_offset_and_dedup(self):
  row,=self.rows()
  self.assertEqual([row['time'],row['until'],row['url']],['11:00','12:30','https://luma.com/demoevent'])
  self.assertEqual(app.merge([row,row]),[row])
 def test_remove(self):
  for item in [dict(startDate='2028-01-01',endDate=None),dict(eventStatus='https://schema.org/EventCancelled'),dict(url='https://luma.com@other.example/a'),dict(url='javascript:foo'),dict(location='Portland, Maine'),dict(name='private painting class'),dict(name='Mortgage refinancing'),dict(location='Paris, France')]:
   self.assertFalse(self.rows(**item))
 def test_ical(self):
  raw='BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Art workshop\nDTSTART;VALUE=DATE:20270402\nDTEND;VALUE=DATE:20270405\nLOCATION:Portland\\, OR\nURL:https://calagator.org/events/1\nEND:VEVENT\nEND:VCALENDAR'
  row,=app.from_ics('Calagator',raw)
  self.assertEqual(row['end'],'2027-04-04')
  self.assertEqual(app.from_ics('Calagator',raw.replace('SUMMARY:', 'STATUS:CANCELLED\nSUMMARY:')),[])
 def test_meetup(self):
  link='https://www.meetup.com/portland-art-happy-hour-meetup/events/123/'
  with patch.object(app,'get',side_effect=['<a href="'+link+'">Event</a>',self.event(url=link)]):
   row,=app.pull('Meetup');self.assertEqual(row['source'],'Meetup')
 def test_retain_on_failure(self):
  with TemporaryDirectory() as directory, patch.object(app,'ROOT',Path(directory)),patch.object(app,'pull',side_effect=TimeoutError),patch.object(app,'SOURCES',{'Luma':app.SOURCES['Luma']}):
   path=Path(directory)/'city-events.json'
   data=self.rows();path.write_text(json.dumps(data));app.main()
   self.assertEqual(json.loads(path.read_text()),data)
if __name__=='__main__':unittest.main()
