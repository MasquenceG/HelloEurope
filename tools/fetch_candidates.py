#!/usr/bin/env python3
"""Récupère dans le Wiktionnaire anglais les candidats de traduction des 4 mots.

Source : https://en.wiktionary.org (tables de traduction, texte sous CC BY-SA).
Sortie : data/sources/candidates.json  (brut, avant choix éditorial).

Usage : python3 tools/fetch_candidates.py
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "sources" / "candidates.json"
UA = "hello-europe-data/0.1 (https://github.com/MasquenceG/hello-europe; maxgo92400@gmail.com)"

# mot -> pages du Wiktionnaire anglais (par ordre de priorité) et sens retenu.
# Chaque page est interrogée ; le choix éditorial se fait ensuite dans build_words.py.
WORDS = {
    "bonjour": [("good day", "greeting between sunrise and sunset"),
                ("good morning", None), ("hello", "greeting")],
    "merci": [("thank you", "an expression of gratitude")],
    "sil-vous-plait": [("please", "interjection to make a polite request")],
    "au-revoir": [("goodbye", None)],
}

# pays -> codes de langue Wiktionnaire acceptés pour ce pays
LANGS = {
    "DE": ["de"], "BG": ["bg"], "HR": ["hr", "sh"], "DK": ["da"], "ES": ["es"],
    "EE": ["et"], "FI": ["fi"], "FR": ["fr"], "GR": ["el"], "HU": ["hu"],
    "IS": ["is"], "IT": ["it"], "LV": ["lv"], "LT": ["lt"], "LU": ["lb"],
    "MT": ["mt"], "NO": ["nb", "no"], "NL": ["nl"], "PL": ["pl"], "PT": ["pt"],
    "RO": ["ro"], "SK": ["sk"], "SI": ["sl"], "SE": ["sv"], "CZ": ["cs"],
    "CH": ["rm", "rm-sursilv", "rm-vallader", "rm-puter", "rm-surmiran", "rm-sutsilv"],
}
CODE_TO_COUNTRY = {c: k for k, v in LANGS.items() for c in v}

TEMPLATE = re.compile(r"\{\{(tt\+?|t\+?|t-check|t-needed)\|([^|}]+)\|([^|}]*)((?:\|[^}]*)?)\}\}")
SENSE = re.compile(r"\{\{trans-top\|([^}]*)\}\}")


def fetch(title: str) -> str:
    url = "https://en.wiktionary.org/w/index.php?" + urllib.parse.urlencode(
        {"title": title, "action": "raw"})
    for attempt in range(6):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"trop de 429 pour {title}")


def parse(wikitext: str) -> list[dict]:
    """Retourne une liste d'items {sense, code, term, tr, extra} de la section Translations."""
    # on ne garde que la partie anglaise
    m = re.search(r"==English==(.*?)(?:\n==[^=]|\Z)", wikitext, re.S)
    english = m.group(1) if m else wikitext
    items = []
    sense = ""
    for line in english.splitlines():
        s = SENSE.search(line)
        if s:
            sense = s.group(1)
        for t in TEMPLATE.finditer(line):
            kind, code, term, rest = t.groups()
            if code not in CODE_TO_COUNTRY:
                continue
            params = [p for p in rest.split("|") if p]
            tr = next((p[3:] for p in params if p.startswith("tr=")), None)
            items.append({
                "sense": sense, "code": code, "term": term, "tr": tr,
                "has_entry": kind.endswith("+"),
            })
    return items


def main() -> int:
    result = {}
    for word_id, pages in WORDS.items():
        result[word_id] = []
        for title, sense in pages:
            print(f"{title} ...", file=sys.stderr)
            items = parse(fetch(title))
            if sense:
                items = [i for i in items if i["sense"].startswith(sense)]
            elif items:
                # sans filtre : premier sens rencontré seulement
                first = items[0]["sense"]
                items = [i for i in items if i["sense"] == first]
            by_country: dict[str, list[dict]] = {}
            for it in items:
                by_country.setdefault(CODE_TO_COUNTRY[it["code"]], []).append(it)
            result[word_id].append({
                "page": title,
                "source": "https://en.wiktionary.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
                "candidates": by_country,
            })
            time.sleep(2)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"écrit {OUT}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
