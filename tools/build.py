"""
Gera a pasta site/ a partir de src/.

Entradas:
  src/landing.dc.html   template da página (<x-dc>), CSS (<helmet>) e lógica (<script type="text/x-dc">)
  src/consent.html      banner e central de preferências de cookies (CSS + JS)
  src/integrations.css  ajustes de CSS para widgets de terceiros (Asksuite)
  tools/runtime.js      runtime de renderização do template

Saídas em site/:
  index.html            head (SEO/Open Graph), <template id="tpl"> e includes
  assets/css/landing.css, assets/css/consent.css, assets/css/integrations.css
  assets/js/runtime.js, assets/js/landing.js, assets/js/consent.js

Uso:
  python tools/build.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
SITE = os.path.join(ROOT, 'site')

SITE_URL = 'https://familiadbiagylp.vercel.app'
TITLE = "Pousadas D'Biagy no Capivari | Campos do Jordão"
DESCRIPTION = ("Duas pousadas no coração do Capivari, em Campos do Jordão: D'Biagy Raízes, "
               "aconchego suíço, e D'Biagy Premium, luxo provençal.")
# Proposta em homologação: remover noindex ao publicar no domínio oficial.
ROBOTS = 'noindex'

ASKSUITE_SRC = 'https://cdn.asksuite.com/infochat.js?dataConfig=https://control.asksuite.com/api/companies/rede-villa-dbiagy'


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def write(rel, text):
    path = os.path.join(SITE, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def parse_landing(text):
    xdc = re.search(r'<x-dc>(.*)</x-dc>', text, re.S).group(1)
    helmet = re.search(r'<helmet>(.*?)</helmet>', xdc, re.S).group(1)
    template = xdc.replace(re.search(r'<helmet>.*?</helmet>', xdc, re.S).group(0), '').strip()
    fonts = re.findall(r'<link[^>]+>', helmet)
    css = re.search(r'<style>(.*?)</style>', helmet, re.S).group(1).strip()
    m = re.search(r"<script type=\"text/x-dc\" data-dc-script data-props='(.*?)'>(.*?)</script>", text, re.S)
    props = json.loads(m.group(1).replace('&#39;', "'").replace('&amp;', '&'))
    defaults = {k: v.get('default') for k, v in props.items() if not k.startswith('$') and isinstance(v, dict)}
    return fonts, css, template, defaults, m.group(2).strip()


def parse_consent(text):
    css = re.search(r'<style>(.*?)</style>', text, re.S).group(1).strip()
    js = re.search(r'<script>(.*?)</script>', text, re.S).group(1).strip()
    return css, js


def head_meta():
    url = SITE_URL.rstrip('/')
    return '\n'.join([
        f'<title>{TITLE}</title>',
        f'<meta name="description" content="{DESCRIPTION}">',
        f'<meta name="robots" content="{ROBOTS}">',
        '<meta name="theme-color" content="#094a3b">',
        '<link rel="icon" type="image/svg+xml" href="favicon.svg">',
        '<link rel="apple-touch-icon" href="favicon.svg">',
        '<meta property="og:type" content="website">',
        '<meta property="og:locale" content="pt_BR">',
        "<meta property=\"og:site_name\" content=\"Família D'Biagy\">",
        f'<meta property="og:title" content="{TITLE}">',
        f'<meta property="og:description" content="{DESCRIPTION}">',
        f'<meta property="og:url" content="{url}/">',
        f'<meta property="og:image" content="{url}/og.jpg">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        "<meta property=\"og:image:alt\" content=\"Fachadas da D'Biagy Raízes e da D'Biagy Premium em molduras de arco\">",
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{TITLE}">',
        f'<meta name="twitter:description" content="{DESCRIPTION}">',
        f'<meta name="twitter:image" content="{url}/og.jpg">',
    ])


def main():
    fonts, css, template, defaults, logic = parse_landing(read(SRC, 'landing.dc.html'))
    consent_css, consent_js = parse_consent(read(SRC, 'consent.html'))

    write('assets/css/landing.css', css + '\n')
    write('assets/css/consent.css', consent_css + '\n')
    write('assets/css/integrations.css', read(SRC, 'integrations.css'))
    write('assets/js/runtime.js', read(ROOT, 'tools', 'runtime.js'))
    write('assets/js/landing.js', f'window.LANDING_PROPS = {json.dumps(defaults)};\n\n{logic}\n')
    write('assets/js/consent.js', consent_js + '\n')

    html = f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{head_meta()}
{chr(10).join(fonts)}
<link rel="stylesheet" href="assets/css/landing.css">
<link rel="stylesheet" href="assets/css/consent.css">
<link rel="stylesheet" href="assets/css/integrations.css">
<script defer src="assets/js/runtime.js"></script>
<script defer src="assets/js/landing.js"></script>
<script defer src="assets/js/consent.js"></script>
</head>
<body>
<div id="root"></div>
<template id="tpl">
{template}
</template>
<script id="script-infochat" defer src="{ASKSUITE_SRC}"></script>
</body>
</html>
"""
    write('index.html', html)

    missing = [p for p in sorted(set(re.findall(r'assets/img/([^"\')\s]+)', template + css)))
               if not os.path.exists(os.path.join(SITE, 'assets', 'img', p))]
    if missing:
        raise SystemExit('Imagens ausentes em site/assets/img: ' + ', '.join(missing))
    print('site/ gerado com sucesso')


if __name__ == '__main__':
    main()
