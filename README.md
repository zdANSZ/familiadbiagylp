# Pousadas D'Biagy · Landing page

Landing page das pousadas **D'Biagy Raízes** e **D'Biagy Premium** (Capivari, Campos do Jordão).

- Produção atual (homologação): https://familiadbiagylp.vercel.app
- Página que esta LP substitui: https://familiadbiagy.com.br/pousadas-dbiagy/

Site estático, sem framework e sem etapa de bundling. A pasta `site/` é a versão final e pode ser publicada como está.

---

## Sumário

1. [Estrutura do repositório](#estrutura-do-repositório)
2. [Como rodar localmente](#como-rodar-localmente)
3. [Como gerar o build](#como-gerar-o-build)
4. [Arquitetura da página](#arquitetura-da-página)
5. [Seções da página](#seções-da-página)
6. [Componentes interativos](#componentes-interativos)
7. [Integrações de terceiros](#integrações-de-terceiros)
8. [Identidade visual](#identidade-visual)
9. [Imagens e ferramentas de geração](#imagens-e-ferramentas-de-geração)
10. [Publicação](#publicação)
11. [Checklist para o domínio oficial](#checklist-para-o-domínio-oficial)

---

## Estrutura do repositório

```
.
├── site/                        Build final (publicar esta pasta)
│   ├── index.html               Head (SEO, Open Graph), template da página e includes
│   ├── favicon.svg              Símbolo oficial da Família D'Biagy
│   ├── og.jpg                   Imagem de compartilhamento (1200×630)
│   └── assets/
│       ├── css/
│       │   ├── landing.css      Estilos da página
│       │   ├── consent.css      Banner e central de preferências de cookies
│       │   └── integrations.css Ajustes de posicionamento do widget Asksuite
│       ├── js/
│       │   ├── runtime.js       Renderizador do template (bindings, listas, condicionais, eventos)
│       │   ├── landing.js       Estado e comportamento da página (classe Component)
│       │   └── consent.js       Lógica do consentimento de cookies
│       └── img/                 Fotos, recortes, logos e mapa
│
├── src/                         Código-fonte
│   ├── landing.dc.html          Template + CSS + lógica da página em um único arquivo
│   ├── consent.html             CSS + JS do consentimento de cookies
│   └── integrations.css         CSS de integrações de terceiros
│
└── tools/
    ├── build.py                 Gera site/ a partir de src/
    ├── runtime.js               Fonte de site/assets/js/runtime.js
    ├── mapa_osm.py              Gera o mapa SVG a partir de dados do OpenStreetMap
    ├── recorte_fachadas.py      Gera as fotos web das fachadas e os recortes sem céu
    ├── og_image.py              Gera a imagem de compartilhamento
    └── data/osm-capivari.json   Export do OpenStreetMap usado pelo mapa
```

**Fluxo de edição:** altere os arquivos em `src/` e rode `python tools/build.py`. Os arquivos em `site/assets/css` e `site/assets/js` são gerados e não devem ser editados à mão, porque o próximo build os sobrescreve. A exceção é `site/assets/img/`, que guarda as imagens versionadas.

---

## Como rodar localmente

Requisito: Python 3.10+ (apenas a biblioteca padrão para servir e gerar o build).

```bash
python -m http.server 8080 --directory site
```

Acesse http://localhost:8080. A página precisa ser servida por HTTP; abrir o `index.html` direto do disco (`file://`) bloqueia parte dos recursos.

---

## Como gerar o build

```bash
python tools/build.py
```

O script:

1. lê `src/landing.dc.html` e separa o template (`<x-dc>`), o CSS (`<helmet><style>`), as fontes (`<helmet><link>`), os valores padrão das props (`data-props`) e a classe `Component` (`<script type="text/x-dc">`);
2. lê `src/consent.html` e separa CSS e JS;
3. grava `site/index.html` e os arquivos de `site/assets/css` e `site/assets/js`;
4. confere se toda imagem referenciada existe em `site/assets/img` (o build falha se faltar alguma).

Constantes no topo de `tools/build.py`:

| Constante      | Uso                                                             |
|----------------|-----------------------------------------------------------------|
| `SITE_URL`     | URL absoluta usada em `og:url`, `og:image` e `twitter:image`    |
| `TITLE`        | `<title>` e títulos de compartilhamento                         |
| `DESCRIPTION`  | `meta description` e descrições de compartilhamento             |
| `ROBOTS`       | Hoje `noindex` (homologação). Trocar para `index, follow` em produção |
| `ASKSUITE_SRC` | Script do Asksuite (empresa `rede-villa-dbiagy`)                |

---

## Arquitetura da página

A página é renderizada no cliente a partir de um template HTML:

```
index.html
 ├── <template id="tpl">   marcação da página com bindings {{...}}
 ├── runtime.js            DCLogic (base de estado) + renderizador
 └── landing.js            window.LANDING_PROPS + class Component extends DCLogic
```

**runtime.js** monta o DOM a partir do template e, a cada `setState`, aplica apenas as diferenças (atributos, textos, handlers) sobre os nós existentes. Isso preserva scroll de carrosséis, pointer capture do mapa e atributos controlados externamente (`data-rv`).

Sintaxe do template:

| Sintaxe                                   | Efeito                                                   |
|-------------------------------------------|----------------------------------------------------------|
| `{{caminho.valor}}`                       | Texto ou atributo; valor bruto quando o atributo é só o binding |
| `<sc-for list="{{lista}}" as="item">`     | Repetição; expõe `{{item}}` e `{{$index}}`               |
| `<sc-if value="{{condicao}}">`            | Renderização condicional                                 |
| `onClick="{{fn}}"`, `onScroll`, `onPointerDown`… | Eventos (camelCase)                               |
| `ref="{{fn}}"`                            | Recebe o elemento após cada render                       |

**landing.js** contém a classe `Component`:

- `state`: perfil selecionado, aba de suítes, item aberto do FAQ, zoom e posição do mapa, estado do menu e do painel do WhatsApp;
- `renderVals()`: devolve os dados e handlers consumidos pelo template (listas de suítes, benefícios, FAQ, perfis, transformações do mapa etc.);
- `componentDidMount()`: medições iniciais, listeners de resize e o gatilho da animação de revelação.

Props (`window.LANDING_PROPS`, valores padrão definidos em `data-props` no fonte):

| Prop           | Padrão  | Efeito                                              |
|----------------|---------|-----------------------------------------------------|
| `animarNuvens` | `true`  | Animação de deriva das nuvens                       |
| `parallax`     | `true`  | Paralaxe do hero com o mouse                        |
| `animarScroll` | `true`  | Revelação de elementos ao rolar                     |
| `modoCelular`  | `false` | Container com rolagem interna (pré-visualização em moldura de celular) |

> Como o conteúdo é montado via JavaScript, o HTML inicial não contém o texto da página. Para indexação ideal no domínio oficial, recomenda-se pré-renderizar o HTML (ver [checklist](#checklist-para-o-domínio-oficial)).

### Convenções de CSS

- Todas as classes usam o prefixo `db-`; o contêiner raiz é `.db`.
- Tokens em variáveis CSS no `.db` (cores, fontes); ver [Identidade visual](#identidade-visual).
- Breakpoints: `1100px` (tablet) e `720px` (mobile).
- `prefers-reduced-motion: reduce` desativa animações e transições.
- Efeitos que convivem com `transform` de hover usam as propriedades independentes `translate` e `scale`.

---

## Seções da página

| Âncora          | Seção                          | Conteúdo / comportamento                                              |
|-----------------|--------------------------------|-----------------------------------------------------------------------|
| `#inicio`       | Hero                           | Título, CTAs de reserva, fachadas em moldura de arco com recorte (pop-out) e paralaxe |
| `#reservar`     | Barra de reserva               | Pousada, datas, adultos e crianças                                    |
| `#pousadas`     | Qual D'Biagy combina           | Seletor de perfil (Crianças, Meu amor, Pais ou avós, Amigos) e cards das duas pousadas |
| `#cuidado`      | O cuidado D'Biagy              | Janela em arco: 9 diferenciais com foto, brasão, troca automática e contador |
| `#acomodacoes`  | Suítes                         | Abas Raízes/Premium, carrossel com setas, contador e barra de progresso |
| `#localizacao`  | Localização                    | Mapa 3D do Capivari (OpenStreetMap), pins das pousadas, endereços     |
| `#rota`         | Rota D'Biagy                   | Trajeto ilustrado (desktop) e linha do tempo (mobile)                 |
| `#forneria`     | Forneria D'Biagy               | Foto em arco de forno, 72 h de fermentação e carrossel com as pizzas da casa |
| `#avaliacoes`   | Avaliações                     | Ranking Tripadvisor, prêmios e menção na mídia                        |
| `#duvidas`      | Perguntas frequentes           | Acordeão e atalhos de WhatsApp                                        |
| —               | CTA final e rodapé             | Reserva, endereços, telefones e e-mails                               |

Links de reserva: `hbook.hsystem.com.br` (Raízes `companyId=5ce6f48cab41d424e0fc3fc9`, Premium `companyId=5cdec970ab41d41de48e8696`).

---

## Componentes interativos

**Hero (paralaxe e pop-out)**
- Cada camada (`.db-layer`) declara fatores `--mx`, `--my`, `--rx`, `--ry`; o JS atualiza `--px`/`--py` no `.db-stage` com easing por `requestAnimationFrame`, sem re-render.
- A moldura em arco usa a foto completa; por cima, `.db-pop` exibe o recorte sem céu (`*-recorte.webp`) apenas do topo da imagem até o fim da curva do arco. As variáveis `--iw`, `--ih`, `--il`, `--it`, `--ph` e `--r` controlam o enquadramento em cada breakpoint.

**Seletor de perfil**
- O objeto `FIT` em `renderVals()` define, para cada perfil, a pousada indicada (`main`) e o texto da outra. Nenhum card é ocultado: a indicada recebe `.is-match` e a outra `.is-alt`.

**Carrossel de suítes**
- Barra de rolagem nativa oculta; setas usam `scrollBy` e a barra de progresso é calculada no `onScroll`.

**Diferenciais (janela em arco)**
- Lista de 9 itens em `renderVals()` (`ben`): ícone, título, texto, foto e `alt`. O item ativo fica em `state.ben`; o anterior em `state.benPrev`, para a foto nova entrar por cima com `clip-path` (de baixo para cima) e leve zoom.
- O contorno dourado do arco é um `path` SVG com `pathLength="9"`; `stroke-dasharray: n 9` marca o progresso. O contador mostra `nn / 09`.
- Avanço automático a cada 6 s apenas com a seção visível (`IntersectionObserver`, limiar 35%) e com a aba ativa; pausa com o mouse sobre a seção; clique em um item reinicia a contagem. Com `prefers-reduced-motion` não há avanço automático.
- Mobile: arco no topo com pontos de progresso, brasões em linha rolável (o ativo é centralizado), título e texto abaixo; deslizar o dedo sobre a foto troca o item.
- As fotos de Boas-vindas, Café, Academia e Estacionamento são provisórias (fotos das suítes e fachadas); trocar pelos registros reais de cada serviço.

**Carrossel de pizzas (Forneria)**
- Mesmo padrão do carrossel de suítes (`pzRef`, `measurePz`, `prevPz`/`nextPz`), com 4 cards por vez no desktop, 3 no tablet e 1 com o próximo aparecendo no mobile.
- Fotos e receitas vêm do cardápio digital (`cardapio-web-five.vercel.app`); a lista fica em `renderVals()` (`pz`). O link "Ver cardápio completo" abre o cardápio.

**Mapa 3D**
- `mapa-capivari.svg` é desenhado em um plano com `perspective` + `rotateX(48deg)`.
- Zoom contínuo entre 0,8× e 3,5×: botões, duplo clique, pinça (pointer events), `wheel` + `ctrlKey` (pinch em trackpad no Chromium/Firefox) e `gesturechange` (Safari).
- Pins com rotação inversa e escala `1/zoom` para permanecerem verticais e com tamanho constante.
- `touch-action: pan-y`: no mobile, arrastar na vertical rola a página.

**Revelação no scroll**
- Seletores `.rv`, `.rv-head > *`, `.rv-grid > *`, `.rv-img`, `.rv-pop`.
- O `IntersectionObserver` é ativado somente após o primeiro evento de scroll; elementos já visíveis nunca são escondidos. Estados em `data-rv` (`wait` → `in` → `done`).

**WhatsApp**
- Botão flutuante (desktop, canto esquerdo) e botão da barra fixa (mobile) abrem um painel com as duas pousadas: Raízes `(12) 3669-3535` e Premium `(12) 3669-3536` (`api.whatsapp.com/send`).

**Mobile**
- Menu em tela cheia, barra fixa inferior com reserva das duas pousadas e WhatsApp, Rota em lista.

---

## Integrações de terceiros

| Integração | Onde | Observações |
|------------|------|-------------|
| **Asksuite** (assistente virtual) | `site/index.html` (`<script id="script-infochat">`), `assets/css/integrations.css` | O `id="script-infochat"` é obrigatório: o script do Asksuite localiza a própria tag por esse id para ler o `dataConfig`. No mobile, o botão é deslocado para cima da barra fixa. Fica oculto enquanto o consentimento de cookies está aberto. |
| **Consentimento de cookies** | `assets/js/consent.js`, `assets/css/consent.css` | Mesmas categorias e textos do CookieYes do site institucional (Necessário, Funcional, Analytics, Performance, Anúncios). A escolha fica em `localStorage` (`dbiagy-consentimento`) e é emitida no evento `dbiagy:consentimento` e em `window.dbiagyConsentimento`. |
| **Google Fonts** | `<link>` no head | Averia Serif Libre, Kreon e Raleway. |
| **OpenStreetMap** | `assets/img/mapa-capivari.svg` | Dados © colaboradores do OpenStreetMap (ODbL). A atribuição aparece no mapa. |

Exemplo de leitura do consentimento para condicionar tags:

```js
window.addEventListener('dbiagy:consentimento', (e) => {
  if (e.detail.analytics) { /* carregar GA / Clarity */ }
  if (e.detail.anuncios) { /* carregar pixels de anúncios */ }
});
```

---

## Identidade visual

Baseada no Brand Book D'Biagy v1.0.

| Token        | Cor       | Uso                                   |
|--------------|-----------|---------------------------------------|
| `--v9`       | `#094a3b` | Verde principal (Pantone 3435 C)      |
| `--v6`       | `#2d785f` | Verde médio (Pantone 555 C)           |
| `--v4`       | `#509b7d` | Verde claro (Pantone 7723 C)          |
| `--ouro`     | `#b2974d` | Dourado (Pantone 465 C)               |
| `--areia`    | `#c8b987` | Areia (Pantone 4525 C)                |
| `--terra`    | `#c97a56` | Terracota (Pantone 7618 C), seção Forneria |
| `--creme`    | `#f5eed2` | Creme (Pantone 7499 C)                |
| `--ouro-txt` | `#7a6327` | Dourado escurecido para texto sobre fundo claro (contraste AA) |

| Família              | Uso                          |
|----------------------|------------------------------|
| Kreon                | Títulos e subtítulos         |
| Averia Serif Libre   | Frases de destaque (itálico) |
| Raleway              | Textos corridos e rótulos    |

Elementos de apoio: pattern de arcos (CSS com `radial-gradient`), nuvens com o gradiente dourado do site institucional e ícones em formato de brasão bicolor.

---

## Imagens e ferramentas de geração

Todas as imagens publicadas estão em `site/assets/img/`:

| Arquivo | Origem |
|---------|--------|
| `raizes-fachada.jpg`, `premium-fachada.jpg` | Fotos originais das fachadas redimensionadas para 1600 px |
| `raizes-fachada-recorte.webp`, `premium-fachada-recorte.webp` | Recortes sem céu (efeito pop-out) |
| `raizes-suite-*.jpg`, `premium-suite-*.jpg` | Fotos das suítes do site institucional |
| `forneria-salao.webp`, `raizes-noite.png`, `raizes-fachada-rua.jpg`, `premium-fachada-noite.webp` | Site institucional |
| `forneria-pizza-*.webp` | Fotos do cardápio digital da Forneria, em WebP de 800 px |
| `logo-familia-dbiagy-claro.svg`, `logo-rota-dbiagy.svg` | Logos oficiais (estilos convertidos em atributos `fill`) |
| `mapa-capivari.svg` | Gerado por `tools/mapa_osm.py` |

Ferramentas (requerem Pillow: `pip install pillow`):

```bash
# Mapa do Capivari a partir do export do OpenStreetMap
python tools/mapa_osm.py tools/data/osm-capivari.json site/assets/img/mapa-capivari.svg

# Fachadas: versões web e recortes (as fotos originais em alta resolução não estão no repositório)
python tools/recorte_fachadas.py <pasta-com-fotos-originais> site/assets/img

# Imagem de compartilhamento (precisa das fontes .ttf do Google Fonts)
python tools/og_image.py site/assets/img <pasta-das-fontes> site/og.jpg
```

O enquadramento do mapa (centro na esquina da Av. Macedo Soares com a R. Senador João Sampaio, escala e área) é definido pelas constantes `LAT0`, `LON0`, `MPP`, `OX` e `OY` em `tools/mapa_osm.py`. As posições dos pins estão em `left`/`top` (%) nos elementos `.db-mpin` de `src/landing.dc.html`.

---

## Publicação

**Vercel (atual)**

```bash
vercel deploy site --prod
```

**Qualquer hospedagem estática / subpasta do WordPress**

Copiar o conteúdo de `site/` para o destino (ex.: `/pousadas-dbiagy/`). Os caminhos são relativos (`assets/...`, `favicon.svg`), exceto as URLs absolutas de Open Graph, que vêm de `SITE_URL`.

**Dentro do Elementor**

Inserir `site/index.html` como página de template em branco (Canvas), mantendo os arquivos de `assets/` acessíveis no servidor e ajustando os caminhos se a pasta mudar.

---

## Checklist para o domínio oficial

- [ ] Ajustar `SITE_URL` e trocar `ROBOTS` para `index, follow` em `tools/build.py`; rodar o build.
- [ ] Adicionar `<link rel="canonical">` com a URL definitiva.
- [ ] Condicionar Google Analytics, Clarity, Google Ads e Tag Manager ao evento `dbiagy:consentimento`.
- [ ] Revisar os links "Ver suíte" (hoje apontam para a página geral) e "Leia avaliações / Faça uma avaliação" (hoje apontam para a home do Tripadvisor).
- [ ] Avaliar a pré-renderização do HTML para SEO.
- [ ] Confirmar com o Asksuite se o novo domínio precisa ser liberado no painel.
- [ ] Se necessário, reintroduzir o parâmetro de rastreamento `_pxxlink` usado nos links de reserva do site institucional.
