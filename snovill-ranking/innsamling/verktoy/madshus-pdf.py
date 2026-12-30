# Madshus Skimaraton (Gjøvik) er ikke på EQ Timing. Resultatlisten kommer som PDF fra NSF-Timing på
# https://madshusskimaraton.no/resultater/. Dette skriptet gjør PDF-en om til en løpsfil for rankingen.
#
# Bruk (pdftotext fra poppler):
#   pdftotext -bbox resultater.pdf resultater.bbox.html
#   python3 innsamling/verktoy/madshus-pdf.py resultater.bbox.html data/lop/2025-26/madshus-2026.json \
#       data/ranking-2026-27.json data/ranking-2025-26.json
# Rankingfilene brukes bare til å fullføre navn PDF-en har kuttet («Anders Daviknes-An…»).
# Endre LOP under for et nytt år. Filen i data/lop/<sesong>/ kopieres til Railway ved neste innsamling.
import re, html, json, sys, unicodedata

LOP = {
    "id": "madshus-2026", "kilde": "madshus", "navn": "Madshus Skimaraton", "arrangement": "Madshus Skimaraton 2026",
    "dato": "2026-02-15", "km": 36, "land": "NOR", "sted": "Øverby idrettspark, Gjøvik", "fis": False,
    "url": "https://madshusskimaraton.no/resultater/resultatliste-madshus-skimaraton-2026/", "hentet": "2026-12-30",
    }

t = open(sys.argv[1], encoding='utf8').read()
rader = {"M": [], "K": []}
status = {}
avkortet = []
klasse = None
for p in re.findall(r'<page[^>]*>(.*?)</page>', t, re.S):
    words = [(float(a), float(b), html.unescape(w)) for a, b, w in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="[\d.]+">(.*?)</word>', p)]
    rows = {}
    for x, y, w in words:
        rows.setdefault(round(y), []).append((x, w))
    kol = None
    for y in sorted(rows):
        r = sorted(rows[y])
        ord_ = [w for _, w in r]
        if "Klubb/Team" in ord_:
            kol = {w: x for x, w in r}
            kx, tx = kol["Klubb/Team"], kol["Løps-tid"]
            continue
        if kol is None or y > 770:
            continue
        if r[0][0] < 40 and ord_[0] in ("M", "K") and "km," in ord_:
            klasse = " ".join(ord_[:2])  # "M 17-18"
            kj = ord_[0]
            continue
        if ord_[:3] == ["Ikke", "i", "mål"]:
            continue
        if ord_[-1] in ("DNF", "DNS", "DSQ"):
            status[ord_[-1]] = status.get(ord_[-1], 0) + 1
            continue
        if not re.fullmatch(r"\d+", ord_[0]) or len(ord_) < 4:
            continue
        # plass, startnr, navn (til klubbkolonnen), klubb (til tidskolonnen), tid, diff
        rest = r[2:] if re.fullmatch(r"\d+", ord_[1]) else r[1:]
        navn = " ".join(w for x, w in rest if x < kx - 3)
        klubb = " ".join(w for x, w in rest if kx - 3 <= x < tx - 5)
        tid = next((w for x, w in rest if tx - 5 <= x < tx + 60), None)
        if not tid or not re.fullmatch(r"\d+(:\d\d){1,2}", tid):
            print("hopper over", ord_, file=sys.stderr); continue
        deler = [int(v) for v in tid.split(":")]
        sek = deler[0] * 3600 + deler[1] * 60 + deler[2] if len(deler) == 3 else deler[0] * 60 + deler[1]
        klubb = re.sub(r"^\s*(NOR)?\s*(/\s*(NOR)?)?\s*$", "", klubb).strip(" /")
        rad = [navn, klubb, None, sek * 10, None, None, None, None, klasse]
        if navn.endswith("…"):
            avkortet.append(rad)
        rader[kj].append(rad)

# Avkortede navn («Anders Daviknes-An…»): fullføres fra rankingene når ett navn passer
def fold(s):
    return unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()
kjente = {"M": set(), "K": set()}
for f in sys.argv[3:]:
    d = json.load(open(f))
    for kj in "MK":
        for p in d[kj]:
            kjente[kj].add((p[0], p[1]))
for kj in "MK":
    for rad in rader[kj]:
        if not rad[0].endswith("…"):
            continue
        start = fold(rad[0][:-1])
        treff = sorted({n for n, k in kjente[kj] if fold(n).startswith(start)})
        if len(treff) > 1:
            treff = sorted({n for n, k in kjente[kj] if fold(n).startswith(start) and rad[1] and fold(rad[1][:6]) in fold(k or "")}) or treff
        print(f"{rad[0]!r} ({rad[1]}) -> {treff}", file=sys.stderr)
        if len(treff) == 1:
            rad[0] = treff[0]
        else:
            rad[0] = rad[0][:-1].rstrip()
for kj in "MK":
    rader[kj].sort(key=lambda r: r[3])
    for r in rader[kj]:
        r.pop()  # klasse brukes ikke i lagringsformatet
json.dump({**LOP, "status": status, "res": {"M": rader["M"], "K": rader["K"]}}, open(sys.argv[2], "w"), ensure_ascii=False)
print(len(rader["M"]), "menn,", len(rader["K"]), "kvinner,", status, file=sys.stderr)
