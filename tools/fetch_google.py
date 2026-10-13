#!/usr/bin/env python3
"""Traduit les 4 mots depuis le français avec Google Traduction (point d'accès web non officiel).

Sert de CONTRE-VÉRIFICATION du Wiktionnaire, pas de source unique : traduction automatique,
conditions d'utilisation de Google à respecter (faible volume, usage ponctuel, pas de
republication brute). Sortie : data/sources/google.json, puis rapport d'écarts.

Usage : python3 tools/fetch_google.py
"""
import json
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "sources" / "google.json"
UA = "Mozilla/5.0 (compatible; hello-europe-data/0.1)"

FR = {"bonjour": "Bonjour", "merci": "Merci", "sil-vous-plait": "S'il vous plaît", "au-revoir": "Au revoir"}
# pays -> code Google. Le romanche (CH) n'existe pas dans Google Traduction ; FR est la langue source.
GOOGLE = {
    "DE": "de", "BG": "bg", "HR": "hr", "DK": "da", "ES": "es", "EE": "et", "FI": "fi",
    "GR": "el", "HU": "hu", "IS": "is", "IT": "it", "LV": "lv", "LT": "lt", "LU": "lb",
    "MT": "mt", "NO": "no", "NL": "nl", "PL": "pl", "PT": "pt", "RO": "ro", "SK": "sk",
    "SI": "sl", "SE": "sv", "CZ": "cs",
}


def translate(text: str, tl: str) -> dict:
    url = "https://translate.googleapis.com/translate_a/single?" + urllib.parse.urlencode(
        {"client": "gtx", "sl": "fr", "tl": tl, "dt": ["t", "rm"], "q": text}, doseq=True)
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                data = json.loads(r.read().decode("utf-8"))
            term = "".join(seg[0] for seg in data[0] if seg[0])
            rom = next((seg[2] for seg in data[0] if len(seg) > 2 and seg[0] is None and seg[2]), None)
            return {"term": term, "romanization": rom}
        except Exception:
            time.sleep(3 * (attempt + 1))
    return {"term": None, "romanization": None}


def norm(s: str | None) -> str:
    if not s:
        return ""
    d = unicodedata.normalize("NFD", s.casefold())
    return "".join(c for c in d if c.isalnum())


def main() -> int:
    res = {w: {} for w in FR}
    for w, fr in FR.items():
        for country, tl in GOOGLE.items():
            res[w][country] = translate(fr, tl)
            time.sleep(1)
        print(f"{w} ok", file=sys.stderr)
    OUT.write_text(json.dumps(res, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    # rapport d'écarts avec le Wiktionnaire
    print("\nÉcarts Google / Wiktionnaire (à relire) :")
    for w in FR:
        wk = {e["country"]: e for e in json.loads((ROOT / "data" / "words" / f"{w}.json").read_text(encoding="utf-8"))["entries"]}
        for c, g in res[w].items():
            e = wk.get(c, {})
            wt = e.get("native") or e.get("term")
            same = norm(g["term"]) == norm(wt) or norm(g["term"]) == norm(e.get("term"))
            if not same:
                print(f"{w:15} {c}  wiktionnaire={wt!s:28} google={g['term']!s:28} {g['romanization'] or ''}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
