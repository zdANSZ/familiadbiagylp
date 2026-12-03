"""Gera as versões web (1600 px) das fachadas e os recortes sem céu usados no efeito pop-out do hero.
Coordenadas dos polígonos em pixels de uma miniatura de 900 px de largura.

Uso: python tools/recorte_fachadas.py <pasta-com-fotos-originais> site/assets/img [raizes|premium]"""
import sys
from collections import deque
from PIL import Image, ImageOps, ImageDraw, ImageChops, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
W = 1600
F = W / 900


def sky_alpha(im, flood=True):
    w, h = im.size
    px = im.load()
    sky = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y][:3]
            mn, mx = min(r, g, b), max(r, g, b)
            sky[y * w + x] = 1 if ((b - r > 28) or (mn > 178 and b >= r - 4 and mx - mn < 46)) else 0
    if not flood:
        return Image.frombytes('L', (w, h), bytes(0 if v else 255 for v in sky))
    bg = bytearray(w * h)
    q = deque(i for i in range(w) if sky[i])
    for i in q:
        bg[i] = 1
    while q:
        i = q.popleft(); y, x = divmod(i, w)
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w:
                j = ny * w + nx
                if not bg[j] and sky[j]:
                    bg[j] = 1; q.append(j)
    return Image.frombytes('L', (w, h), bytes(0 if v else 255 for v in bg))


def poly_mask(size, pts):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).polygon([(x * F, y * F) for x, y in pts], fill=255)
    return m.filter(ImageFilter.GaussianBlur(1.2))


def keep_inside(alpha, zones):
    """zones: lista de (caixa, contorno) em px da imagem de 1600. Dentro da caixa, apaga tudo que
    estiver fora do contorno desenhado à mão (ex.: névoa colada na chaminé)."""
    for (x0, y0, x1, y1), poly in zones:
        m = Image.new('L', alpha.size, 255)
        d = ImageDraw.Draw(m)
        d.rectangle((x0, y0, x1, y1), fill=0)
        d.polygon(poly, fill=255)
        alpha = ImageChops.multiply(alpha, m.filter(ImageFilter.GaussianBlur(.6)))
    return alpha


def make(name, src, pts, flood, zones=()):
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    im.save(f'{OUT}/{name}.jpg', quality=84, optimize=True)
    # o recorte só precisa da parte de cima (acima do arco); trabalha numa faixa para ser rápido
    H = int(370 * F)   # cobre o topo do arco + a curva inteira, para a torre continuar sem emenda por cima dos "ombros" do arco
    top = im.crop((0, 0, W, H))
    a = sky_alpha(top, flood)
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    if zones:
        a = keep_inside(a, zones)
    full_a = Image.new('L', im.size, 255); full_a.paste(a, (0, 0))
    full_a = ImageChops.multiply(full_a, poly_mask(im.size, pts)).filter(ImageFilter.GaussianBlur(.7))
    cut = im.convert('RGBA'); cut.putalpha(full_a)
    cut.crop((0, 0, W, H)).save(f'{OUT}/{name}-recorte.webp', 'WEBP', quality=86, method=6)
    chk = Image.new('RGBA', (W, H), (230, 60, 160, 255)); chk.alpha_composite(cut.crop((0, 0, W, H)))
    chk.convert('RGB').resize((900, 370)).save(f'{OUT}/{name}-recorte-preview.jpg', quality=78)
    print(name, im.size)


only = sys.argv[3] if len(sys.argv) > 3 else None

# contorno da chaminé da Raízes (canos, chapéu e corpo) + telhado abaixo dela, em px da imagem de 1600
_z = [(128, 470), (125, 322), (118, 316), (124, 300), (128, 236), (117, 222), (163, 194), (164, 132), (190, 132), (190, 172),
      (209, 163), (209, 92), (235, 92), (235, 152), (336, 230), (326, 252), (326, 336), (405, 336),
      (405, 620), (0, 620), (0, 560), (75, 520)]
CHAMINE = [(755 + x / 4, 209 + y / 4) for x, y in _z]
CHAMINE_BOX = (755, 209, 755 + 100, 209 + 155)
# borda direita da torre da Premium (tira a árvore entre a torre e o beiral), em px da imagem de 1600
TORRE_P = [(942 + x, 355 + y) for x, y in [(0, 0), (36, 0), (64, 172), (100, 176), (101, 249), (0, 249)]]
TORRE_P_BOX = (942, 355, 1084, 604)
if only in (None, 'premium'):
    # só a torre pontiaguda (e a parede logo à esquerda dela) sai do arco
    make('premium-fachada', f'{SRC}/Fachada Limpa 01.jpg',
         [(412, 186), (476, 186), (526, 95), (531, 95), (566, 236), (586, 300), (588, 372), (438, 372), (436, 252), (412, 238)], True,
         zones=[(TORRE_P_BOX, TORRE_P)])
if only in (None, 'raizes'):
    # só a torre (chaminé, telhado e corpo da torre) sai do arco; as alas largas ficam dentro da moldura
    make('raizes-fachada', f'{SRC}/Fachada Raízes_01 (1).jpg',
         [(441, 133), (474, 126), (492, 142), (512, 150), (573, 214), (573, 240), (556, 246), (556, 372), (436, 372), (436, 246), (418, 240), (420, 198), (440, 188)], True,
         zones=[(CHAMINE_BOX, CHAMINE)])
