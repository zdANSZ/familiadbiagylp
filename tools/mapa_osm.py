"""Gera o mapa ilustrado do Capivari (SVG) a partir de um export do OpenStreetMap (Overpass API, formato JSON com geometria).

Uso: python tools/mapa_osm.py tools/data/osm-capivari.json site/assets/img/mapa-capivari.svg"""
import json, math, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
out = sys.argv[2]
LAT0, LON0 = -22.7219216, -45.5711241   # esquina Av. Macedo Soares x R. Sen. João Sampaio
MPP = 1.25
W, H = 1600, 900
OX, OY = 560, 650   # onde a esquina das pousadas fica no desenho (deixa o lago e o centro a nordeste visíveis)
K = math.cos(math.radians(LAT0)) * 111320


def P(la, lo):
    return (OX + (lo - LON0) * K / MPP, OY - (la - LAT0) * 110540 / MPP)


def pts(g):
    return [P(p['lat'], p['lon']) for p in g]


def path(ps, close=False):
    s = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in ps)
    return s + ('Z' if close else '')


def length(ps):
    return sum(math.dist(ps[i], ps[i + 1]) for i in range(len(ps) - 1))


ROADS = {'secondary': (15, '#fffaf0'), 'tertiary': (13, '#fffaf0'), 'tertiary_link': (9, '#fffaf0'),
         'unclassified': (9, '#fffaf0'), 'residential': (9, '#fffaf0'), 'pedestrian': (9, '#f7ecd2'),
         'service': (5, '#fffaf0'), 'track': (4, '#fffaf0')}
L = {'park': [], 'water': [], 'river': [], 'casing': [], 'road': [], 'foot': [], 'rail': [], 'aerial': [], 'bld': []}
labels = {}
for e in d['elements']:
    if e['type'] != 'way' or 'geometry' not in e:
        continue
    t = e.get('tags', {})
    ps = pts(e['geometry'])
    if t.get('leisure') in ('park', 'garden'):
        L['park'].append(path(ps, True))
    elif t.get('natural') == 'water':
        L['water'].append(path(ps, True))
        labels.setdefault('lago', ps)
    elif 'waterway' in t:
        L['river'].append((path(ps), 11 if t['waterway'] == 'river' else 5))
        if t.get('name') == 'Rio Capivari':
            labels.setdefault('rio', []).append(ps)
    elif 'railway' in t:
        L['rail'].append(path(ps))
        labels.setdefault('trem', []).append(ps)
    elif 'aerialway' in t:
        L['aerial'].append(ps)
    elif 'building' in t:
        L['bld'].append(ps)
    elif 'highway' in t:
        hw = t['highway']
        if hw in ROADS:
            w, c = ROADS[hw]
            L['casing'].append((path(ps), w + 3))
            L['road'].append((path(ps), w, c))
            if t.get('name'):
                labels.setdefault(t['name'], []).append(ps)
        elif hw in ('footway', 'path', 'steps'):
            L['foot'].append(path(ps))

svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">', '<defs>']
NAMES = [('Avenida Macedo Soares', 'AV. MACEDO SOARES'), ('Rua Senador João Sampaio', 'R. SEN. JOÃO SAMPAIO'),
         ('Rua Djalma Forjaz', 'R. DJALMA FORJAZ'), ('Avenida Emílio Ribas', 'AV. EMÍLIO RIBAS'),
         ('Avenida Doutor Januário Miraglia', 'AV. DR. JANUÁRIO MIRAGLIA'), ('Avenida Frei Orestes Girardi', 'AV. FREI ORESTES GIRARDI')]
tp = []
for i, (n, lab) in enumerate(NAMES):
    if n not in labels:
        continue
    ps = max(labels[n], key=length)
    ps = [p for p in ps if -50 < p[0] < W + 50 and -50 < p[1] < H + 50]
    if len(ps) < 2 or length(ps) < 140:
        continue
    if ps[0][0] > ps[-1][0]:
        ps = ps[::-1]
    svg.append(f'<path id="lb{i}" d="{path(ps)}"/>')
    tp.append((i, lab))
for nm in ('rio', 'trem'):
    if nm in labels:
        ps = max(labels[nm], key=length)
        ps = [p for p in ps if 0 < p[0] < W and 0 < p[1] < H]
        if len(ps) > 1:
            if ps[0][0] > ps[-1][0]:
                ps = ps[::-1]
            svg.append(f'<path id="lb_{nm}" d="{path(ps)}"/>')
