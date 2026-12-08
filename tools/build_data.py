import json, sys
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src))
S = 5  # units per degree
def pt(p): return f"{round((p[0]+180)*S)} {round((90-p[1])*S)}"
def ring(r):
    pts, last = [], None
    for p in r:
        s = pt(p)
        if s != last: pts.append(s); last = s
    return ("M" + "L".join(pts) + "Z") if len(pts) > 2 else ""
rows = []
for f in d['features']:
    p = f['properties']
    if p['CONTINENT'] in ('Antarctica', 'Seven seas (open ocean)'): continue
    g = f['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    path = "".join(ring(r) for poly in polys for r in poly)
    if not path: continue
    sovereign = p['TYPE'] in ('Sovereign country', 'Country')
    rows.append({"id": p['ADM0_A3'], "n": p['NAME_UK'] or p['NAME_RU'], "e": p['NAME'], "c": p['CONTINENT'],
                 "s": 1 if sovereign else 0, "d": path})
rows.sort(key=lambda r: r['n'])
open(out, 'w').write("window.COUNTRIES=" + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ";")
print(len(rows), sum(r['s'] for r in rows))
