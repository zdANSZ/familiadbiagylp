(function () {
  var KEY = 'dbiagy-consentimento';
  var CATS = [
    { id: 'necessario', nome: 'Necessário', sempre: true, desc: 'Os cookies necessários são necessários para habilitar os recursos básicos deste site, como fornecer login seguro ou ajustar suas preferências de consentimento. Esses cookies não armazenam nenhum dado pessoalmente identificável.' },
    { id: 'funcional', nome: 'Funcional', desc: 'Os cookies funcionais ajudam a executar certas funcionalidades, como compartilhar o conteúdo do site em plataformas de mídia social, coletar feedback e outros recursos de terceiros.' },
    { id: 'analytics', nome: 'Analytics', desc: 'Cookies analíticos são usados para entender como os visitantes interagem com o site. Esses cookies ajudam a fornecer informações sobre métricas como número de visitantes, taxa de rejeição, origem do tráfego, etc.' },
    { id: 'performance', nome: 'Performance', desc: 'Os cookies de desempenho são usados para entender e analisar os principais índices de desempenho do site, o que ajuda a oferecer uma melhor experiência do usuário para os visitantes.' },
    { id: 'anuncios', nome: 'Anúncios', desc: 'Os cookies de publicidade são usados para fornecer aos visitantes anúncios personalizados com base nas páginas que você visitou anteriormente e para analisar a eficácia das campanhas publicitárias.' }
  ];
  function ler() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function salvar(p) {
    p.necessario = true; p.data = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
    window.dbiagyConsentimento = p;
    try { window.dispatchEvent(new CustomEvent('dbiagy:consentimento', { detail: p })); } catch (e) {}
    fechar(); mostrarFab();
  }
  function todos(v) { var p = {}; CATS.forEach(function (c) { p[c.id] = c.sempre ? true : v; }); return p; }
  var root = document.createElement('div'); root.className = 'ck';
  var aberto = null, origem = null;
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function marcar(v) { document.documentElement.classList.toggle('ck-aberto', v); }
  function fechar() { if (aberto) { aberto.remove(); aberto = null; } marcar(false); if (origem && origem.focus) origem.focus(); origem = null; }
  function banner() {
    var b = el('<section class="ck-banner" role="region" aria-label="Aviso de cookies"><div><h2>Valorizamos a sua privacidade</h2><p>Usamos cookies para melhorar sua experiência de navegação, veicular anúncios ou conteúdo personalizado e analisar nosso tráfego. Ao clicar em “Aceitar tudo”, você concorda com o uso de cookies.</p></div><div class="ck-acts"><button type="button" class="ck-btn" data-a="cust">Customizar</button><button type="button" class="ck-btn" data-a="rej">Rejeitar tudo</button><button type="button" class="ck-btn ck-main" data-a="ace">Aceitar tudo</button></div></section>');
    b.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'ace') { b.remove(); salvar(todos(true)); }
      else if (a === 'rej') { b.remove(); salvar(todos(false)); }
      else { b.remove(); preferencias(e.target); }
    });
    root.appendChild(b); marcar(true);
  }
  function preferencias(de) {
    fechar(); origem = de || null;
    var atual = ler() || todos(false);
    var seta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    var lista = CATS.map(function (c) {
      var lado = c.sempre ? '<span class="ck-always">Sempre ativo</span>' :
        '<label class="ck-sw"><input type="checkbox" data-c="' + c.id + '"' + (atual[c.id] ? ' checked' : '') + ' aria-label="' + c.nome + '"><span></span></label>';
      return '<div class="ck-acc"><div class="ck-acc-row"><button type="button" class="ck-acc-h" aria-expanded="false">' + seta + c.nome + '</button>' + lado + '</div><p>' + c.desc + '</p><div class="ck-det">Nenhum cookie desta categoria é usado nesta página no momento.</div></div>';
    }).join('');
    var s = el('<div class="ck-shade"><div class="ck-modal" role="dialog" aria-modal="true" aria-labelledby="ck-t"><div class="ck-mh"><h2 id="ck-t">Personalizar preferências de consentimento</h2><button type="button" class="ck-x" aria-label="Fechar">×</button></div><div class="ck-mb"><p>Utilizamos cookies para ajudá-lo a navegar com eficiência e executar determinadas funções. Você encontrará informações detalhadas sobre todos os cookies em cada categoria de consentimento abaixo.</p><p>Os cookies categorizados como “Necessários” são armazenados no seu navegador, pois são essenciais para ativar as funcionalidades básicas do site.<span class="ck-extra" hidden> Também usamos cookies de terceiros que nos ajudam a analisar como você usa este site, armazenar suas preferências e fornecer conteúdo e anúncios relevantes para você. Esses cookies só serão armazenados no seu navegador mediante seu prévio consentimento.</span> <button type="button" class="ck-more">Ver mais</button></p>' + lista + '</div><div class="ck-mf"><button type="button" class="ck-btn" data-a="rej">Rejeitar tudo</button><button type="button" class="ck-btn" data-a="sav">Salvar minhas preferências</button><button type="button" class="ck-btn ck-main" data-a="ace">Aceitar tudo</button></div></div></div>');
    s.addEventListener('click', function (e) {
      var t = e.target;
      if (t === s || t.closest('.ck-x')) { fechar(); if (!ler()) banner(); return; }
      if (t.closest('.ck-more')) { var x = s.querySelector('.ck-extra'); x.hidden = !x.hidden; t.closest('.ck-more').textContent = x.hidden ? 'Ver mais' : 'Ver menos'; return; }
      var h = t.closest('.ck-acc-h'); if (h) { var acc = h.closest('.ck-acc'); acc.classList.toggle('open'); h.setAttribute('aria-expanded', acc.classList.contains('open')); return; }
      var a = t.getAttribute && t.getAttribute('data-a'); if (!a) return;
      if (a === 'ace') salvar(todos(true));
      else if (a === 'rej') salvar(todos(false));
      else { var p = todos(false); s.querySelectorAll('[data-c]').forEach(function (i) { p[i.getAttribute('data-c')] = i.checked; }); salvar(p); }
    });
    s.addEventListener('keydown', function (e) { if (e.key === 'Escape') { fechar(); if (!ler()) banner(); } });
    root.appendChild(s); aberto = s; marcar(true);
    setTimeout(function () { var x = s.querySelector('.ck-x'); if (x) x.focus(); }, 30);
  }
  var fab = null;
  function mostrarFab() {
    if (fab) return;
    fab = el('<button type="button" class="ck-fab" aria-label="Preferências de consentimento" data-tip="Preferências de consentimento"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9"/><path d="M8.5 12.5l2.5 2.5 5-5.5"/><circle cx="17.5" cy="4.5" r=".6" fill="currentColor"/><circle cx="20" cy="7.5" r=".6" fill="currentColor"/><circle cx="16" cy="7.5" r=".6" fill="currentColor"/></svg></button>');
    fab.addEventListener('click', function () { preferencias(fab); });
    root.appendChild(fab);
  }
  function iniciar() {
    document.body.appendChild(root);
    var p = ler();
    if (p) { window.dbiagyConsentimento = p; mostrarFab(); } else banner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
