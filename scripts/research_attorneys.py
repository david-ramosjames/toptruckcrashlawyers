"""Collect public directory facts. New or changed records are staged for editorial review.

Run from the repository with:
  python -m pip install -r scripts/requirements.txt
  python scripts/research_attorneys.py --output ./research-run
  python scripts/research_attorneys.py --output ./research-run --export-reviewed data/attorneys.json
"""
import argparse
import hashlib
import json
import os
import re
import tempfile
import time
import unicodedata
from datetime import date
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
BOARD = "https://www.nbtalawyers.org"
ASSOCIATION = "https://www.apitlamerica.com"
BOT = "TopTruckCrashResearch"
STATES = {"CA": "California", "FL": "Florida", "GA": "Georgia", "IL": "Illinois", "TX": "Texas"}
BOARD_NAME = "National Board of Trial Advocacy"
ASSOCIATION_NAME = "Association of Plaintiff Interstate Trucking Lawyers of America"
TODAY = date.today().isoformat()


def compact(value):
    return " ".join(value.split())


def slug(value):
    folded = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", folded).strip("-")


def clean_link(value):
    if value and re.fullmatch(r"https?://[^\s]+", value, re.I):
        host = urlsplit(value).hostname
        if host and "." in host and not re.search(r"[%@]", value):
            return value
    return None


def save(path, data):
    path.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent,
                                     delete=False) as handle:
        json.dump(data, handle, indent=2, ensure_ascii=False)
        handle.write("\n")
    os.replace(handle.name, path)