svg.append('</defs>')
svg.append(f'<rect x="-400" y="-400" width="{W + 800}" height="{H + 800}" fill="#efe7c8"/>')
svg.append('<g fill="#d6e4cd" stroke="#c4d8bb" stroke-width="1">' + ''.join(f'<path d="{p}"/>' for p in L['park']) + '</g>')
svg.append('<g fill="none" stroke="#bfd8cf" stroke-linecap="round" stroke-linejoin="round">' + ''.join(f'<path d="{p}" stroke-width="{w}"/>' for p, w in L['river']) + '</g>')
svg.append('<g fill="#bfd8cf" stroke="#a8cabe" stroke-width="1.5">' + ''.join(f'<path d="{p}"/>' for p in L['water']) + '</g>')
svg.append('<g fill="none" stroke="#cdbf91" stroke-width="1.6" stroke-dasharray="3 4">' + ''.join(f'<path d="{p}"/>' for p in L['foot']) + '</g>')
svg.append('<g fill="none" stroke="#e0d2a3" stroke-linecap="round" stroke-linejoin="round">' + ''.join(f'<path d="{p}" stroke-width="{w}"/>' for p, w in L['casing']) + '</g>')
svg.append('<g fill="none" stroke-linecap="round" stroke-linejoin="round">' + ''.join(f'<path d="{p}" stroke-width="{w}" stroke="{c}"/>' for p, w, c in L['road']) + '</g>')
svg.append('<g fill="none"><g stroke="#8f7f58" stroke-width="5">' + ''.join(f'<path d="{p}"/>' for p in L['rail']) + '</g>'
           '<g stroke="#efe7c8" stroke-width="2" stroke-dasharray="7 7">' + ''.join(f'<path d="{p}"/>' for p in L['rail']) + '</g></g>')
for ps in L['aerial']:
    svg.append(f'<path d="{path(ps)}" fill="none" stroke="#2d785f" stroke-width="2.5" stroke-dasharray="2 8" stroke-linecap="round"/>')
    for x, y in (ps[0], ps[-1]):
        svg.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="#094a3b"/>')
    labels['aer'] = ps
# prédios com volume: cópias deslocadas para cima formam as paredes; a última é o telhado
bl = []
for ps in L['bld']:
    a = abs(sum(ps[i][0] * ps[i + 1][1] - ps[i + 1][0] * ps[i][1] for i in range(len(ps) - 1))) / 2
    bl.append((max(y for _, y in ps), ps, 4 + min(10, a / 120)))
bl.sort()
svg.append('<g stroke-linejoin="round">')
for _, ps, h in bl:
    for s in range(1, int(h) + 1, 2):
        svg.append(f'<path d="{path([(x, y - s) for x, y in ps], True)}" fill="#d3c394"/>')
    svg.append(f'<path d="{path([(x, y - h) for x, y in ps], True)}" fill="#ece3c2" stroke="#cbb986" stroke-width=".8"/>')
svg.append('</g>')
svg.append('<g font-family="Raleway, Arial, Helvetica, sans-serif" font-weight="800" font-size="12" letter-spacing="2.2" fill="#7a6327" stroke="#efe7c8" stroke-width="3" paint-order="stroke">')
for i, lab in tp:
    svg.append(f'<text dy="4"><textPath href="#lb{i}" startOffset="50%" text-anchor="middle">{lab}</textPath></text>')
svg.append('</g>')
svg.append('<g font-family="Georgia, Times New Roman, serif" font-style="italic" fill="#2d785f" stroke="#efe7c8" stroke-width="3" paint-order="stroke">')
if 'rio' in labels:
    svg.append('<text font-size="17" dy="-10"><textPath href="#lb_rio" startOffset="30%" text-anchor="middle">Rio Capivari</textPath></text>')
if 'trem' in labels:
    svg.append('<text font-size="14" dy="-9"><textPath href="#lb_trem" startOffset="62%" text-anchor="middle">Estrada de Ferro Campos do Jordão</textPath></text>')
if 'lago' in labels:
    xs = [p[0] for p in labels['lago']]
    ys = [p[1] for p in labels['lago']]
    svg.append(f'<text x="{sum(xs) / len(xs):.0f}" y="{max(ys) + 22:.0f}" font-size="18" text-anchor="middle">Lago Capivari</text>')
if 'aer' in labels:
    (x0, y0), (x1, y1) = labels['aer'][0], labels['aer'][-1]
    ang = math.degrees(math.atan2(y1 - y0, x1 - x0))
    if abs(ang) > 90:
        ang += 180
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    svg.append(f'<text x="{mx:.0f}" y="{my - 10:.0f}" font-size="15" text-anchor="middle" transform="rotate({ang:.1f} {mx:.0f} {my:.0f})">Teleférico · Morro do Elefante</text>')
svg.append('</g></svg>')
open(out, 'w', encoding='utf-8').write('\n'.join(svg))
print('bytes', sum(len(s) for s in svg), 'paths', sum(s.count('<path') for s in svg))
if L['aerial']:
    a = L['aerial'][0]
    print('aerial', [round(v) for v in a[0]], [round(v) for v in a[-1]])
if 'lago' in labels:
    print('lago', round(sum(p[0] for p in labels['lago']) / len(labels['lago'])), round(sum(p[1] for p in labels['lago']) / len(labels['lago'])))
