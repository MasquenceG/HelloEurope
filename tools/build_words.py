#!/usr/bin/env python3
"""Construit data/words/*.json à partir de data/sources/candidates.json.

Règle de choix (automatique, à relire) :
  1. pour chaque pays, on prend la première page source qui a un candidat
     (ordre de priorité de fetch_candidates.WORDS) ;
  2. on garde le premier terme de cette page, en écriture latine pour le croate ;
  3. `data/sources/overrides.json` impose un terme d'usage courant (clé mot -> pays -> terme),
     même absent de Wiktionary (source « manual ») ; à faire valider par un locuteur.
  4. la première lettre de chaque terme est mise en majuscule (début de phrase).
Le champ `reads` (« se lit ») n'est PAS produit ici : il est rédigé puis relu à la main.
Les entrées sont marquées status = "auto" tant qu'un locuteur ne les a pas validées.

Usage : python3 tools/build_words.py
"""
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "sources"
OUT = ROOT / "data" / "words"
UA = "hello-europe-data/0.1 (https://github.com/MasquenceG/hello-europe; maxgo92400@gmail.com)"

LANG_OF = {
    "DE": "de", "BG": "bg", "HR": "hr", "DK": "da", "ES": "es", "EE": "et", "FI": "fi",
    "FR": "fr", "GR": "el", "HU": "hu", "IS": "is", "IT": "it", "LV": "lv", "LT": "lt",
    "LU": "lb", "MT": "mt", "NO": "nb", "NL": "nl", "PL": "pl", "PT": "pt", "RO": "ro",
    "SK": "sk", "SI": "sl", "SE": "sv", "CZ": "cs", "CH": "rm",
}
FR_LABEL = {"bonjour": "Bonjour", "merci": "Merci", "sil-vous-plait": "S'il vous plaît", "au-revoir": "Au revoir"}
NON_LATIN = {"bg", "el"}


def strip_marks(term: str, lang: str) -> str:
    """Retire les accents toniques du Wiktionnaire (bg, hr), pas les lettres propres à la langue."""
    if lang not in ("bg", "hr", "sh", "sl"):
        return term
    d = unicodedata.normalize("NFD", term)
    d = "".join(c for c in d if unicodedata.category(c) != "Mn" or c in "̆̌")  # garde й, č, š...
    return unicodedata.normalize("NFC", d)


def clean(term: str) -> str:
    return re.sub(r"\[\[|\]\]", "", term).strip()


def is_latin(term: str) -> bool:
    return all(c.isalpha() is False or "LATIN" in unicodedata.name(c, "") for c in term)


CACHE_PATH = SRC / "xlit-cache.json"
CACHE = json.loads(CACHE_PATH.read_text(encoding="utf-8")) if CACHE_PATH.exists() else {}


def xlit(lang: str, term: str) -> str | None:
    key = f"{lang}|{term}"
    if key in CACHE:
        return CACHE[key]
    out = _xlit_remote(lang, term)
    if out:
        CACHE[key] = out
        CACHE_PATH.write_text(json.dumps(CACHE, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return out


def _xlit_remote(lang: str, term: str) -> str | None:
    text = "{{xlit|%s|%s}}" % (lang, term)
    url = "https://en.wiktionary.org/w/api.php?" + urllib.parse.urlencode(
        {"action": "expandtemplates", "text": text, "prop": "wikitext", "format": "json"})
    for attempt in range(6):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                out = json.loads(r.read().decode("utf-8"))["expandtemplates"]["wikitext"]
                return unicodedata.normalize("NFC", out)
        except Exception:
            time.sleep(5 * (attempt + 1))
    return None


def pick(pages: list[dict], country: str, override: str | None):
    for page in pages:
        items = page["candidates"].get(country, [])
        if country == "HR":  # croate : on veut l'écriture latine
            items = [i for i in items if is_latin(clean(i["term"]))]
        if override:
            items = [i for i in items if clean(i["term"]) == override] or items
        if items:
            return items[0], page
    return None, None


def cap(t: str | None) -> str | None:
    return t[:1].upper() + t[1:] if t else t


def main() -> int:
    candidates = json.loads((SRC / "candidates.json").read_text(encoding="utf-8"))
    ov_path = SRC / "overrides.json"
    overrides = json.loads(ov_path.read_text(encoding="utf-8")) if ov_path.exists() else {}
    OUT.mkdir(parents=True, exist_ok=True)
    for word_id, pages in candidates.items():
        entries = []
        for country, lang in LANG_OF.items():
            override = overrides.get(word_id, {}).get(country)
            item, page = pick(pages, country, override)
            if override and (not item or clean(item["term"]) != override):
                item, page = {"term": override}, {"source": "manual"}
            if not item:
                entries.append({"country": country, "lang": lang, "term": None, "status": "missing"})
                continue
            raw = strip_marks(clean(item["term"]), lang)
            entry = {
                "country": country, "lang": lang, "native": raw, "term": raw,
                "reads": None, "accept": [], "status": "auto", "source": page["source"],
            }
            if lang in NON_LATIN:
                entry["term"] = xlit(lang, raw) or None
                time.sleep(1)
            entry["term"] = cap(entry["term"])
            entry["native"] = cap(entry["native"])
            entries.append(entry)
        doc = {"id": word_id, "fr": FR_LABEL[word_id], "entries": entries}
        (OUT / f"{word_id}.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"{word_id}: {sum(1 for e in entries if e.get('term'))}/{len(entries)}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