def fingerprint(record):
    values = {k: v for k, v in record.items() if k not in {"checkedAt", "bioForReview"}}
    return hashlib.sha256(json.dumps(values, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


class PublicSource:
    """Same-host HTML only. Observe robots, published delays and HTTP failures."""
    def __init__(self, origin):
        self.origin = origin
        self.session = requests.Session()
        self.session.headers["User-Agent"] = f"{BOT}/1.0 (+https://toptruckcrashlawyers.com/methodology/)"
        r = self.session.get(origin + "/robots.txt", timeout=25, allow_redirects=False)
        if r.status_code != 404:
            r.raise_for_status()
            if r.status_code != 200:
                raise ValueError(f"Unavailable robots policy at {origin}")
        self.policy = RobotFileParser()
        self.policy.parse(r.text.splitlines() if r.status_code == 200 else [])
        self.delay = max(1.5, self.policy.crawl_delay(BOT) or 0)
        if r.status_code == 200:
            preamble = re.split(r"(?im)^User-agent\s*:", r.text, maxsplit=1)[0]
            standalone = re.search(r"(?im)^Crawl-delay:\s*(\d+)\s*$", preamble)
            if standalone:
                self.delay = max(self.delay, int(standalone.group(1)))
        self.previous = time.monotonic()

    def html(self, path, form=None):
        url = urljoin(self.origin + "/", path)
        if urlsplit(url).netloc != urlsplit(self.origin).netloc or not self.policy.can_fetch(BOT, url):
            raise ValueError(f"Blocked source: {url}")
        time.sleep(max(0, self.previous + self.delay - time.monotonic()))
        self.previous = time.monotonic()
        r = self.session.request("POST" if form else "GET", url, data=form, timeout=35, allow_redirects=False)
        r.raise_for_status()
        if r.status_code != 200 or "text/html" not in r.headers.get("Content-Type", ""):
            raise ValueError(f"Expected an HTML response from {url}. Received {r.status_code}.")
        return BeautifulSoup(r.content, "html.parser")


def field(element, selector):
    node = element.select_one(selector)
    return compact(node.get_text(" ", strip=True)) if node else ""


def flag_matches(candidates, profiles):
    def key(row):
        tokens = [word for word in slug(row["name"]).split("-")
                  if len(word) > 1 and word not in {"jr", "sr", "ii", "iii", "iv"}]
        return (row["stateCode"], tokens[0], tokens[-1]) if len(tokens) > 1 else None

    matches = {}
    for row in profiles:
        identity = key(row)
        if identity:
            matches.setdefault(identity, []).append(row["slug"])
    for row in candidates:
        row["possibleProfileSlugs"] = matches.get(key(row), [])


def association_candidates():
    source = PublicSource(ASSOCIATION)
    records = {}
    for code, state in STATES.items():
        path = f"/Public/Find-Members-Details.aspx?State={code}"
        page = source.html(path)
        name_fields = page.select('[id*="AttorneyGrid_"][id$="_Label2"]')
        if not name_fields:
            raise ValueError(f"Association listing unavailable for {code}.")
        for name_field in name_fields:
            row = name_field.find_parent("tr")
            def label(n):
                return field(row, f'[id$="_Label{n}"]')
            if label(5).strip(", ") != code:
                continue
            listed_name = label(2)
            surname, sep, first = listed_name.rpartition(", ")
            name = f"{first} {surname}" if sep else listed_name
            link = row.select_one("a[href]")
            record = {"name": name, "firm": label(3), "city": label(4), "state": state, "stateCode": code,
                      "sourceUrl": ASSOCIATION + path, "sourceLabel": ASSOCIATION_NAME,
                      "listedWebsite": clean_link(link["href"]) if link else None,
                      "checkedAt": TODAY, "verificationStatus": "needs-review"}
            records[(slug(name), code, slug(record["firm"]))] = record
    return sorted(records.values(), key=lambda r: (r["stateCode"], r["name"]))


def board_profiles():
    source = PublicSource(BOARD)
    page = source.html("/find-board-certified-attorney/", {"specialty[]":"Trucking", "searchtype":"name", "submit":""})
    cards = page.select(".atty-result")
    if not cards:
        raise ValueError("The Board's public specialty search returned no results.")
    results = []
    for card in cards:
        location = field(card, ".atty-city-state-zip")
        city, _, code = location.rpartition(", ")
        if code not in STATES or "Truck Accident Law" not in field(card, ".atty-state-and-cert"):
            continue
        path = card.select_one(".atty-name a")["href"].rstrip("/") + "/"
        if not re.fullmatch(r"/attorney-profile/\d+/", path):
            raise ValueError(f"Unexpected profile link {path}")
        doc = source.html(path)
        name, firm = field(doc, "h1.atty-name"), field(doc, "h2.atty-firm")
        if name != field(card, ".atty-name") or not firm:
            raise ValueError(f"Inconsistent identity at {path}")
        certification = next((item.get_text(strip=True) for item in doc.select(".atty_cert_list li")
                              if item.get_text(strip=True).startswith("Truck Accident Law")), None)
        if not certification:
            continue
        year = re.search(r"since (\d{4})\b", certification)
        address = field(doc, ".atty-addr")
        zip_match = re.search(rf"\b{code}\s+(\d{{5}})(?:-\d{{4}})?\s*$", address, re.I)
        link = doc.select_one(".atty-web a[href]")
        phone = field(doc, ".atty-contact .atty-phone")
        url = BOARD + path
        results.append({"slug":slug(name), "name":name, "firm":firm,"firmSlug":slug(firm),
                        "city":city.title() if city.isupper() else city,"stateCode":code,"state":STATES[code],
                        "sourceUrl":url,"sourceLabel":BOARD_NAME,"checkedAt":TODAY,"verificationStatus":"source-listed",
                        "website":clean_link(link["href"]) if link else None,"phone":phone or None,
                        "zip":zip_match.group(1) if zip_match else None,
                        "certifications":[{"name":"Truck Accident Law","issuer":BOARD_NAME,
                                           "since":int(year.group(1)) if year else None,"sourceUrl":url}],
                        "bioForReview":field(doc, ".atty-bio")})
    return results


def firm_profiles():
    specs = json.loads((ROOT / "scripts/firm-profiles.json").read_text(encoding="utf-8"))
    sources = {}
    records = []
    for item in specs:
        url = item["sourceUrl"]
        parsed = urlsplit(url)
        origin = f"{parsed.scheme}://{parsed.netloc}"
        if origin not in sources:
            sources[origin] = PublicSource(origin)
        doc = sources[origin].html(parsed.path)
        title = field(doc, "h1")
        body = compact(doc.get_text(" ", strip=True)).casefold()
        if (slug(title).replace("-", "") != slug(item["name"]).replace("-", "")
                or item["evidenceMarker"].casefold() not in body or item["city"].casefold() not in body):
            print(f"Review required for {url}.")
            continue
        city, code = item["city"], item["stateCode"]
        zipcode = re.search(rf"{re.escape(city)},?\s+(?:{code}|{STATES[code]})\s+(\d{{5}})", body, re.I)
        phone = doc.select_one('a[href^="tel:"]')
        records.append({"slug":slug(item["name"]),"name":item["name"],"firm":item["firm"],
                        "firmSlug":slug(item["firm"]),"city":city,"stateCode":code,"state":STATES[code],
                        "sourceUrl":url,"sourceLabel":item["firm"],"checkedAt":TODAY,"verificationStatus":"source-listed",
                        "website":url,"phone":phone["href"][4:] if phone else None,"zip":zipcode.group(1) if zipcode else None,
                        "certifications":[],"summary":item["summary"]})
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path, help="Local research staging directory")
    parser.add_argument("--export-reviewed", type=Path, help="Write published subset to this JSON file")
    args = parser.parse_args()
    candidates = association_candidates()
    profiles = board_profiles()
    # Biographies are reviewed at source and are never copied to the releasable data.
    staged = [{k:v for k,v in p.items() if k != "bioForReview"} for p in profiles]
    save(args.output / "board-candidates.json", staged)
    firm_rows = firm_profiles()
    save(args.output / "firm-candidates.json", firm_rows)
    staged.extend(firm_rows)
    flag_matches(candidates, staged)
    save(args.output / "research-candidates.json", candidates)
    print(f"Collected {len(candidates)} association candidates and {len(profiles)} Board profiles.")
    if not args.export_reviewed:
        return
    approved = json.loads((ROOT / "scripts" / "reviewed-profiles.json").read_text(encoding="utf-8"))
    public = []
    for row in staged:
        decision = approved.get(row["sourceUrl"])
        if decision and decision.get("fingerprint") == fingerprint(row):
            row.update(decision["editorial"])
            public.append(row)
    previous = json.loads(args.export_reviewed.read_text(encoding="utf-8")) if args.export_reviewed.exists() else []
    if {p["slug"] for p in previous} - {p["slug"] for p in public}:
        raise SystemExit("Previously published facts changed or disappeared. The existing export was preserved. Review staging before publishing.")
    if not public or len(public) != len({p["slug"] for p in public}):
        raise ValueError("Expected a non-empty export with distinct attorney slugs.")
    save(args.export_reviewed, sorted(public, key=lambda p:p["name"].casefold()))
    print(f"Exported {len(public)} editorially accepted source-listed profiles.")


if __name__ == "__main__":
    main()
