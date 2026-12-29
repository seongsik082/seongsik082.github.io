import unittest
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from collect_ax_feed import parse_feed, permitted

class TestFeed(unittest.TestCase):
    def test_rss_skips_invalid_items(self):
        data=b'<rss><channel><item><title>Bad</title><link>https://github.blog/bad/</link><pubDate>bad</pubDate></item><item><title>Valid</title><link>https://github.blog/good/</link><pubDate>Tue, 29 Dec 2026 02:00:00 +0000</pubDate></item><item><title>Unsafe</title><link>https://evil.invalid/</link><pubDate>Tue, 29 Dec 2026 02:00:00 +0000</pubDate></item></channel></rss>'
        self.assertEqual([i['title'] for i in parse_feed(data,'GitHub',{'github.blog'})],['Valid'])
    def test_atom(self):
        data=b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>News</title><link href="https://github.blog/news/" /><updated>2026-12-29T02:00:00Z</updated></entry></feed>'
        self.assertEqual(parse_feed(data,'GitHub',{'github.blog'})[0]['date'],'2026-12-29T02:00:00+00:00')
    def test_reject_doctype(self):
        with self.assertRaises(ValueError):
            parse_feed(b'<!DOCTYPE rss><rss/>','GitHub',{'github.blog'})
    def test_reject_untrusted_urls(self):
        for url in ('http://github.blog/a','https://github.blog.evil.invalid/a','https://user@github.blog/a','https://github.blog:123/a'):
            self.assertFalse(permitted(url,{'github.blog'}))

if __name__=='__main__':
    unittest.main()
