// Solara Despertar 2126 · Animais de Poder (escolha única e permanente, Arquivo público numerado) e guia "O que é um Arquétipo".
// Escolha: grade com os 30 seres (só imagem e nome) → contemplação → confirmação → cerimônia → certificado.
// Registro: POST /api/arquetipos/escolher {animal, deviceToken} (Durable Object, numeração atômica). Offline: fica na fila e registra ao voltar.
import { TAQ, PDFS } from './arquetipos-i18n.js';
import { certificado, pdfPessoal, carregaImg, paraBlob } from './arquetipos-arte.js';

let C = null, DATA = null, GUIA = {}, stats = null, enviando = false;
const STATS_KEY = 'sd2126-arq-stats';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = () => TAQ[C.S.lang] || TAQ.pt;
const tr = (k, o = {}) => String(L()[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => o[x] ?? '');
const LOC = () => ({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[C.S.lang]);
const nf = (n) => Number(n).toLocaleString(LOC());
const fd = (iso) => { try { return new Date(iso).toLocaleDateString(LOC(), { day: '2-digit', month: 'long', year: 'numeric' }); } catch (e) { return iso; } };
const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function st() {
  const S = C.S;
  S.arq = Object.assign({ token: null, escolha: null, guiaLido: false }, S.arq || {});
  if (!S.arq.token) { S.arq.token = (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('')); C.save(); }
  return S.arq;
}
async function dados() { if (!DATA) DATA = await C.fetchJSON('/data/arquetipos.json'); return DATA; }
async function guia() { const l = C.S.lang; if (!GUIA[l]) GUIA[l] = await C.fetchJSON(`/data/arquetipos-guia-${l}.json`); return GUIA[l]; }
const animal = (id) => DATA && DATA.animais.find(a => a.id === id);
const nomeDe = (a) => a[C.S.lang] || a.pt;
const ordemTxt = (e, d) => tr('ordemTxt', { o: L().ord(e.ordemAnimal), a: d.a, n: d.n });

// ---------- resumo para o Santuário ----------
export function tileHome(S) {
  const l = TAQ[S.lang] || TAQ.pt, e = S.arq && S.arq.escolha;
  let s = l.homeS;
  if (e && DATA) { const a = DATA.animais.find(x => x.id === e.animal); if (a) s = l.homeFeito.replace('{n}', (a[S.lang] || a.pt).n).replace('{num}', e.numero ? Number(e.numero).toLocaleString({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[S.lang]) : '…'); }
  return [l.homeT, s];
}
export function tileGuia(S) { const l = TAQ[S.lang] || TAQ.pt; return [l.homeGuia, (S.arq && S.arq.guiaLido ? '✓ ' : '') + l.homeGuiaS]; }

// ---------- registro no Arquivo ----------
export async function registrar() {
  const A = st(), e = A.escolha;
  if (!e || !e.pendente || enviando) return;
  if (!navigator.onLine) return;
  enviando = true;
  try {
    const r = await fetch('/api/arquetipos/escolher', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ animal: e.animal, deviceToken: A.token }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.numero) {
      // o servidor é a fonte da verdade: se este token já tinha um registro, ele prevalece
      Object.assign(e, { animal: j.animal, numero: j.numero, numeroTexto: j.numeroTexto, ordemAnimal: j.ordemAnimal, data: j.data, pendente: false });
      C.save(); stats = null; localStorage.removeItem(STATS_KEY);
      if (C.view() === 'animais') renderAnimais(); else if (C.view() === 'inicio' && C.home) C.home();
    } else if (r.status === 429) setTimeout(registrar, 60000);
    else if (r.status === 400) C.toast(tr('invalido'));
  } catch (er) { /* sem rede: tenta de novo quando voltar */ }
  finally { enviando = false; }
}

// ---------- estatísticas públicas ----------
async function carregaStats(forca) {
  if (stats && !forca) return stats;
  try {
    const r = await fetch('/api/arquetipos/stats', { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    stats = await r.json(); stats._off = false;
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (e) {
    const c = localStorage.getItem(STATS_KEY); stats = c ? Object.assign(JSON.parse(c), { _off: true }) : null;
  }
  return stats;
}
function arquivoHTML(s) {
  const A = st(), meu = A.escolha;
  if (!s) return `<p class="nota">${esc(tr('semStats'))}</p>`;
  const total = s.total || 0, max = Math.max(1, ...Object.values(s.porAnimal || {}));
  const lista = DATA.animais.map(a => ({ a, n: (s.porAnimal || {})[a.id] || 0 })).sort((x, y) => y.n - x.n || DATA.animais.indexOf(x.a) - DATA.animais.indexOf(y.a));
  return `
   ${s._off ? `<p class="nota">⚠ ${esc(tr('offlineStats', { d: new Date(s.atualizado).toLocaleString(LOC()) }))}</p>` : ''}
   <div class="aq-total"><b data-contar="${total}">${nf(total)}</b><span>${esc(tr('total'))}</span></div>
   <h4 class="aq-h4">${esc(tr('recentes'))}</h4>
   ${(s.recentes || []).length ? `<ol class="aq-feed">${s.recentes.slice(0, 12).map(r => { const a = animal(r.animal); if (!a) return ''; const d = nomeDe(a); return `<li${meu && meu.numero === r.numero ? ' class="meu"' : ''}><img src="/arquetipos/img/${a.id}-p.webp" alt="" width="34" height="34" loading="lazy"><span>${esc(tr('feed', { num: nf(r.numero), a: d.a, n: d.n }))}</span><time>${esc(new Date(r.data).toLocaleDateString(LOC()))}</time></li>`; }).join('')}</ol>` : `<p class="aq-vazio">${esc(tr('vazio'))}</p>`}
   <h4 class="aq-h4">${esc(tr('porAnimal'))}</h4>
   <ul class="aq-barras">${lista.map(({ a, n }) => `<li${meu && meu.animal === a.id ? ' class="meu"' : ''}><img src="/arquetipos/img/${a.id}-p.webp" alt="" width="28" height="28" loading="lazy"><span class="nm">${esc(nomeDe(a).n)}</span><span class="br"><i style="width:${Math.round(n / max * 100)}%"></i></span><b>${nf(n)}</b></li>`).join('')}</ul>
   <p class="aq-links"><a href="/api/arquetipos/export" target="_blank" rel="noopener">⛁ ${esc(tr('exportar'))}</a> · <a href="/dados/arquetipos-registro.md" target="_blank" rel="noopener">${esc(tr('comoFunciona'))}</a></p>`;
}
function contar(box) {
  $$('[data-contar]', box).forEach(el => { const fim = +el.dataset.contar; if (reduz() || fim < 2) return; const t0 = performance.now(), dur = 1200;
    const f = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = nf(Math.round(fim * (1 - Math.pow(1 - p, 3)))); if (p < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
async function pintaArquivo() {
  const box = $('#aq-arquivo'); if (!box) return;
  const s = await carregaStats(true); if (!box.isConnected) return;
  box.innerHTML = arquivoHTML(s); contar(box);
}

// ---------- vista principal ----------
export async function renderAnimais() {
  const root = $('#aq-root'); if (!root || !C) return;
  st();
  try { await dados(); } catch (e) { root.innerHTML = `<p class="card">⚠ ${esc(e.message)}</p>`; return; }
  const e = C.S.arq.escolha;
  const head = `<header class="aq-head">
      <p class="kicker">${esc(tr('kicker'))}</p>
      <h2 class="sec-t aq-t" id="h-animais">${esc(tr('titulo'))}</h2>
      ${e ? '' : `<p class="aq-frase">${esc(tr('frase'))}</p><p class="sec-s">${esc(tr('sub'))}</p>`}
      <div class="row aq-acoes">${e ? '' : `<button type="button" class="btn ghost" data-ouvir-intro>${esc(tr('ouvir'))}</button>`}<button type="button" class="btn ghost" data-go="arquetipo">${esc(tr('lerGuia'))}</button></div>
    </header>`;
  root.innerHTML = head + (e ? certHTML(e) : gradeHTML()) + `
    <section class="card aq-arq" aria-labelledby="aq-arq-t"><p class="kicker">${esc(tr('arqK'))}</p><h3 class="vd-h3" id="aq-arq-t">${esc(tr('arqT'))}</h3><p class="sec-s">${esc(tr('arqS'))}</p><div id="aq-arquivo">${arquivoHTML(stats || (localStorage.getItem(STATS_KEY) ? Object.assign(JSON.parse(localStorage.getItem(STATS_KEY)), { _off: true }) : null))}</div></section>`;
  const bi = $('[data-ouvir-intro]', root); if (bi) bi.onclick = () => C.voz.clip('arq-intro', DATA.falas[C.S.lang].intro);
  if (e) ligaCert(root, e); else $$('[data-animal]', root).forEach(b => b.onclick = () => preview(b.dataset.animal));
  pintaArquivo();
  if (e && e.pendente) registrar();
}
function gradeHTML() {
  return `<p class="aq-tocar">${esc(tr('tocar'))}</p>
   <div class="aq-grade" role="list">${DATA.animais.map((a, i) => `<button type="button" role="listitem" class="aq-bloco" data-animal="${a.id}" style="--cor:${a.cor};--i:${i}" aria-label="${esc(nomeDe(a).n)}"><span class="aq-img"><img src="/arquetipos/img/${a.id}-p.webp" alt="" width="256" height="256" loading="${i < 15 ? 'eager' : 'lazy'}" decoding="async"></span><span class="aq-nome">${esc(nomeDe(a).n)}</span></button>`).join('')}</div>`;
}

// contemplação + confirmação
function preview(id) {
  const a = animal(id), d = nomeDe(a);
  fechaModal();
  const m = document.createElement('div'); m.className = 'aq-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', d.n);
  m.style.setProperty('--cor', a.cor);
  m.innerHTML = `<div class="aq-mbox">
     <button type="button" class="aq-x" data-fechar aria-label="${esc(tr('fechar'))}">✕</button>
     <div class="aq-orbe"><img src="/arquetipos/img/${a.id}.webp" alt="${esc(d.n)}" width="640" height="640"><i class="r1"></i><i class="r2"></i></div>
     <p class="kicker">${esc(tr('animal'))}</p>
     <h3 class="aq-mn">${esc(d.n)}</h3>
     <p class="aq-me">${esc(d.e)}</p>
     <div class="aq-passo" data-passo="ver">
       <button type="button" class="btn gold" data-escolher>${esc(tr('escolherEste'))}</button>
       <button type="button" class="link" data-fechar>${esc(tr('outro'))}</button>
     </div>
     <div class="aq-passo" data-passo="conf" hidden>
       <p class="kicker aq-ck">${esc(tr('confirmK'))}</p>
       <p class="aq-ct">${esc(tr('confirmT'))}</p>
       <p class="aq-cs">${esc(tr('confirmS'))}</p>
       <button type="button" class="btn gold" data-confirmar>${esc(tr('sim', { a: d.a, n: d.n }))}</button>
       <button type="button" class="btn ghost" data-depois>${esc(tr('naoPronto'))}</button>
     </div></div>`;
  document.body.append(m); document.body.classList.add('aq-travado');
  requestAnimationFrame(() => m.classList.add('on'));
  $$('[data-fechar]', m).forEach(b => b.onclick = fechaModal);
  m.addEventListener('click', ev => { if (ev.target === m) fechaModal(); });
  $('[data-escolher]', m).onclick = () => { $('[data-passo=ver]', m).hidden = true; $('[data-passo=conf]', m).hidden = false; $('[data-confirmar]', m).focus(); };
  $('[data-depois]', m).onclick = () => { fechaModal(); C.toast(tr('volteQuando')); };
  $('[data-confirmar]', m).onclick = () => confirmar(id);
  m.addEventListener('keydown', ev => { if (ev.key === 'Escape') fechaModal(); });
  setTimeout(() => { const b = $('[data-escolher]', m); if (b) b.focus(); }, 50);
}
function fechaModal() { $$('.aq-modal').forEach(x => x.remove()); document.body.classList.remove('aq-travado'); }

async function confirmar(id) {
  const A = st();
  if (A.escolha) { fechaModal(); return renderAnimais(); } // escolha já existe: é permanente
  A.escolha = { animal: id, numero: null, ordemAnimal: null, data: null, escolhidoEm: new Date().toISOString(), pendente: true };
  C.save(); fechaModal();
  C.ganharXP(L().xpEscolha);
  const reg = registrar();
  await cerimonia(id, reg);
  renderAnimais();
  if (!navigator.onLine) C.toast(tr('fila'));
}
async function cerimonia(id, reg) {
  const a = animal(id), d = nomeDe(a);
  const o = document.createElement('div'); o.className = 'aq-ritual'; o.style.setProperty('--cor', a.cor); o.setAttribute('role', 'status');
  o.innerHTML = `<div class="aq-rgrid"></div><div class="aq-rorbe"><i class="g1"></i><i class="g2"></i><i class="g3"></i><img src="/arquetipos/img/${a.id}.webp" alt=""></div><p class="aq-rk">${esc(tr('revelando'))}</p><h3 class="aq-rn">${esc(d.n)}</h3><p class="aq-re">${esc(d.e)}</p>`;
  document.body.append(o); requestAnimationFrame(() => o.classList.add('on'));
  C.voz.clip('arq-' + a.id, DATA.falas[C.S.lang].revela.replace('{a}', d.a).replace('{n}', d.n).replace('{e}', d.e).replace('{g}', d.g));
  await Promise.all([new Promise(r => setTimeout(r, reduz() ? 900 : 4200)), Promise.race([reg, new Promise(r => setTimeout(r, 6000))])]);
  o.classList.add('fim'); setTimeout(() => o.remove(), 700);
}

// certificado + revelação
function certHTML(e) {
  const a = animal(e.animal); if (!a) return '';
  const d = nomeDe(a);
  return `<article class="aq-cert card" style="--cor:${a.cor}" aria-labelledby="aq-cert-n">
     <p class="kicker">${esc(tr('certK'))}</p>
     <div class="aq-orbe grande"><img src="/arquetipos/img/${a.id}.webp" alt="${esc(d.n)}" width="640" height="640"><i class="r1"></i><i class="r2"></i></div>
     <p class="aq-cnum">${e.numero ? esc(tr('escolhedor', { n: nf(e.numero) })) : `<span class="aq-pend">${esc(tr('pendente'))}</span>`}</p>
     <p class="aq-clab">${esc(tr('animal'))}</p>
     <h3 class="aq-cn" id="aq-cert-n">${esc(d.n)}</h3>
     <p class="aq-ce">${esc(d.e)}</p>
     ${e.numero ? `<p class="aq-cord">${esc(ordemTxt(e, d))} · ${esc(tr('registrado', { d: fd(e.data) }))}</p>` : `<p class="aq-cord">${esc(navigator.onLine ? tr('registrando') : tr('fila'))}</p>`}
     <p class="aq-perm">🔒 ${esc(tr('permanente'))}</p>
   </article>
   <section class="card aq-dl" aria-label="${esc(tr('dlK'))}"><p class="kicker">${esc(tr('dlK'))}</p><p class="sec-s">${esc(tr('dlS'))}</p>
     <div class="aq-dlb"><button type="button" class="btn gold" data-dl="cert">⤓ ${esc(tr('dlCert'))}</button><button type="button" class="btn" data-dl="wall">⤓ ${esc(tr('dlWall'))}</button><button type="button" class="btn" data-dl="pdf">⤓ ${esc(tr('dlPdf'))}</button>${navigator.share ? `<button type="button" class="btn ghost" data-dl="share">⇪ ${esc(tr('compartilhar'))}</button>` : ''}</div></section>
   <section class="aq-rev">
     <div class="card aq-bloco-t"><p class="kicker">${esc(tr('essencia'))}</p><p class="aq-ess">${esc(d.es)}</p></div>
     <div class="aq-duo">
       <div class="card aq-luz"><p class="kicker">☀ ${esc(tr('luz'))}</p><ul>${d.q.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
       <div class="card aq-sombra"><p class="kicker">☾ ${esc(tr('sombra'))}</p><ul>${d.s.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
     </div>
     <div class="card"><p class="kicker">🛡 ${esc(tr('guia'))}</p><p>${esc(d.g)}</p></div>
     <div class="card"><p class="kicker">✦ ${esc(tr('pratica'))}</p><p>${esc(d.p)}</p></div>
     <div class="card"><p class="kicker">✎ ${esc(tr('reflexao'))}</p><p class="aq-q">“${esc(d.r)}”</p><textarea rows="3" data-ref placeholder="${esc(tr('refPh'))}"></textarea><div class="row"><button type="button" class="btn ghost" data-diario>${esc(tr('levarDiario'))}</button></div></div>
   </section>`;
}
function dadosArte(e) {
  const a = animal(e.animal), d = nomeDe(a);
  return { a, d, base: { nome: d.n, art: d.a, epiteto: d.e, numero: e.numero, cor: a.cor, q: d.q, s: d.s,
    ordemTxt: e.numero ? cap(ordemTxt(e, d)) : '', dataTxt: e.data ? fd(e.data) : '',
    T: { kicker: tr('certK'), escolhedor: tr('escolhedorCurto', { n: e.numero ? nf(e.numero) : '' }), animal: tr('animal'), luz: tr('luz'), sombra: tr('sombra'), url: 'solara-despertar-2126.mestresolar.workers.dev', pendente: tr('pendente') } } };
}
function baixar(blob, nome) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = nome; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
export async function gerar(tipo) {
  const e = st().escolha; if (!e) return null;
  const { a, d, base } = dadosArte(e);
  const img = await carregaImg(`/arquetipos/img/${a.id}.webp`);
  const slug = `${a.id}-${e.numero ? 'n' + e.numero : 'pendente'}`;
  if (tipo === 'cert') return { blob: await paraBlob(await certificado({ ...base, img })), nome: `animal-de-poder-${slug}.png` };
  if (tipo === 'wall') return { blob: await paraBlob(await certificado({ ...base, img }, 1080, 1920)), nome: `animal-de-poder-${slug}-wallpaper.png` };
  if (tipo === 'pdf') return { blob: await pdfPessoal({ ...base, img, titulo: `${tr('pdfTitulo')} · ${d.n}`, essencia: d.es, guia: d.g, pratica: d.p, reflexao: d.r, aviso: tr('pdfAviso'),
    registroTxt: e.numero ? tr('registroTxt', { num: nf(e.numero), o: L().ord(e.ordemAnimal), a: d.a, n: d.n, d: fd(e.data) }) : tr('pendente'),
    blocos: { essencia: tr('essencia'), luz: tr('luz'), sombra: tr('sombra'), guia: tr('guia'), pratica: tr('pratica'), reflexao: tr('reflexao'), registro: tr('registro') } }), nome: `meu-animal-de-poder-${slug}.pdf` };
  return null;
}
function ligaCert(root, e) {
  $$('[data-dl]', root).forEach(b => b.onclick = async () => {
    const t = b.dataset.dl, txt = b.textContent; b.disabled = true; b.textContent = tr('gerando');
    try {
      if (t === 'share') {
        const g = await gerar('cert'), a = animal(e.animal), d = nomeDe(a);
        const text = tr('partilhaTxt', { a: d.a, n: d.n, e: d.e, num: e.numero ? nf(e.numero) : '…' }), url = location.origin + '/#animais';
        const f = new File([g.blob], g.nome, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: tr('titulo'), text });
        else await navigator.share({ title: tr('titulo'), text, url });
      } else { const g = await gerar(t); baixar(g.blob, g.nome); }
    } catch (er) { if (er && er.name !== 'AbortError') { console.warn(er); C.toast('⚠ ' + (er.message || er)); } }
    finally { b.disabled = false; b.textContent = txt; }
  });
  const bd = $('[data-diario]', root);
  if (bd) bd.onclick = async () => { const a = animal(e.animal), d = nomeDe(a); const t = $('[data-ref]', root).value.trim();
    try { await C.salvarDiario(`${d.n} · ${d.r}${t ? '\n\n' + t : ''}`, 'insight', 'arquetipo:' + a.id); C.toast(tr('salvo')); bd.disabled = true; } catch (er) { C.toast('⚠ ' + er.message); } };
}

// ---------- guia "O que é um Arquétipo" ----------
export async function renderGuia() {
  const root = $('#aq-guia'); if (!root || !C) return;
  st();
  let G; try { [G] = await Promise.all([guia(), dados()]); } catch (e) { root.innerHTML = `<p class="card">⚠ ${esc(e.message)}</p>`; return; }
  const lido = C.S.arq.guiaLido, e = C.S.arq.escolha;
  const sel = DATA.animais.filter((_, i) => i % 5 === 0).slice(0, 6);
  root.innerHTML = `<header class="aq-head">
     <p class="kicker">${esc(tr('guiaK'))}</p>
     <h2 class="sec-t aq-t" id="h-arquetipo">${esc(G.titulo)}</h2>
     <p class="aq-gsub">${esc(G.subtitulo)}</p>
     <div class="aq-faixa" aria-hidden="true">${sel.map(a => `<img src="/arquetipos/img/${a.id}-p.webp" alt="" width="64" height="64">`).join('')}</div>
     <p class="aq-frase">${esc(G.intro)}</p>
     <div class="row aq-acoes"><button type="button" class="btn ghost" data-ouvir-guia>${esc(tr('ouvir'))}</button></div>
   </header>
   <div class="card vd-aviso"><p class="kicker">⚠</p><p>${esc(G.aviso)}</p></div>
   ${G.secoes.map((s, i) => `<section class="card aq-sec"><p class="aq-secn">${String(i + 1).padStart(2, '0')}</p><h3 class="vd-h3">${esc(s.t)}</h3>${s.p.map(p => `<p>${esc(p)}</p>`).join('')}</section>`).join('')}
   <div class="card aq-fim"><p>${esc(G.fim)}</p></div>
   <div class="card"><p class="kicker">${esc(tr('leituras'))}</p><ul class="aq-leit">${G.leituras.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
   <div class="card aq-pdfs"><p class="kicker">${esc(tr('baixeLivro'))}</p><div class="aq-dlb">
     <a class="btn gold" href="${PDFS.pt}" download>⤓ PDF · Português</a><a class="btn" href="${PDFS.en}" download>⤓ PDF · English</a><a class="btn" href="${PDFS.es}" download>⤓ PDF · Español</a></div></div>
   <div class="row aq-acoes"><button type="button" class="btn ${lido ? 'ghost' : 'gold'}" data-lido ${lido ? 'disabled' : ''}>${esc(lido ? tr('lido') : tr('concluir', { xp: L().xpGuia }))}</button>
     <button type="button" class="btn" data-go="animais">${esc(e ? tr('verMeu') : tr('irEscolher'))}</button></div>`;
  $('[data-ouvir-guia]', root).onclick = () => C.voz.clip('arq-guia', G.intro);
  const bl = $('[data-lido]', root);
  if (bl && !lido) bl.onclick = () => { C.S.arq.guiaLido = true; C.save(); C.ganharXP(L().xpGuia); renderGuia(); };
}

export function aplicaLang() {
  if (!C) return;
  $$('[data-aq]').forEach(el => { const v = L()[el.dataset.aq]; if (typeof v === 'string') el.textContent = v; });
}
export function sair(v) { if (v !== 'animais') fechaModal(); }
export function initArq(ctx) {
  C = ctx; st(); aplicaLang();
  dados().catch(() => {});
  addEventListener('online', () => registrar());
  if (C.S.arq.escolha && C.S.arq.escolha.pendente) setTimeout(registrar, 1500);
}
