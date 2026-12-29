"""Collect public news metadata only; never reads private project records."""
import datetime as dt
import json
import pathlib
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

SOURCES = [
    ("OpenAI", ["https://openai.com/news/rss.xml"], {"openai.com", "www.openai.com"}, {"openai.com", "www.openai.com"}),
    ("GitHub", ["https://blog.github.com/changelog/feed/", "https://github.blog/changelog/feed/", "https://github.blog/changelog/all.atom", "https://github.blog/feed/", "https://github.com/blog.atom"], {"github.blog", "www.github.blog", "github.com", "blog.github.com"}, {"github.blog", "www.github.blog", "blog.github.com"}),
]
DEST = pathlib.Path("workspace/ax-feed.json")
LIMIT = 8_000_000
ATOM = "{http://www.w3.org/2005/Atom}"

def permitted(url, hosts):
    try:
        u = urllib.parse.urlsplit(url)
        return u.scheme == "https" and u.hostname in hosts and u.port in (None, 443) and not u.username and not u.password
    except ValueError:
        return False

class RestrictedRedirect(urllib.request.HTTPRedirectHandler):
    def __init__(self, hosts):
        self.hosts = hosts
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not permitted(newurl, self.hosts):
            raise ValueError("redirect outside approved hosts: "+str(urllib.parse.urlsplit(newurl).hostname))
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def parse_feed(data, name, hosts):
    if len(data)>LIMIT or b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
        raise ValueError("invalid or oversized XML")
    root = ET.fromstring(data)
    if root.tag == "rss":
        entries = [(x.findtext("title"), x.findtext("link"), x.findtext("pubDate")) for x in root.findall("./channel/item")[:100]]
    elif root.tag == ATOM+"feed":
        entries = [(x.findtext(ATOM+"title"), next((n.get("href") for n in x.findall(ATOM+"link") if n.get("rel","alternate")=="alternate"),None), x.findtext(ATOM+"published") or x.findtext(ATOM+"updated")) for x in root.findall(ATOM+"entry")[:100]]
    else:
        raise ValueError("unrecognized XML feed")
    items=[]
    for title, link, date in entries:
        title = " ".join((title or "").split())[:240]
        link = (link or "").strip()
        if not title or not permitted(link, hosts) or not date:
            continue
        try:
            try:
                stamp = parsedate_to_datetime(date)
            except (ValueError, TypeError, OverflowError):
                stamp = dt.datetime.fromisoformat(date.replace("Z","+00:00"))
            if not stamp.tzinfo:
                stamp = stamp.replace(tzinfo=dt.timezone.utc)
            date = stamp.astimezone(dt.timezone.utc).isoformat()
        except (ValueError, TypeError, OverflowError, AttributeError):
            continue
        items.append({"publisher":name,"title":title,"url":link,"date":date})
    if not items:
        raise ValueError("no valid dated articles")
    return items

def fetch_source(name, urls, redirect_hosts, link_hosts):
    for url in urls:
        try:
            opener=urllib.request.build_opener(RestrictedRedirect(redirect_hosts))
            with opener.open(urllib.request.Request(url, headers={"User-Agent":"Workspace-Public-Feed/1.1","Accept":"application/rss+xml, application/atom+xml, application/xml, text/xml, */*"}),timeout=20) as response:
                if not permitted(response.geturl(), redirect_hosts):
                    raise ValueError("unexpected source")
                data=response.read(LIMIT+1)
            items=parse_feed(data,name,link_hosts)
            print(f"{name}: {len(items)} valid articles")
            return items
        except (OSError, ValueError, ET.ParseError) as exc:
            print(f"{name}: {type(exc).__name__} ({exc})")
    return []

def collect():
    try:
        previous=json.loads(DEST.read_text(encoding="utf-8-sig")).get("items",[])
    except (OSError, ValueError, AttributeError):
        previous=[]
    items, failed = [], []
    for name, urls, redirect_hosts, link_hosts in SOURCES:
        fresh=fetch_source(name,urls,redirect_hosts,link_hosts)
        if fresh:
            items.extend(fresh)
        else:
            failed.append(name)
            items.extend(i for i in previous if isinstance(i,dict) and i.get("publisher")==name and i.get("title") and i.get("date") and permitted(i.get("url",""),link_hosts))
    if len(failed)==len(SOURCES):
        raise SystemExit("All sources failed; original snapshot retained.")
    # Give each publisher space while keeping the UI bounded at 20 links.
    unique={i["url"]:i for i in items}
    ordered=sorted(unique.values(),key=lambda i:i["date"],reverse=True)
    selected=[]
    active={i["publisher"] for i in ordered}
    limit=max(1,20//len(active))
    for name in active:
        selected.extend([i for i in ordered if i["publisher"]==name][:limit])
    seen={i["url"] for i in selected}
    selected.extend(i for i in ordered if i["url"] not in seen and len(selected)<20)
    selected=sorted(selected,key=lambda i:i["date"],reverse=True)[:20]
    DEST.write_text(json.dumps({"updated":dt.datetime.now(dt.timezone.utc).isoformat(),"failed":failed,"items":selected},ensure_ascii=True,indent=2)+"\n",encoding="utf-8")

if __name__=="__main__":
    collect()
