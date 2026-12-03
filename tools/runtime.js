/*
 * Runtime de renderização da landing page.
 *
 * Lê o template em <template id="tpl"> e o componente global `Component` (assets/js/landing.js),
 * resolve os bindings e aplica as atualizações no DOM de forma incremental.
 *
 * Sintaxe suportada no template:
 *   {{caminho.do.valor}}           texto ou atributo (valor bruto quando o atributo é só o binding)
 *   <sc-for list="{{lista}}" as="item">   repetição; expõe {{item}} e {{$index}}
 *   <sc-if value="{{condicao}}">         renderização condicional
 *   onClick="{{fn}}", onScroll, onPointerDown...  eventos (nome em camelCase)
 *   ref="{{fn}}"                    recebe o elemento após a renderização
 */
class DCLogic {
  constructor(props) { this.props = props || {}; this.state = {}; }
  setState(p, cb) {
    if (typeof p === 'function') p = p(this.state);
    this.state = Object.assign({}, this.state, p);
    schedule(cb);
  }
  forceUpdate() { schedule(); }
}

let comp, refs = [], pending = null, callbacks = [];
const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
const EVENTS = {
  onclick: 'click', onmousemove: 'mousemove', onmouseleave: 'mouseleave',
  onpointerdown: 'pointerdown', onpointermove: 'pointermove', onpointerup: 'pointerup', onpointercancel: 'pointercancel',
  ondoubleclick: 'dblclick', onscroll: 'scroll', onsubmit: 'submit', onwheel: 'wheel'
};

function lookup(path, scope) {
  path = path.trim();
  if (path === 'true') return true;
  if (path === 'false') return false;
  if (/^-?\d/.test(path)) return Number(path);
  if (/^'.*'$/.test(path)) return path.slice(1, -1);
  let cur = scope;
  for (const k of path.split('.')) { if (cur == null) return undefined; cur = cur[k]; }
  return cur;
}

function interpolate(str, scope) {
  const whole = str.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
  if (whole) return { raw: true, v: lookup(whole[1], scope) };
  return { raw: false, v: str.replace(HOLE, (_, p) => { const v = lookup(p, scope); return v == null ? '' : String(v); }) };
}

function build(node, scope, out) {
  if (node.nodeType === 3) {
    out.appendChild(document.createTextNode(node.nodeValue.replace(HOLE, (_, p) => { const v = lookup(p, scope); return v == null ? '' : String(v); })));
    return;
  }
  if (node.nodeType !== 1) return;
  const tag = node.localName;
  if (tag === 'sc-for') {
    const list = interpolate(node.getAttribute('list'), scope).v || [];
    const as = node.getAttribute('as') || 'item';
    list.forEach((it, i) => {
      const s = Object.create(scope); s[as] = it; s.$index = i;
      for (const c of node.childNodes) build(c, s, out);
    });
    return;
  }
  if (tag === 'sc-if') {
    if (interpolate(node.getAttribute('value'), scope).v) for (const c of node.childNodes) build(c, scope, out);
    return;
  }
  const el = node.namespaceURI === 'http://www.w3.org/2000/svg'
    ? document.createElementNS(node.namespaceURI, node.tagName)
    : document.createElement(node.tagName);
  for (const a of node.attributes) {
    const name = a.name;
    const r = interpolate(a.value, scope);
    if (/^on/i.test(name)) {
      if (typeof r.v === 'function') (el.__h || (el.__h = {}))[EVENTS[name.toLowerCase()] || name.slice(2).toLowerCase()] = r.v;
      continue;
    }
    if (name === 'ref') { if (typeof r.v === 'function') el.__ref = r.v; continue; }
    if (r.raw && typeof r.v === 'boolean') {
      if (name.startsWith('aria-')) el.setAttribute(name, String(r.v));
      else if (r.v) el.setAttribute(name, '');
      continue;
    }
    try { el.setAttribute(name, r.v == null ? '' : String(r.v)); } catch (e) { /* atributo inválido para o elemento */ }
  }
  for (const c of node.childNodes) build(c, scope, el);
  out.appendChild(el);
}

// Handlers ficam num dispatcher estável por elemento; a cada render só a referência da função muda.
function bindHandlers(el, handlers) {
  el.__h = handlers || {};
  el.__d = el.__d || {};
  for (const ev in el.__h) {
    if (!el.__d[ev]) {
      el.__d[ev] = (e) => { const f = el.__h && el.__h[ev]; if (f) f(e); };
      el.addEventListener(ev, el.__d[ev]);
    }
  }
}

function mountFresh(node) {
  if (node.nodeType !== 1) return;
  if (node.__h) bindHandlers(node, node.__h);
  if (node.__ref) refs.push([node.__ref, node]);
  for (const c of node.children) mountFresh(c);
}

function sameNode(a, b) {
  return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.nodeName === b.nodeName && a.namespaceURI === b.namespaceURI));
}

// data-rv é controlado pelo efeito de revelação no scroll e não deve ser removido no patch.
function syncAttributes(oldEl, newEl) {
  for (const a of newEl.attributes) if (oldEl.getAttribute(a.name) !== a.value) oldEl.setAttribute(a.name, a.value);
  for (const a of [...oldEl.attributes]) {
    if (a.name === 'data-rv') continue;
    if (!newEl.hasAttribute(a.name)) oldEl.removeAttribute(a.name);
  }
}

function patch(parent, next) {
  const oldKids = [...parent.childNodes];
  const newKids = [...next.childNodes];
  newKids.forEach((n, i) => {
    const o = oldKids[i];
    if (!o) { parent.appendChild(n); mountFresh(n); return; }
    if (!sameNode(o, n)) { parent.replaceChild(n, o); mountFresh(n); return; }
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    syncAttributes(o, n);
    bindHandlers(o, n.__h);
    if (n.__ref) refs.push([n.__ref, o]);
    patch(o, n);
  });
  for (let i = newKids.length; i < oldKids.length; i++) parent.removeChild(oldKids[i]);
}

function render() {
  refs = [];
  const vals = comp.renderVals();
  const box = document.createElement('div');
  for (const c of document.getElementById('tpl').content.childNodes) build(c, vals, box);
  patch(document.getElementById('root'), box);
  refs.forEach(([fn, el]) => fn(el));
}

// requestAnimationFrame com fallback por timeout (abas em segundo plano pausam o rAF).
function schedule(cb) {
  if (cb) callbacks.push(cb);
  if (pending) return;
  pending = true;
  const run = () => {
    if (!pending) return;
    pending = null;
    render();
    if (comp.componentDidUpdate) comp.componentDidUpdate();
    const list = callbacks; callbacks = [];
    list.forEach((f) => f());
  };
  requestAnimationFrame(run);
  setTimeout(run, 60);
}

window.addEventListener('DOMContentLoaded', () => {
  comp = new Component(window.LANDING_PROPS || {});
  render();
  if (comp.componentDidMount) comp.componentDidMount();
});
