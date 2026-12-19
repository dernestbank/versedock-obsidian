"""Add the Strong Hebrew dictionary's headword fields to the exact CrossWire keys."""
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
PIN = "1f9659ea208f4c498843a0280dacb1448627c33ca77712642d8705793ab66061"
CROSSWIRE = "6896139e4cd631636a78b55493f6add1455a08d14ccbd1b8c42be15321214aae"
NOTICE = """Hebrew and Aramaic headwords, transliterations, pronunciation and word classes come from James Strong’s *A Concise Dictionary of the Words in the Hebrew Bible* (1894), edited by David Troidl and David Instone-Brewer. The Strong work in the XML header is marked Public Domain. Only matching Strong headword fields are used. TWOT references and the separately published JavaScript data are excluded.

[Open Scriptures XML source](https://github.com/openscriptures/strongs/blob/0acd2f251c2d35ff8db2dece4e0593979d3ac223/hebrew/StrongHebrewG.xml) · SHA-256 `""" + PIN + """`"""
PARTS = {"v": "Verb", "n": "Noun", "n-m": "Masculine noun", "n-f": "Feminine noun",
         "a": "Adjective", "adv": "Adverb", "prep": "Preposition", "inj": "Interjection",
         "n-pr": "Proper name", "n-pr-loc": "Place name", "n-pr-m": "Proper name", "n-pr-f": "Proper name"}


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()


def enrich(entries):
    # Keep the original text byte-for-byte, including the old transliteration.
    # Annotations refer to offsets in this text.
    base = {key: {"lemma": "", "transliteration": "", "text": item["text"]} for key, item in entries.items()}
    if hashlib.sha256(encode(base)).hexdigest() != CROSSWIRE:
        raise ValueError("Unexpected CrossWire dictionary. Review before adding headwords.")
    raw = (ROOT / ".research/StrongHebrewG.xml").read_bytes()
    if hashlib.sha256(raw).hexdigest() != PIN:
        raise ValueError("Unexpected Hebrew dictionary source")
    xml = ET.fromstring(raw)
    words = {}
    for record in xml.findall('.//{*}div[@type="entry"]'):
        word = record.find("{*}w").attrib
        key = word["ID"]
        if key in words or key != "H" + record.attrib["n"]:
            raise ValueError("Ambiguous Hebrew headword " + key)
        words[key] = word
    if words.keys() - base.keys() != {"H8483"} or base.keys() - words.keys():
        raise ValueError("Unexpected Strong number coverage")
    for key, entry in base.items():
        word = words[key]
        entry.update(lemma=word["lemma"], transliteration=word["xlit"], pronunciation=word["POS"])
        part = PARTS.get(word.get("morph"))
        if part:
            entry["partOfSpeech"] = part
    return base


if __name__ == "__main__":
    folder = ROOT / "library/strongs"
    data = encode(enrich(json.loads((folder / "H.json").read_bytes())))
    manifest = json.loads((folder / "manifest.json").read_bytes())
    record = next(item for item in manifest["files"] if item["file"] == "H.json")
    record.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    manifest["sources"]["StrongHebrewG"] = PIN
    notice = folder / "SOURCE-LICENSE.md"
    original = notice.read_text(encoding="utf-8")
    if NOTICE not in original:
        notice.write_text(original.replace("Source: https://", NOTICE + "\n\nSource: https://", 1), encoding="utf-8")
    (folder / "H.json").write_bytes(data)
    (folder / "manifest.json").write_bytes(encode(manifest))
    print(record)
