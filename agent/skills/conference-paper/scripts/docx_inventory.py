"""Read-only Word inventory. Counts are for comparison, not layout validation."""
import hashlib
import json
import re
import sys
from zipfile import ZipFile
from xml.etree import ElementTree as ET

def inspect(path):
    with ZipFile(path) as z:
        root = ET.fromstring(z.read("word/document.xml"))
        tags = [e.tag.split("}")[-1] for e in root.iter()]
        paragraphs = ["".join(t.text or "" for t in p.iter() if t.tag.endswith("}t"))
                      for p in root.findall(".//{*}p")]
        media = {n: hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()
                 if n.startswith("word/media/") and not n.endswith("/")}
        comments = 0
        if "word/comments.xml" in z.namelist():
            comments = len(ET.fromstring(z.read("word/comments.xml")).findall("{*}comment"))
        return dict(path=path, paragraphs=len(paragraphs), tables=tags.count("tbl"),
                    drawings=tags.count("drawing"), equations=tags.count("oMath"),
                    sections=tags.count("sectPr"), comments=comments,
                    literal_single_citations=sorted({int(v) for p in paragraphs
                        for v in re.findall(r"\[([0-9]{1,5})\]", p)}), media=media)

def main():
    if len(sys.argv)<2:
        sys.exit("Usage: docx_inventory.py FILE.docx [FILE.docx ...]")
    failed = False
    for name in sys.argv[1:]:
        try:
            print(json.dumps(inspect(name), ensure_ascii=True))
        except Exception as exc:
            failed = True
            print(f"{name}: {exc}", file=sys.stderr)
    sys.exit(int(failed))

if __name__ == "__main__":
    main()
