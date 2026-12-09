"""Gera a imagem de prévia de compartilhamento (Open Graph, 1200x630).

Uso: python tools/og_image.py site/assets/img <pasta-com-fontes-ttf> site/og.jpg
Fontes: Kreon[wght].ttf, Raleway[wght].ttf e AveriaSerifLibre-LightItalic.ttf (Google Fonts, OFL), salvas como Kreon.ttf, Raleway.ttf e AveriaLI.ttf."""
import os, sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

A, FONTS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
W, H = 1200, 630
V9, CREME, AREIA, OURO = (9, 74, 59), (245, 238, 210), (200, 185, 135), (178, 151, 77)


def font(name, size, var=None):
    f = ImageFont.truetype(f'{FONTS}/{name}', size)
    if var:
        try:
            f.set_variation_by_name(var)
        except Exception:
            pass
    return f


# fundo verde com gradiente radial
img = Image.new('RGB', (W, H), V9)
glow = Image.new('L', (W, H), 0)
ImageDraw.Draw(glow).ellipse((560, -260, 1460, 640), fill=255)
glow = glow.filter(ImageFilter.GaussianBlur(160))
img = Image.composite(Image.new('RGB', (W, H), (20, 97, 77)), img, glow)
d = ImageDraw.Draw(img, 'RGBA')
# pattern oficial do Brand Book (pág. 42): ladrilho sem emenda em tools/data, opacidade baixa
TILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'pattern-brandbook-tile.png')
tile = Image.open(TILE).convert('L').point(lambda v: v * 0.075)
pat = Image.new('L', (W, H), 0)
for ty in range(-40, H, tile.height):
    for tx in range(-30, W, tile.width):
        pat.paste(tile, (tx, ty))
img = Image.composite(Image.new('RGB', (W, H), CREME), img, pat)
d = ImageDraw.Draw(img, 'RGBA')


def arch(photo, w, h, cx_frac, top_frac):
    im = Image.open(photo).convert('RGB')
    s = max(w / im.width, h / (im.height * (1 - top_frac)))
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    left = int(im.width * cx_frac - w / 2)
    top = int(im.height * top_frac)
    im = im.crop((left, top, left + w, top + h))
    m = Image.new('L', (w, h), 0)
    md = ImageDraw.Draw(m)
    md.ellipse((0, 0, w, w), fill=255)
    md.rounded_rectangle((0, w // 2, w, h), radius=14, fill=255)
    md.rectangle((0, w // 2, w, h - 14), fill=255)
    return im, m


def place(im, m, x, y, ring=6):
    w, h = im.size
    sh = Image.new('L', (W, H), 0)
    sh.paste(m, (x + 10, y + 26))
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    base = img.copy()
    base.paste(Image.new('RGB', (W, H), (0, 0, 0)), (0, 0), sh.point(lambda v: v * 0.5))
    rm = m.resize((w + ring * 2, h + ring * 2))
    base.paste(Image.new('RGB', rm.size, CREME), (x - ring, y - ring), rm)
    base.paste(im, (x, y), m)
    return base


ri, rm = arch(f'{A}/raizes-fachada.jpg', 250, 372, 0.52, 0.20)
pi, pm = arch(f'{A}/premium-fachada.jpg', 222, 330, 0.53, 0.14)
img = place(ri, rm, 664, 158)
d = ImageDraw.Draw(img, 'RGBA')
d.arc((664 + 22 - 1, 158 + 18 - 1, 664 + 22 + 250, 158 + 18 + 250), 180, 360, fill=OURO, width=2)
img = place(pi, pm, 900, 232)
d = ImageDraw.Draw(img, 'RGBA')

# nuvens creme na base
for cx, cy, r in [(760, 640, 70), (840, 610, 56), (930, 650, 80), (1040, 628, 60), (1130, 650, 76), (640, 660, 60)]:
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=CREME)

# textos
x0 = 72
f_eyebrow = font('Raleway.ttf', 19, 'ExtraBold')
f_title = font('Kreon.ttf', 82, 'SemiBold')
f_sub = font('AveriaLI.ttf', 34)
f_small = font('Raleway.ttf', 20, 'Bold')
y = 150


def spaced(text, xy, f, fill, spacing):
    x, yy = xy
    for ch in text:
        d.text((x, yy), ch, font=f, fill=fill)
        x += d.textlength(ch, font=f) + spacing


spaced('CAMPOS DO JORDÃO · CAPIVARI', (x0, y), f_eyebrow, AREIA, 4)
d.text((x0, y + 44), 'Pousadas', font=f_title, fill=CREME)
d.text((x0, y + 128), "D'Biagy", font=f_title, fill=CREME)
d.text((x0, y + 236), 'Duas experiências no', font=f_sub, fill=AREIA)
d.text((x0, y + 278), 'coração do Capivari', font=f_sub, fill=AREIA)
d.line((x0, y + 354, x0 + 56, y + 354), fill=OURO, width=3)
d.text((x0, y + 372), 'D’Biagy Raízes  ·  D’Biagy Premium', font=f_small, fill=(219, 229, 222))
img.save(OUT, quality=88, optimize=True, progressive=True)
print('ok', OUT)
