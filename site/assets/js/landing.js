window.LANDING_PROPS = {"animarNuvens": true, "parallax": true, "animarScroll": true, "modoCelular": false};

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { perfil: null, tab: 'raizes', faq: 0, px: 0, py: 0, z: 1.25, mx: 0, my: 0, drag: false, tl: 0, tw: 0.6, atStart: true, atEnd: false, idx: 1, canScroll: false, menu: false, ben: 0, benPrev: -1, janAuto: false, janHold: false, pzl: 0, pzw: 0.5, pzStart: true, pzEnd: false, pzIdx: 1 };
    this._raf = null;
    this._mraf = null;
    this._drag = null;
    this._pinch = null;
    this._pts = new Map();
    this._suites = null;
    this._root = null;
    this.ZMIN = 0.8;
    this.ZMAX = 3.5;
    this.clampZ = (z) => Math.max(this.ZMIN, Math.min(this.ZMAX, z));
    this.zoomBy = (f) => this.setState((st) => ({ z: this.clampZ(st.z * f) }));
    // Pinch no trackpad: wheel + ctrlKey (Chromium/Firefox) e gesturestart/gesturechange (Safari)
    this.onWheel = (e) => { if (!e.ctrlKey) return; e.preventDefault(); this.zoomBy(Math.exp(-e.deltaY * 0.012)); };
    this.onGStart = (e) => { e.preventDefault(); this._g0 = this.state.z; };
    this.onGChange = (e) => { e.preventDefault(); this.setState({ z: this.clampZ((this._g0 || 1) * e.scale) }); };
    this.mapRef = (el) => {
      if (el === this._mapEl) return;
      if (this._mapEl) { this._mapEl.removeEventListener('wheel', this.onWheel); this._mapEl.removeEventListener('gesturestart', this.onGStart); this._mapEl.removeEventListener('gesturechange', this.onGChange); }
      this._mapEl = el;
      if (el) { el.addEventListener('wheel', this.onWheel, { passive: false }); el.addEventListener('gesturestart', this.onGStart); el.addEventListener('gesturechange', this.onGChange); }
    };
    // Detecta se a página tem rolagem
    this.rootRef = (el) => { this._root = el; };
    // Paralaxe do hero: atualiza --px/--py em .db-stage com easing via requestAnimationFrame, sem re-render
    this._cur = { x: 0, y: 0 };
    this._tgt = { x: 0, y: 0 };
    this.stageRef = (el) => { this._stage = el; };
    this.runParallax = () => {
      if (this._praf) return;
      const step = () => {
        const c = this._cur, t = this._tgt;
        c.x += (t.x - c.x) * 0.09;
        c.y += (t.y - c.y) * 0.09;
        if (this._stage) { this._stage.style.setProperty('--px', c.x.toFixed(4)); this._stage.style.setProperty('--py', c.y.toFixed(4)); }
        if (Math.abs(t.x - c.x) > 0.001 || Math.abs(t.y - c.y) > 0.001) this._praf = requestAnimationFrame(step);
        else this._praf = null;
      };
      this._praf = requestAnimationFrame(step);
    };
    this.checkScroll = () => {
      const r = this._root;
      const se = document.scrollingElement || document.documentElement;
      const doc = se.scrollHeight > window.innerHeight + 80;
      const self = !!r && r.scrollHeight > r.clientHeight + 80 && /(auto|scroll)/.test(getComputedStyle(r).overflowY);
      if ((doc || self) !== this.state.canScroll) this.setState({ canScroll: doc || self });
    };
    this.suitesRef = (el) => { this._suites = el; };
    // Diferenciais: avança sozinho a cada 6 s enquanto a seção está visível; pausa com o mouse em cima; uma escolha manual reinicia a contagem
    this.janRef = (el) => {
      if (el === this._jan) return;
      if (this._janIO) { this._janIO.disconnect(); this._janIO = null; }
      this._jan = el;
      if (!el || !window.IntersectionObserver) return;
      this._janIO = new IntersectionObserver(([en]) => { this._janVis = en.isIntersecting; this.janTick(); }, { threshold: 0.35 });
      this._janIO.observe(el);
    };
    this.janListRef = (el) => { this._janList = el; };
    this.janGo = (i, manual) => {
      const n = 9, cur = this.state.ben;
      const nx = ((i % n) + n) % n;
      if (nx === cur) return;
      if (manual) { clearInterval(this._janInt); this._janInt = null; }
      this.setState({ ben: nx, benPrev: cur }, () => { this.janScrollTab(); if (manual) this.janTick(); });
    };
    this.janScrollTab = () => {
      const l = this._janList;
      if (!l || l.scrollWidth <= l.clientWidth + 2) return;
      const it = l.children[this.state.ben];
      if (it) l.scrollTo({ left: it.offsetLeft - (l.clientWidth - it.offsetWidth) / 2, behavior: 'smooth' });
    };
    this.janTick = () => {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const run = !!this._janVis && !this.state.janHold && !reduce && document.visibilityState !== 'hidden';
      if (!run) { clearInterval(this._janInt); this._janInt = null; }
      else if (!this._janInt) this._janInt = setInterval(() => {
        this.janGo(this.state.ben + 1);
      }, 6000);
      if (run !== this.state.janAuto) this.setState({ janAuto: run });
    };
    this.pzRef = (el) => { this._pz = el; };
    this.measurePz = () => {
      const el = this._pz; if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      const w = el.scrollWidth ? el.clientWidth / el.scrollWidth : 1;
      const p = max > 0 ? el.scrollLeft / max : 0;
      const card = el.firstElementChild ? el.firstElementChild.getBoundingClientRect().width : 1;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const pzIdx = Math.min(el.children.length, Math.round(el.scrollLeft / (card + gap)) + 1);
      this.setState({ pzw: Math.min(1, w), pzl: (1 - Math.min(1, w)) * p, pzStart: el.scrollLeft < 4, pzEnd: el.scrollLeft > max - 4, pzIdx });
    };
    this.measure = () => {
      const el = this._suites; if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      const w = el.scrollWidth ? el.clientWidth / el.scrollWidth : 1;
      const p = max > 0 ? el.scrollLeft / max : 0;
      const card = el.firstElementChild ? el.firstElementChild.getBoundingClientRect().width + 22 : 1;
      const idx = Math.min(el.children.length, Math.round(el.scrollLeft / card) + 1);
      this.setState({ tw: Math.min(1, w), tl: (1 - Math.min(1, w)) * p, atStart: el.scrollLeft < 4, atEnd: el.scrollLeft > max - 4, idx });
    };
  }
  componentDidMount() {
    this._t = setTimeout(() => { this.measure(); this.measurePz(); this.checkScroll(); }, 300);
    window.addEventListener('resize', this.measurePz);
    this.onVis = () => this.janTick();
    document.addEventListener('visibilitychange', this.onVis);
    window.addEventListener('resize', this.measure);
    window.addEventListener('resize', this.checkScroll);
    // Revelação: o IntersectionObserver só é ativado no primeiro evento de scroll
    this.revealSel = '.rv, .rv-head > *, .rv-grid > *, .rv-img, .rv-pop';
    this.armReveal = () => {
      window.removeEventListener('scroll', this.armReveal, true);
      if (this._io || !(this.props.animarScroll ?? true) || !window.IntersectionObserver) return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this._io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          el.setAttribute('data-rv', 'in');
          this._io.unobserve(el);
          setTimeout(() => { if (el.getAttribute('data-rv') === 'in') el.setAttribute('data-rv', 'done'); }, 1600);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      this.scanReveal();
    };
    this.scanReveal = () => {
      if (!this._io || !this._root) return;
      const vh = window.innerHeight;
      this._root.querySelectorAll(this.revealSel).forEach((el) => {
        if (el.hasAttribute('data-rv')) return;
        const b = el.getBoundingClientRect();
        // Itens fora do viewport horizontal (carrossel) não são animados
        const offSide = b.left >= window.innerWidth || b.right <= 0;
        if (b.top > vh * 0.94 && !offSide) { el.setAttribute('data-rv', 'wait'); this._io.observe(el); }
        else el.setAttribute('data-rv', 'done');
      });
    };
    window.addEventListener('scroll', this.armReveal, true);
  }
  componentDidUpdate() { if (this.scanReveal) this.scanReveal(); }
  componentWillUnmount() {
    if (this.armReveal) window.removeEventListener('scroll', this.armReveal, true);
    if (this._io) this._io.disconnect();
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._mraf) cancelAnimationFrame(this._mraf);
    if (this._praf) cancelAnimationFrame(this._praf);
    clearTimeout(this._t);
    window.removeEventListener('resize', this.measure);
    window.removeEventListener('resize', this.checkScroll);
    window.removeEventListener('resize', this.measurePz);
    document.removeEventListener('visibilitychange', this.onVis);
    clearInterval(this._janInt);
    if (this._janIO) this._janIO.disconnect();
    this.mapRef(null);
  }
  renderVals() {
    const s = this.state;
    const I = {
      cheers: ['0 0 640 512','M639.4 433.6c-8.4-20.4-31.8-30.1-52.2-21.6l-22.1 9.2-38.7-101.9c47.9-35 64.8-100.3 34.5-152.8L474.3 16c-8-13.9-25.1-19.7-40-13.6L320 49.8 205.7 2.4c-14.9-6.2-32-.3-40 13.6L79.1 166.5C48.9 219 65.7 284.3 113.6 319.2L74.9 421.1l-22.1-9.2c-20.4-8.5-43.7 1.2-52.2 21.6-1.7 4.1.2 8.8 4.3 10.5l162.3 67.4c4.1 1.7 8.7-.2 10.4-4.3 8.4-20.4-1.2-43.8-21.6-52.3l-22.1-9.2L173.3 342c4.4.5 8.8 1.300 13.1 1.3 51.7 0 99.4-33.1 113.4-85.3l20.2-75.4 20.2 75.4c14 52.2 61.7 85.3 113.4 85.3 4.3 0 8.7-.8 13.1-1.3L506 445.6l-22.1 9.2c-20.4 8.5-30.1 31.9-21.6 52.3 1.7 4.1 6.4 6 10.4 4.3L635.1 444c4-1.7 6-6.3 4.3-10.4zM275.9 162.1l-112.1-46.5 36.5-63.4 94.5 39.2-18.9 70.7zm88.2 0l-18.9-70.7 94.5-39.2 36.5 63.4-112.1 46.5z'],
      coffee: ['0 0 640 512','M192 384h192c53 0 96-43 96-96h32c70.6 0 128-57.4 128-128S582.6 32 512 32H120c-13.3 0-24 10.7-24 24v232c0 53 43 96 96 96zM512 96c35.3 0 64 28.7 64 64s-28.7 64-64 64h-32V96h32zm47.7 384H48.3c-47.6 0-61-64-36-64h583.3c25 0 11.8 64-35.9 64z'],
      bed: ['0 0 640 512','M176 256c44.11 0 80-35.89 80-80s-35.89-80-80-80-80 35.89-80 80 35.89 80 80 80zm352-128H304c-8.84 0-16 7.16-16 16v144H64V80c0-8.84-7.16-16-16-16H16C7.16 64 0 71.16 0 80v352c0 8.84 7.16 16 16 16h32c8.84 0 16-7.16 16-16v-48h512v48c0 8.84 7.16 16 16 16h32c8.84 0 16-7.16 16-16V240c0-61.86-50.14-112-112-112z'],
      temp: ['0 0 512 512','M416 0c-52.9 0-96 43.1-96 96s43.1 96 96 96 96-43.1 96-96-43.1-96-96-96zm0 128c-17.7 0-32-14.3-32-32s14.3-32 32-32 32 14.3 32 32-14.3 32-32 32zm-160-16C256 50.1 205.9 0 144 0S32 50.1 32 112v166.5C12.3 303.2 0 334 0 368c0 79.5 64.5 144 144 144s144-64.5 144-144c0-34-12.3-64.9-32-89.5V112zM144 448c-44.1 0-80-35.9-80-80 0-25.5 12.2-48.9 32-63.8V112c0-26.5 21.5-48 48-48s48 21.5 48 48v192.2c19.8 14.8 32 38.3 32 63.8 0 44.1-35.9 80-80 80zm16-125.1V112c0-8.8-7.2-16-16-16s-16 7.2-16 16v210.9c-18.6 6.6-32 24.2-32 45.1 0 26.5 21.5 48 48 48s48-21.5 48-48c0-20.9-13.4-38.5-32-45.1z'],
      gym: ['0 0 640 512','M104 96H56c-13.3 0-24 10.7-24 24v104H8c-4.4 0-8 3.6-8 8v48c0 4.4 3.6 8 8 8h24v104c0 13.3 10.7 24 24 24h48c13.3 0 24-10.7 24-24V120c0-13.3-10.7-24-24-24zm528 128h-24V120c0-13.3-10.7-24-24-24h-48c-13.3 0-24 10.7-24 24v272c0 13.3 10.7 24 24 24h48c13.3 0 24-10.7 24-24V288h24c4.4 0 8-3.6 8-8v-48c0-4.4-3.6-8-8-8zM456 32h-48c-13.3 0-24 10.7-24 24v168H256V56c0-13.3-10.7-24-24-24h-48c-13.3 0-24 10.7-24 24v400c0 13.3 10.7 24 24 24h48c13.3 0 24-10.7 24-24V288h128v168c0 13.3 10.7 24 24 24h48c13.3 0 24-10.7 24-24V56c0-13.3-10.7-24-24-24z'],
      bike: ['0 0 640 512','M512.509 192.001c-16.373-.064-32.03 2.955-46.436 8.495l-77.68-125.153A24 24 0 0 0 368.001 64h-64c-8.837 0-16 7.163-16 16v16c0 8.837 7.163 16 16 16h50.649l14.896 24H256.002v-16c0-8.837-7.163-16-16-16h-87.459c-13.441 0-24.777 10.999-24.536 24.437.232 13.044 10.876 23.563 23.995 23.563h48.726l-29.417 47.52c-13.433-4.83-27.904-7.483-42.992-7.52C58.094 191.83.412 249.012.002 319.236-.413 390.279 57.055 448 128.002 448c59.642 0 109.758-40.793 123.967-96h52.033a24 24 0 0 0 20.406-11.367L410.37 201.77l14.938 24.067c-25.455 23.448-41.385 57.081-41.307 94.437.145 68.833 57.899 127.051 126.729 127.719 70.606.685 128.181-55.803 129.255-125.996 1.086-70.941-56.526-129.72-127.476-129.996zM186.75 265.772c9.727 10.529 16.673 23.661 19.642 38.228h-43.306l23.664-38.228zM128.002 400c-44.112 0-80-35.888-80-80s35.888-80 80-80c5.869 0 11.586.653 17.099 1.859l-45.505 73.509C89.715 331.327 101.213 352 120.002 352h81.3c-12.37 28.225-40.562 48-73.3 48zm162.63-96h-35.624c-3.96-31.756-19.556-59.894-42.383-80.026L237.371 184h127.547l-74.286 120zm217.057 95.886c-41.036-2.165-74.049-35.692-75.627-76.755-.812-21.121 6.633-40.518 19.335-55.263l44.433 71.586c4.66 7.508 14.524 9.816 22.032 5.156l13.594-8.437c7.508-4.66 9.817-14.524 5.156-22.032l-44.468-71.643a79.901 79.901 0 0 1 19.858-2.497c44.112 0 80 35.888 80 80-.001 45.54-38.252 82.316-84.313 79.885z'],
      ev: ['0 0 576 512','M336 448H16c-8.84 0-16 7.16-16 16v32c0 8.84 7.16 16 16 16h320c8.84 0 16-7.16 16-16v-32c0-8.84-7.16-16-16-16zm208-320V80c0-8.84-7.16-16-16-16s-16 7.16-16 16v48h-32V80c0-8.84-7.160-16-16-16s-16 7.16-16 16v48h-16c-8.84 0-16 7.16-16 16v32c0 35.76 23.62 65.69 56 75.93v118.49c0 13.95-9.5 26.92-23.26 29.19C431.22 402.5 416 388.99 416 372v-28c0-48.6-39.4-88-88-88h-8V64c0-35.35-28.65-64-64-64H96C60.65 0 32 28.65 32 64v352h288V304h8c22.09 0 40 17.91 40 40v24.61c0 39.67 28.92 75.16 68.41 79.01C481.71 452.05 520 416.41 520 372V251.93c32.38-10.24 56-40.17 56-75.93v-32c0-8.84-7.16-16-16-16h-16zm-283.91 47.76l-93.7 139c-2.2 3.33-6.21 5.24-10.39 5.24-7.67 0-13.47-6.28-11.67-12.92L167.35 224H108c-7.25 0-12.85-5.59-11.89-11.89l16-107C112.9 99.9 117.98 96 124 96h68c7.88 0 13.62 6.54 11.6 13.21L192 160h57.7c9.24 0 15.01 8.78 10.39 15.76z'],
      heart: ['0 0 512 512','M462.3 62.6C407.5 15.9 326 24.3 275.7 76.2L256 96.5l-19.7-20.3C186.1 24.3 104.5 15.9 49.7 62.6c-62.8 53.6-66.1 149.8-9.9 207.9l193.5 199.8c12.5 12.9 32.8 12.9 45.3 0l193.5-199.8c56.3-58.1 53-154.3-9.8-207.9z'],
      signs: ['0 0 512 512','M507.31 84.69L464 41.37c-6-6-14.14-9.37-22.63-9.37H288V16c0-8.84-7.16-16-16-16h-32c-8.84 0-16 7.16-16 16v16H56c-13.25 0-24 10.75-24 24v80c0 13.25 10.75 24 24 24h385.37c8.49 0 16.62-3.37 22.63-9.37l43.31-43.31c6.25-6.26 6.25-16.38 0-22.630zM224 496c0 8.84 7.16 16 16 16h32c8.84 0 16-7.16 16-16V384h-64v112zm232-272H288v-32h-64v32H70.63c-8.49 0-16.62 3.37-22.63 9.37L4.69 276.69c-6.25 6.25-6.25 16.38 0 22.63L48 342.63c6 6 14.14 9.37 22.63 9.37H456c13.25 0 24-10.75 24-24v-80c0-13.25-10.75-24-24-24z'],
      pin: ['0 0 384 512','M172.268 501.67C26.97 291.031 0 269.413 0 192 0 85.961 85.961 0 192 0s192 85.961 192 192c0 77.413-26.97 99.031-172.268 309.67-9.535 13.774-29.93 13.773-39.464 0zM192 272c44.183 0 80-35.817 80-80s-35.817-80-80-80-80 35.817-80 80 35.817 80 80 80z']
    };
    // Ícones Font Awesome normalizados para viewBox 0 0 640 512 e centralizados via translate
    const center = (vb) => `translate(${(640 - Number(vb.split(' ')[2])) / 2} 0)`;
    const PZ = { 'dbiagy-premium': 'assets/img/forneria-pizza-dbiagy-premium.webp', 'margherita-dbiagy': 'assets/img/forneria-pizza-margherita-dbiagy.webp', 'dbiagy-raizes': 'assets/img/forneria-pizza-dbiagy-raizes.webp', 'parma-al-limone': 'assets/img/forneria-pizza-parma-al-limone.webp', 'vila-capivari': 'assets/img/forneria-pizza-vila-capivari.webp', 'dmantiqueira': 'assets/img/forneria-pizza-dmantiqueira.webp', 'brie-geleia-pimenta': 'assets/img/forneria-pizza-brie-geleia-pimenta.webp', 'vila-inglesa': 'assets/img/forneria-pizza-vila-inglesa.webp' };
    const ben = [
      ['cheers', 'Boas-vindas especiais', 'Água saborizada, comidinhas e espumante no check-in', 'assets/img/premium-fachada-noite.webp', 'Entrada da D’Biagy Premium com jardim e fontes'],
      ['coffee', 'Café da manhã até 12h', 'Sem pressa para começar o dia', 'assets/img/premium-suite-master-varanda.jpg', 'Varanda de suíte com mesa e vista para o Capivari'],
      ['bed', 'Abertura de cama', 'Todas as noites, tudo pronto para o seu descanso', 'assets/img/premium-suite-master.jpg', 'Suíte com cama arrumada e enxoval branco'],
      ['temp', 'Conforto térmico', 'Suítes com calefação, isolamento acústico e piso aquecido no banheiro', 'assets/img/raizes-suite-lareira.jpg', 'Suíte da D’Biagy Raízes com lareira'],
      ['gym', 'Academia 24h', 'Para manter a rotina durante a viagem', 'assets/img/premium-suite-luxo.jpg', 'Suíte da D’Biagy Premium'],
      ['bike', 'Bicicletas elétricas', 'Para explorar o Capivari sem pressa', 'assets/img/raizes-fachada-rua.jpg', 'Rua do Capivari em frente à D’Biagy Raízes'],
      ['ev', 'Estacionamento gratuito', 'Privativo, com recarga para carros elétricos e híbridos', 'assets/img/premium-fachada.jpg', 'Fachada da D’Biagy Premium'],
      ['heart', 'Pacotes românticos', 'Decoração e mimos especiais para datas especiais', 'assets/img/raizes-suite-hidromassagem.jpg', 'Suíte com banheira de hidromassagem'],
      ['signs', 'Rota D’Biagy', 'Curadoria de passeios, restaurantes e transfers', 'assets/img/raizes-noite.png', 'D’Biagy Raízes iluminada à noite']
    ].map(([k, t, x, img, alt], i) => ({
      tx: center(I[k][0]), d: I[k][1], t, x, img, alt,
      on: i === s.ben ? 'true' : 'false',
      cls: i === s.ben ? 'is-on' : '',
      imgCls: i === s.ben ? 'is-on' : (i === s.benPrev ? 'is-prev' : ''),
      pick: () => this.janGo(i, true)
    }));
    const pz = [
      ['dbiagy-premium', "D'Biagy Premium", 'Mortadela italiana, stracciatella, pesto de manjericão, pistache e mel da Mantiqueira.', 'Assinatura da casa'],
      ['margherita-dbiagy', "Margherita D'Biagy", 'Mozzarela de búfala, tomate confit, pesto de manjericão e parmesão.', ''],
      ['dbiagy-raizes', "D'Biagy Raízes", 'Mozzarela de búfala, tomate confit, parma fatiado, rúcula baby e grana padano.', ''],
      ['parma-al-limone', 'Parma al Limone', 'Stracciatella, parma e raspas de limão siciliano.', ''],
      ['vila-capivari', 'Vila Capivari', 'Pepperoni, stracciatella, manjericão e mel apimentado.', ''],
      ['dmantiqueira', "D'Mantiqueira", 'Queijo de cabra, pesto de rúcula e crispy de parma.', ''],
      ['brie-geleia-pimenta', 'Brie & Geleia de Pimenta', 'Queijo brie, geleia de pimenta e farofa de bacon.', ''],
      ['vila-inglesa', 'Vila Inglesa', 'Scamorza defumada, lombo defumado, geleia de pimenta e crocante de parma.', '']
    ].map(([f, n, d, tag]) => ({ img: PZ[f], alt: `Pizza ${n} da Forneria D'Biagy`, n, d, tag }));


    const perfisBase = [
      { id: 'familia', label: 'Crianças' },
      { id: 'casal', label: 'Meu amor' },
      { id: 'melhor', label: 'Pais ou avós' },
      { id: 'amigos', label: 'Amigos' }
    ];
    // Seletor de perfil: pousada indicada (main) e texto alternativo para a outra
    const FIT = {
      familia: {
        main: 'r',
        r: { tag: 'Mais indicada para famílias', why: 'Brinquedoteca para os pequenos, chá da tarde todos os dias e lareira na área comum.' },
        p: { tag: 'Para a escapada dos pais', why: 'Quando chegar a vez do casal: spa privativo, bar com drinks autorais e fogo de chão.' }
      },
      casal: {
        main: 'p',
        p: { tag: 'Mais indicada para casais', why: 'Spa privativo com jacuzzi de 35 jatos, sauna úmida e massagem, e fogo de chão nas noites frias.' },
        r: { tag: 'Romance com clima de casa', why: 'Suítes com lareira ou hidromassagem e pacotes românticos com decoração e mimos especiais.' }
      },
      melhor: {
        main: 'r',
        r: { tag: 'Mais indicada para a melhor idade', why: 'Elevador panorâmico com mirante, chá da tarde diário e café da manhã até 12h, sem pressa.' },
        p: { tag: 'Para presentear quem você ama', why: 'Uma estadia boutique com massagem e sauna. “Viagem com meus pais” está entre as avaliações recentes.' }
      },
      amigos: {
        main: 'r',
        r: { tag: 'Mais indicada para amigos', why: 'Lareira e carta de vinhos na área comum para reunir a turma. “Viagem entre amigas” está entre as avaliações recentes.' },
        p: { tag: 'Para quem quer sofisticação', why: 'Bar exclusivo com drinks autorais e espaço fogo de chão para as noites da serra.' }
      }
    };
    const fit = s.perfil ? FIT[s.perfil] : null;
    const fitOf = (k) => fit
      ? { on: true, main: fit.main === k, cls: fit.main === k ? 'is-main' : '', tag: fit[k].tag, why: fit[k].why }
      : { on: false, main: false, cls: '', tag: '', why: '' };
    const perfis = perfisBase.map((p) => ({
      ...p,
      on: s.perfil === p.id,
      cls: s.perfil === p.id ? 'is-on' : '',
      pick: () => this.setState({ perfil: s.perfil === p.id ? null : p.id })
    }));

    const R = [
      { n: 'Luxo', img: 'assets/img/raizes-suite-luxo.jpg', tag: 'Estilo suíço', alt: 'Suíte Luxo da Raízes com cama queen e sacada' },
      { n: 'Luxo com Lareira', img: 'assets/img/raizes-suite-lareira.jpg', tag: 'Lareira na suíte', alt: 'Suíte Luxo com Lareira da Raízes' },
      { n: 'Luxo com Hidromassagem', img: 'assets/img/raizes-suite-hidromassagem.jpg', tag: 'Hidromassagem', alt: 'Suíte Luxo com Hidromassagem da Raízes' },
      { n: 'Luxo Alpino', img: 'assets/img/raizes-suite-alpino.jpg', tag: 'Suíte temática', alt: 'Suíte Luxo Alpino com teto de madeira' }
    ];
    const P = [
      { n: 'Luxo', img: 'assets/img/premium-suite-luxo.jpg', tag: 'Enxoval 300 fios', alt: 'Suíte Luxo da Premium com vista para a natureza' },
      { n: 'Luxo com Hidro', img: 'assets/img/premium-suite-hidro.jpg', tag: 'Hidromassagem', alt: 'Banheira de hidromassagem da suíte Luxo com Hidro' },
      { n: 'Master', img: 'assets/img/premium-suite-master.jpg', tag: 'Estilo provençal', alt: 'Suíte Master da Premium com cabeceira clássica' },
      { n: 'Master com Varanda', img: 'assets/img/premium-suite-master-varanda.jpg', tag: 'Varanda privativa', alt: 'Varanda privativa com vista para o Capivari' },
      { n: 'Luxo Alpino', img: 'assets/img/premium-suite-alpino.jpg', tag: 'Estilo provençal', alt: 'Suíte Luxo Alpino da Premium com teto inclinado' }
    ];
    const isR = s.tab === 'raizes';

    const faqBase = [
      ['Qual a diferença entre a D’Biagy Raízes e a D’Biagy Premium?', 'A Raízes tem estilo suíço e clima familiar, com chá da tarde, lareira na área comum e brinquedoteca. A Premium, voltada a casais, é uma pousada boutique em estilo provençal, com spa privativo, bar exclusivo e suítes maiores.'],
      ['O café da manhã está incluso?', 'Sim. Nas duas pousadas, o café da manhã está incluso e é servido até 12h.'],
      ['As pousadas têm estacionamento?', 'Sim. O estacionamento é privativo e gratuito, com ponto de recarga para carros elétricos e híbridos. Na Premium, ele também é coberto.'],
      ['As pousadas aceitam pets?', 'Não. Para a tranquilidade de todos os hóspedes, nenhuma das duas pousadas aceita animais de estimação.'],
      ['Vocês ajudam a organizar o roteiro na cidade?', 'Sim, pela Rota D’Biagy. A nossa equipe sugere passeios, restaurantes e transfers de acordo com o seu perfil de viagem.']
    ];
    const faqs = faqBase.map(([q, a], i) => ({
      q, a, open: s.faq === i, closed: s.faq !== i, cls: s.faq === i ? 'is-open' : '',
      toggle: () => this.setState({ faq: s.faq === i ? -1 : i })
    }));

    const par = this.props.parallax ?? true;
    const px = par ? s.px : 0, py = par ? s.py : 0;
    const t3 = (mx, my, ry, rx) => `translate3d(${(px * mx).toFixed(1)}px, ${(py * my).toFixed(1)}px, 0) rotateY(${(px * ry).toFixed(2)}deg) rotateX(${(-py * rx).toFixed(2)}deg)`;

    // Mapa: zoom contínuo (botões, pinch, wheel + ctrl) e arraste com limites
    const TILT = 48;
    const inv = (1 / s.z).toFixed(3);
    const total = (isR ? R : P).length;

    return {
      animCls: (this.props.animarNuvens ?? true) ? 'db-anim' : '',
      scrollCls: ((this.props.animarScroll ?? true) && s.canScroll ? 'db-scroll' : '') + ((this.props.modoCelular ?? false) ? ' db-phone' : ''),
      rootRef: this.rootRef,
      waOpen: !!s.wa, waClosed: !s.wa,
      waLabel: s.wa ? 'Fechar o WhatsApp' : 'Falar no WhatsApp',
      toggleWa: () => this.setState({ wa: !this.state.wa }),
      icoWa: 'M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z',
      menuOpen: !!s.menu,
      openMenu: () => this.setState({ menu: true }),
      closeMenu: () => this.setState({ menu: false }),
      mapT: `translate3d(${s.mx.toFixed(1)}px, ${s.my.toFixed(1)}px, 0) rotateX(${TILT}deg) scale(${s.z.toFixed(3)})`,
      pinTR: `translate(-18px, -100%) rotateX(-${TILT}deg) scale(${inv})`,
      pinTP: `translate(calc(-100% + 18px), -100%) rotateX(-${TILT}deg) scale(${inv})`,
      mapRef: this.mapRef,
      mapDrag: s.drag ? 'is-drag' : '',
      zoomTxt: `${Math.round(s.z * 100)}%`,
      zMax: s.z >= this.ZMAX - 0.01, zMin: s.z <= this.ZMIN + 0.01,
      zoomIn: () => this.zoomBy(1.4),
      zoomOut: () => this.zoomBy(1 / 1.4),
      zoomReset: () => this.setState({ z: 1.25, mx: 0, my: 0 }),
      mapDown: (e) => {
        if (e.target.closest && e.target.closest('button, a')) return;
        this._pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (e.currentTarget.setPointerCapture) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} }
        if (this._pts.size === 2) {
          const [a, b] = [...this._pts.values()];
          this._pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: this.state.z };
          this._drag = null;
        } else if (this._pts.size === 1) {
          this._drag = { x: e.clientX, y: e.clientY, mx: this.state.mx, my: this.state.my };
          this.setState({ drag: true });
        }
      },
      mapMove: (e) => {
        if (!this._pts.has(e.pointerId)) return;
        this._pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        let next = null;
        if (this._pinch && this._pts.size >= 2) {
          const [a, b] = [...this._pts.values()];
          next = { z: this.clampZ(this._pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y) / this._pinch.d0) };
        } else if (this._drag) {
          const lim = 420 * this.state.z;
          next = {
            mx: Math.max(-lim, Math.min(lim, this._drag.mx + e.clientX - this._drag.x)),
            my: Math.max(-lim * 0.7, Math.min(lim * 0.7, this._drag.my + e.clientY - this._drag.y))
          };
        }
        if (!next) return;
        if (this._mraf) cancelAnimationFrame(this._mraf);
        this._mraf = requestAnimationFrame(() => { this._mraf = null; this.setState(next); });
      },
      mapUp: (e) => {
        this._pts.delete(e.pointerId);
        if (this._pts.size < 2) this._pinch = null;
        if (this._pts.size === 1) {
          const [p] = [...this._pts.values()];
          this._drag = { x: p.x, y: p.y, mx: this.state.mx, my: this.state.my };
        } else if (this._pts.size === 0) {
          this._drag = null;
          this.setState({ drag: false });
        }
      },
      suitesRef: this.suitesRef,
      onSuitesScroll: () => this.measure(),
      prevSuite: () => { const el = this._suites; if (el) el.scrollBy({ left: -el.clientWidth * 0.8, behavior: 'smooth' }); },
      nextSuite: () => { const el = this._suites; if (el) el.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' }); },
      thumbL: `${(s.tl * 100).toFixed(1)}%`,
      thumbW: `${(s.tw * 100).toFixed(1)}%`,
      atStart: s.atStart, atEnd: s.atEnd,
      suiteCount: `${String(Math.min(s.idx, total)).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
      stageRef: this.stageRef,
      onHero: (e) => {
        if (!par) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const r = e.currentTarget.getBoundingClientRect();
        this._tgt = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
        this.runParallax();
      },
      offHero: () => { this._tgt = { x: 0, y: 0 }; this.runParallax(); },
      onBook: (e) => { e.preventDefault(); },
      perfis,
      fitR: fitOf('r'),
      fitP: fitOf('p'),
      raizesCls: fit ? (fit.main === 'r' ? 'is-match' : 'is-alt') : '',
      premiumCls: fit ? (fit.main === 'p' ? 'is-match' : 'is-alt') : '',
      chipHint: fit ? 'As duas casas recebem você; veja o que cada uma oferece para esta viagem.' : 'Escolha uma opção e veja como cada pousada recebe você.',
      beneficios: ben,
      janRef: this.janRef, janListRef: this.janListRef,
      janCls: `${s.janAuto ? 'is-auto' : ''} ${s.janHold ? 'is-paused' : ''}`,
      janCap: ben[s.ben].t, janTxt: ben[s.ben].x,
      janNum: String(s.ben + 1).padStart(2, '0'), janTot: String(ben.length).padStart(2, '0'),
      janDash: `${s.ben + 1} 9`,
      janHold: () => { if (!this.state.janHold && window.matchMedia && window.matchMedia('(hover: hover)').matches) this.setState({ janHold: true }, () => this.janTick()); },
      janFree: () => { if (this.state.janHold) this.setState({ janHold: false }, () => this.janTick()); },
      janDown: (e) => { this._janX = e.clientX; this._janY = e.clientY; },
      janUp: (e) => {
        if (this._janX == null) return;
        const dx = e.clientX - this._janX, dy = e.clientY - this._janY;
        this._janX = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) this.janGo(this.state.ben + (dx < 0 ? 1 : -1), true);
      },
      janCancel: () => { this._janX = null; },
      pizzas: pz, pzRef: this.pzRef,
      onPzScroll: () => this.measurePz(),
      prevPz: () => { const el = this._pz; if (el) el.scrollBy({ left: -el.clientWidth * 0.8, behavior: 'smooth' }); },
      nextPz: () => { const el = this._pz; if (el) el.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' }); },
      pzL: `${(s.pzl * 100).toFixed(1)}%`, pzW: `${(s.pzw * 100).toFixed(1)}%`,
      pzStart: s.pzStart, pzEnd: s.pzEnd,
      pzCount: `${String(Math.min(s.pzIdx, pz.length)).padStart(2, '0')} / ${String(pz.length).padStart(2, '0')}`,
      tabR: isR ? 'is-on' : '', tabP: isR ? '' : 'is-on',
      tabROn: isR, tabPOn: !isR,
      showR: () => { if (this._suites) this._suites.scrollLeft = 0; this.setState({ tab: 'raizes' }, () => setTimeout(this.measure, 60)); },
      showP: () => { if (this._suites) this._suites.scrollLeft = 0; this.setState({ tab: 'premium' }, () => setTimeout(this.measure, 60)); },
      acomArea: isR ? '18 m²' : '22 a 30 m²',
      acomTxt: isR ? 'Suítes de 18 m² em estilo suíço, com opções com lareira ou hidromassagem e a suíte temática Luxo Alpino.' : 'Suítes de 22 a 30 m² em estilo provençal, com enxoval de 300 fios e opções com hidromassagem, ofurô ou varanda privativa.',
      suites: isR ? R : P,
      enderecos: [
        { n: 'Pousada D’Biagy Raízes', end: 'Av. Macedo Soares, 703', fone: '(12) 3669-3535', mapa: 'https://www.openstreetmap.org/?mlat=-22.721985&mlon=-45.570875#map=18/-22.721985/-45.570875' },
        { n: 'Pousada D’Biagy Premium', end: 'Av. Senador João Sampaio, 187', fone: '(12) 3669-3536', mapa: 'https://www.openstreetmap.org/?mlat=-22.7221&mlon=-45.571232#map=18/-22.7221/-45.571232' }
      ],
      icoPin: I.pin[1],
      icoFone: 'M497.39 361.8l-112-48a24 24 0 0 0-28 6.9l-49.6 60.6A370.66 370.66 0 0 1 130.6 204.11l60.6-49.6a23.94 23.94 0 0 0 6.9-28l-48-112A24.16 24.16 0 0 0 122.6.61l-104 24A24 24 0 0 0 0 48c0 256.5 207.9 464 464 464a24 24 0 0 0 23.4-18.6l24-104a24.29 24.29 0 0 0-14.01-27.6z',
      icoMais: 'M416 208H272V64c0-17.67-14.33-32-32-32h-32c-17.67 0-32 14.33-32 32v144H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h144v144c0 17.67 14.33 32 32 32h32c17.67 0 32-14.33 32-32V304h144c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z',
      icoMenos: 'M416 208H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h384c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z',
      paradas: [
        { x: '42%', y: '60%', t: 'Passeios', s: 'Sob medida para o seu estilo', tx: center(I.signs[0]), d: I.signs[1] },
        { x: '72%', y: '50%', t: 'Restaurantes', s: 'Indicações da nossa equipe', tx: center(I.cheers[0]), d: I.cheers[1] },
        { x: '62%', y: '20%', t: 'Transfers', s: 'Ida e volta organizadas', tx: center(I.pin[0]), d: I.pin[1] },
        { x: '76%', y: '8%', t: 'Dicas exclusivas', s: 'Para hóspedes D’Biagy', tx: center(I.heart[0]), d: I.heart[1] }
      ],
      rankings: [
        { n: 'D’Biagy Raízes', pos: '5', rev: ['Viagem entre amigas', 'Passeio entre amigas.', 'Ótimo!', 'Pousada excelente'] },
        { n: 'D’Biagy Premium', pos: '4', rev: ['Final de Semana em casal', 'Ótima experiência', 'Conforto e elegância', 'Viagem com meus pais', 'Excelência'] }
      ],
      faqs
    };
  }
}
