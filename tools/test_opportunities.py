"""Offline checks for the public artist board importer."""
from datetime import datetime, timezone
from unittest import TestCase, main
from opportunities import parse, refresh, verify, discipline, details, SOURCES

NOW=datetime(2026,12,26,23,tzinfo=timezone.utc)
URL='https://poidh.xyz/base/bounty/1609'

class Board(TestCase):
    def test_listing_expiry_and_hosts(self):
        article='<article><h2><a href="https://racc.org/resources/listings/studio/">Art exhibition</a></h2><p><span>Deadline:</span> December 26, 2026</p></article>'
        self.assertEqual(len(parse('RACC',article,NOW)),1)
        self.assertFalse(parse('RACC',article,NOW.replace(day=27,hour=10)))
        self.assertFalse(parse('RACC',article.replace('racc.org','example.org'),NOW))
        with self.assertRaises(ValueError):details(URL.replace('poidh.xyz','example.org'))
    def test_closed_and_duplicate_boards(self):
        card='<a href="/base/bounty/1609"><h3>Draw your world</h3><p>An original illustration</p>0.001 ETH</a>'
        rows=parse('POIDH',card,NOW)
        self.assertEqual(rows[0]['url'],URL)
        self.assertFalse(parse('POIDH',card,NOW.replace(day=31)))
        result={name:dict(items=rows) for name in ('Gnars DAO','POIDH')}
        verify(result,[URL],lambda url:dict(url=url,acceptingClaims=False),NOW)
        self.assertTrue(all(not s['items'] for s in result.values()))
    def test_gnars(self):
        card='data-slot="card"><span>Open</span><h3>Skateboard design</h3><p>Make a poster</p><a href="/community/bounties/sopa/100">50 USDC</a>'
        self.assertEqual(parse('Gnars DAO',card,NOW)[0]['reward'],'50 USDC')
        self.assertFalse(parse('Gnars DAO',card.replace('sopa/100','sopa/9'),NOW))
        self.assertFalse(discipline('Paid test for an app','Submit your photo'))
    def test_fallback_preserves_timestamp(self):
        data={name:dict(checked='old',items=[]) for name in SOURCES}
        def offline(name):raise TimeoutError()
        self.assertEqual(refresh(data,offline,NOW),data)
if __name__=='__main__':main()
