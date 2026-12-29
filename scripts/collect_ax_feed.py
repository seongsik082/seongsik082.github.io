"""Collect public news metadata only. No project or personal data is read."""
import datetime as dt
import json
import pathlib
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

SOURCES = [
    ("OpenAI", "https://openai.com/news/rss.xml", {"openai.com", "www.openai.com"}),
    ("GitHub", "https://github.blog/feed/", {"github.blog", "www.github.blog"}),
]
DEST = pathlib.Path("workspace/ax-feed.json")
def permitted(url, hosts):
    u = urllib.parse.urlsplit(url)
    return u.scheme == "https" and u.hostname in hosts and not u.username and not u.password

def collect():
    items, failed = [], []
    for name, url, hosts in SOURCES:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent":"Workspace-Public-Feed/1.0"}), timeout=20) as response:
                if not permitted(response.geturl(), hosts):
                    raise ValueError("Unexpected source")
                data = response.read(2_000_001)
            if len(data)>2_000_000 or b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
                raise ValueError("Invalid feed")
            root = ET.fromstring(data)
            for item in root.findall("./channel/item")[:30]:
                title = " ".join((item.findtext("title") or "").split())[:240]
                link = (item.findtext("link") or "").strip()
                if not title or not permitted(link, hosts):
                    continue
                stamp = parsedate_to_datetime(item.findtext("pubDate") or "")
                if not stamp.tzinfo:
                    stamp = stamp.replace(tzinfo=dt.timezone.utc)
                items.append({"publisher":name,"title":title,"url":link,"date":stamp.astimezone(dt.timezone.utc).isoformat()})
        except Exception as exc:
            print(name, type(exc).__name__)
            failed.append(name)
    if not items:
        raise SystemExit("No public news collected; original snapshot retained.")
    items = sorted({i["url"]:i for i in items}.values(), key=lambda i:i["date"],reverse=True)[:20]
    DEST.write_text(json.dumps({"updated":dt.datetime.now(dt.timezone.utc).isoformat(),"failed":failed,"items":items},ensure_ascii=True,indent=2)+"\n",encoding="utf-8")
if __name__=="__main__":
    collect()
