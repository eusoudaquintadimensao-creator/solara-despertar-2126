// Solara Despertar 2126 · "Em Busca da Verdade Universal"
// Portal de Acesso (calibração local), Mapa das Transmissões, estudos guiados por dados (/data/verdade/<lang>.json),
// tabelas holográficas, gráficos em canvas e calculadoras interativas. Nada depende de servidor ou de IA.
import { TVD } from './verdade-i18n.js';

let C = null;
const DATA = {};
let atual = null;          // id do estudo aberto (null = mapa)
let gateStep = 'aviso';    // aviso → resp → perg → sint
const timers = new Set();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// texto rico mínimo e seguro: só <b> <i> <em> <strong> <sup> <sub>
const rico = (s) => esc(s).replace(/&lt;(\/?)(b|i|em|strong|sup|sub)&gt;/g, '<$1$2>');
const L = () => TVD[C.S.lang];
const tr = (k, o = {}) => String(L()[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => o[x] ?? '');
const LOC = () => ({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[C.S.lang]);
const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = (ms) => new Promise(r => { const t = setTimeout(() => { timers.delete(t); r(); }, ms); timers.add(t); });

// ---------- números ----------
const nf = (x, d = 2) => Number(x).toLocaleString(LOC(), { maximumFractionDigits: d });
function sci(x, d = 2) {
  if (!isFinite(x)) return '∞';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e < 6) return nf(x, e >= 2 ? 0 : Math.max(2, d - e));
  let m = x / Math.pow(10, e);
  if (Math.abs(m) >= 9.995) { m /= 10; return `${nf(m, d)} × 10<sup>${String(e + 1).replace('-', '−')}</sup>`; }
  return `${nf(m, d)} × 10<sup>${String(e).replace('-', '−')}</sup>`;
}
function fmtLen(m) {
  if (m >= 1e3) return `${sci(m / 1e3)} km`;
  if (m >= 1) return `${nf(m, 2)} m`;
  if (m >= 1e-2) return `${nf(m * 100, 2)} cm`;
  if (m >= 1e-3) return `${nf(m * 1e3, 2)} mm`;
  if (m >= 1e-6) return `${nf(m * 1e6, 2)} µm`;
  return `${sci(m)} m`;
}
function fmtDur(s, rot) {
  if (s < 1e-6) return `${sci(s)} ${rot.seg}`;
  if (s < 1e-3) return `${nf(s * 1e6, 2)} ${rot.us}`;
  if (s < 60) return `${nf(s, 3)} ${rot.seg}`;
  if (s < 3600) return `${nf(s / 60, 1)} ${tr('min')}`;
  if (s < 86400) return `${nf(s / 3600, 1)} ${tr('horas')}`;
  if (s < 3.156e7) return `${nf(s / 86400, 1)} ${tr('dias')}`;
  return `${sci(s / 3.156e7)} ${tr('anos')}`;
}
function pctVazio(f) {           // 100·(1−f) com os noves visíveis
  const p = f * 100;
  if (p >= 1) return nf(100 - p, 2) + ' %';
  const d = Math.min(17, Math.ceil(-Math.log10(p)) + 1);
  return (100 - p).toFixed(d).replace('.', C.S.lang === 'en' ? '.' : ',') + ' %';
}

// ---------- estado ----------
function st() { C.S.verd = Object.assign({ portal: null, feitos: [] }, C.S.verd || {}); return C.S.verd; }
async function dados() { const l = C.S.lang; if (!DATA[l]) DATA[l] = await C.fetchJSON(`/data/verdade/${l}.json`); return DATA[l]; }
const rank = () => C.rankOf(C.S.xp);
function bloqueio(e) {
  const r = e.req || {}, out = [];
  if (r.prev && !st().feitos.includes(r.prev)) out.push(tr('reqPrev', { n: r.prev.replace(/\D/g, '') }));
  if ((r.rank || 0) > rank()) out.push(tr('reqRank', { r: C.ranks()[r.rank] }) + ` (${60 * r.rank * r.rank} XP)`);
  return out;
}

// resumo para o Santuário (início)
export function tileHome(S) {
  const l = TVD[S.lang] || TVD.pt, v = S.verd || {};
  const total = (DATA[S.lang] && DATA[S.lang].estudos.length) || 2;
  return [l.home, v.portal ? l.homeS.replace('{n}', (v.feitos || []).length).replace('{t}', total) : l.homeTrancado];
}

// ================= COSMOS (fundo animado: estrelas, galáxia espiral, nebulosas) =================
let cv = null, cx = null, craf = 0, W = 0, H = 0, stars = [], gal = [], neb = null;
function cosmosBuild() {
  const D = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * D); cv.height = Math.round(H * D); cx.setTransform(D, 0, 0, D, 0, 0);
  stars = Array.from({ length: Math.min(420, Math.round(W * H / 2400)) }, () => ({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), p: Math.random() * 6.283, c: Math.random() < 0.12 ? '255,214,150' : Math.random() < 0.2 ? '150,200,255' : '230,250,255' }));
  gal = Array.from({ length: 1300 }, (_, i) => { const r = Math.pow(Math.random(), 0.8); const arm = i % 2; return { r, a: arm * Math.PI + r * 4.4 + (Math.random() - 0.5) * (0.9 - r * 0.5), s: Math.random(), j: (Math.random() - 0.5) * 0.05 }; });
  neb = document.createElement('canvas'); neb.width = Math.max(1, Math.round(W / 2)); neb.height = Math.max(1, Math.round(H / 2));
  const n = neb.getContext('2d');
  [[0.2, 0.75, 0.55, '120,40,160'], [0.85, 0.15, 0.5, '0,140,170'], [0.6, 0.95, 0.45, '170,90,40'], [0.05, 0.2, 0.35, '40,80,200']].forEach(([x, y, r, c]) => {
    const g = n.createRadialGradient(x * neb.width, y * neb.height, 0, x * neb.width, y * neb.height, r * Math.max(neb.width, neb.height));
    g.addColorStop(0, `rgba(${c},.28)`); g.addColorStop(1, `rgba(${c},0)`); n.fillStyle = g; n.fillRect(0, 0, neb.width, neb.height);
  });
}
function cosmosFrame(t) {
  cx.clearRect(0, 0, W, H);
  cx.drawImage(neb, 0, 0, W, H);
  for (const s of stars) {
    s.y += s.z * 0.04; if (s.y > H) s.y = 0;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 * (0.4 + s.z) + s.p));
    cx.fillStyle = `rgba(${s.c},${(a * (0.4 + s.z * 0.6)).toFixed(3)})`;
    const z = 0.5 + s.z * 1.3; cx.fillRect(s.x, s.y, z, z);
  }
  const gx = W * 0.74, gy = Math.min(H * 0.26, 230), R = Math.min(W, H) * 0.36, rot = t * 0.000045;
  const core = cx.createRadialGradient(gx, gy, 0, gx, gy, R * 0.32); core.addColorStop(0, 'rgba(255,236,190,.55)'); core.addColorStop(1, 'rgba(255,200,120,0)');
  cx.fillStyle = core; cx.beginPath(); cx.arc(gx, gy, R * 0.32, 0, 6.283); cx.fill();
  for (const p of gal) {
    const a = p.a + rot * (1.6 - p.r), rr = p.r * R;
    const x = gx + Math.cos(a) * rr, y = gy + Math.sin(a) * rr * 0.42 + p.j * R;
    const k = 1 - p.r; cx.fillStyle = `rgba(${Math.round(120 + 135 * k)},${Math.round(200 + 30 * k)},${Math.round(255 - 90 * k)},${(0.25 + 0.5 * p.s * (1 - p.r * 0.6)).toFixed(3)})`;
    cx.fillRect(x, y, p.s > 0.93 ? 1.8 : 1, p.s > 0.93 ? 1.8 : 1);
  }
  if (!reduz()) craf = requestAnimationFrame(cosmosFrame);
}
function cosmos(on) {
  cv = cv || $('#cosmos'); if (!cv) return;
  if (!cx) { cx = cv.getContext('2d'); addEventListener('resize', () => { if (craf || document.body.classList.contains('in-verdade')) { cosmosBuild(); if (reduz()) cosmosFrame(0); } }); }
  cancelAnimationFrame(craf); craf = 0;
  if (on) { cosmosBuild(); craf = requestAnimationFrame(cosmosFrame); }
}
document.addEventListener('visibilitychange', () => { if (!cv || !document.body.classList.contains('in-verdade')) return; if (document.hidden) { cancelAnimationFrame(craf); craf = 0; } else if (!craf) craf = requestAnimationFrame(cosmosFrame); });

// ---------- animações por elemento (param quando o elemento sai da tela/DOM) ----------
function loop(el, fn) {
  let vis = true, raf = 0;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); }) : null;
  if (io) io.observe(el);
  function tick(t) { raf = 0; if (!el.isConnected) { io && io.disconnect(); return; } fn(t); if (vis) raf = requestAnimationFrame(tick); }
  raf = requestAnimationFrame(tick);
}
function fit(cvs, h) { const D = Math.min(2, devicePixelRatio || 1), w = cvs.clientWidth || 320; cvs.width = Math.round(w * D); cvs.height = Math.round(h * D); const g = cvs.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); return [g, w, h]; }

// efeito "decodificando transmissão"
function decodifica(el, txt, dur = 1500) {
  if (reduz()) { el.textContent = txt; return; }
  const G = '01∆◊⌬⟁ΣΨΩ∞⋈⟡アイウエオカキ', t0 = performance.now(), n = txt.length;
  (function f(now) {
    if (!el.isConnected) return;
    const p = Math.min(1, (now - t0) / dur), k = Math.floor(p * n);
    let s = txt.slice(0, k);
    for (let i = 0; i < Math.min(n - k, 28); i++) s += txt[k + i] === ' ' ? ' ' : G[(Math.random() * G.length) | 0];
    el.textContent = s;
    if (p < 1) requestAnimationFrame(f); else el.textContent = txt;
  })(t0);
}

// ================= RENDER =================
export async function render() {
  st();
  const box = $('#vd-root'); if (!box) return;
  cosmos(true);
  let D;
  try { D = await dados(); } catch (e) { box.innerHTML = `<p class="card">⚠ ${esc(e.message)}</p>`; return; }
  if (!st().portal) return gate(box, D);
  if (atual) { const e = D.estudos.find(x => x.id === atual); if (e && !bloqueio(e).length) return estudo(box, D, e); atual = null; }
  mapa(box, D);
}

function cabecalho() {
  return `<header class="vd-head"><p class="kicker">${esc(tr('kicker'))}</p><h2 class="sec-t vd-t" id="h-verdade">${esc(tr('titulo'))}</h2><p class="sec-s">${esc(tr('sub'))}</p></header>`;
}
function avisoHTML() { return `<ul class="vd-aviso-l">${L().aviso.map(p => `<li>${rico(p)}</li>`).join('')}</ul>`; }

// ---------- Portal de Acesso ----------
function gate(box, D) {
  limpa();
  const passo = { aviso: 1, resp: 2, perg: 3, sint: 3 }[gateStep];
  let corpo = '';
  if (gateStep === 'aviso') corpo = `
    <article class="card vd-aviso" data-aviso>
      <p class="kicker">${esc(tr('avisoK'))}</p><h3 class="vd-h3">${esc(tr('avisoT'))}</h3>${avisoHTML()}
      <label class="tog vd-aceito"><input type="checkbox" data-aceito> <span>${esc(tr('aceito'))}</span></label>
      <div class="row"><button type="button" class="btn gold" data-seguir disabled>${esc(tr('seguir'))}</button></div>
    </article>`;
  if (gateStep === 'resp') corpo = `
    <article class="card vd-gate">
      <p class="kicker">${esc(tr('calibK'))} · ${esc(tr('passo', { n: passo }))}</p><h3 class="vd-h3">${esc(tr('respT'))}</h3><p class="sec-s">${esc(tr('respS'))}</p>
      <div class="vd-orb-w"><div class="vd-orb" data-orb><span data-fase>…</span></div></div>
      <div class="vd-sinal"><span>${esc(tr('sinal'))}</span><i><b data-sinal></b></i><em data-sinaln>0%</em></div>
    </article>`;
  if (gateStep === 'perg') corpo = `
    <article class="card vd-gate">
      <p class="kicker">${esc(tr('calibK'))} · ${esc(tr('passo', { n: passo }))}</p><h3 class="vd-h3">${esc(tr('perguntasT'))}</h3><p class="sec-s">${esc(tr('perguntasS'))}</p>
      ${L().qs.map((q, i) => `<fieldset class="vd-q" data-q="${i}"><legend>${i + 1}. ${esc(q.q)}</legend><div class="vd-ops">${q.o.map((o, j) => `<button type="button" class="chip" aria-pressed="false" data-op="${j}">${esc(o)}</button>`).join('')}</div><p class="vd-dica" hidden>${esc(q.dica || '')}</p></fieldset>`).join('')}
      <div class="row"><button type="button" class="btn gold" data-sintonizar disabled>${esc(tr('sintonizar'))}</button></div>
    </article>`;
  if (gateStep === 'sint') corpo = `
    <article class="card vd-gate vd-sint">
      <div class="vd-rings"><i></i><i></i><i></i><b>✶</b></div>
      <p class="vd-code" data-code>${esc(tr('sintonizando'))}</p>
      <p class="vd-escolhidos" data-esc hidden>${esc(tr('escolhidos'))}</p>
      <div class="row"><button type="button" class="btn gold" data-entrar hidden>${esc(tr('entrar'))}</button></div>
    </article>`;
  box.innerHTML = cabecalho() + corpo;
  if (gateStep === 'aviso') {
    const cb = $('[data-aceito]', box), b = $('[data-seguir]', box);
    cb.onchange = () => { b.disabled = !cb.checked; };
    b.onclick = () => { if (!cb.checked) return; gateStep = 'resp'; gate(box, D); };
  }
  if (gateStep === 'resp') respiracao(box, D);
  if (gateStep === 'perg') {
    const sel = {};
    $$('[data-q]', box).forEach(fs => {
      const i = +fs.dataset.q, q = L().qs[i];
      $$('[data-op]', fs).forEach(b => b.onclick = () => {
        const j = +b.dataset.op; $$('[data-op]', fs).forEach(x => x.setAttribute('aria-pressed', x === b));
        const ruim = q.ruim === j; $('.vd-dica', fs).hidden = !ruim;
        if (ruim) delete sel[i]; else sel[i] = j;
        $('[data-sintonizar]', box).disabled = Object.keys(sel).length < L().qs.length;
      });
    });
    $('[data-sintonizar]', box).onclick = () => { gateStep = 'sint'; gate(box, D); };
  }
  if (gateStep === 'sint') sintonia(box, D);
}
async function respiracao(box, D) {
  const orb = $('[data-orb]', box), fase = $('[data-fase]', box), bar = $('[data-sinal]', box), num = $('[data-sinaln]', box);
  const CIC = 3, T = 4000;
  for (let c = 0; c < CIC; c++) {
    for (const [k, cls] of [['inspire', 'in'], ['expire', 'out']]) {
      if (!orb.isConnected) return;
      fase.textContent = tr(k); orb.className = 'vd-orb ' + cls;
      const p = Math.round(((c * 2 + (cls === 'in' ? 1 : 2)) / (CIC * 2)) * 100);
      bar.style.width = p + '%'; num.textContent = p + '%';
      await espera(T);
    }
  }
  if (!orb.isConnected) return;
  gateStep = 'perg'; gate(box, D);
}
async function sintonia(box, D) {
  const code = $('[data-code]', box);
  C.voz.unlock();
  await espera(300); if (!code.isConnected) return;
  decodifica(code, 'λ 2126 · ✶ · ' + tr('sintonizando'), 900);
  await espera(1600); if (!code.isConnected) return;
  st().portal = new Date().toISOString(); C.save();
  code.classList.add('ok'); decodifica(code, tr('sintonizado'), 900);
  $('[data-esc]', box).hidden = false; $('[data-entrar]', box).hidden = false;
  C.voz.clip('vd-portal', D.portal.voz);
  $('[data-entrar]', box).onclick = () => { gateStep = 'aviso'; render(); };
}

// ---------- Mapa das Transmissões ----------
function mapa(box, D) {
  limpa();
  const feitos = new Set(st().feitos);
  box.innerHTML = cabecalho() + `
    <details class="card vd-aviso mini"><summary><span class="kicker">${esc(tr('avisoK'))}</span><span>${esc(tr('avisoCurto'))}</span></summary>${avisoHTML()}</details>
    <div class="vd-hud"><span>${esc(tr('sinal'))} <b>98,6%</b></span><span>✶ ${feitos.size}/${D.estudos.length}</span><span>${esc(C.ranks()[rank()])}</span></div>
    <section class="vd-mapa" aria-labelledby="vd-mapa-k">
      <p class="kicker" id="vd-mapa-k">${esc(tr('mapaK'))}</p><p class="sec-s">${esc(tr('mapaS'))}</p>
      <ol class="vd-nos">${D.mapa.map(m => {
        const e = D.estudos.find(x => x.id === m.id);
        const b = e ? bloqueio(e) : null;
        const est = !e ? 'rec' : feitos.has(e.id) ? 'ok' : b.length ? 'lock' : 'open';
        const lab = { rec: tr('emRecepcao'), ok: tr('concluida'), lock: tr('bloqueada'), open: tr('aberta') }[est];
        return `<li class="vd-no ${est}"><button type="button" ${e ? `data-est="${e.id}"` : 'disabled'} aria-label="${esc(m.n + '. ' + m.t)}">
          <span class="vd-n">${String(m.n).padStart(2, '0')}</span>
          <span class="vd-no-t"><b>${esc(m.t)}</b><small>${esc(m.s)}</small>${est === 'lock' ? `<small class="vd-req">🔒 ${esc(b.join(' · '))}</small>` : ''}</span>
          <span class="vd-st">${esc(lab)}</span></button></li>`;
      }).join('')}</ol>
    </section>
    <div class="row"><button type="button" class="link" data-recal>${esc(tr('recalibrar'))}</button></div>`;
  $$('[data-est]', box).forEach(b => b.onclick = () => {
    const e = D.estudos.find(x => x.id === b.dataset.est), bl = bloqueio(e);
    if (bl.length) { C.toast('🔒 ' + bl.join(' · ')); return; }
    atual = e.id; render(); scrollTo({ top: 0 });
  });
  $('[data-recal]', box).onclick = () => { st().portal = null; C.save(); gateStep = 'aviso'; render(); };
}

// ---------- Estudo ----------
function estudo(box, D, e) {
  limpa();
  const feito = st().feitos.includes(e.id);
  box.innerHTML = `
    <button type="button" class="voltar" data-vvolta>${esc(tr('voltar'))}</button>
    <header class="vd-tx-head card">
      <p class="vd-code">${esc(tr('recebendo'))} · ${esc(e.codigo)}</p>
      <h2 class="sec-t vd-t" id="h-verdade">${esc(e.t)}</h2><p class="livro-sub">${esc(e.s)}</p>
      <div class="vd-onda" aria-hidden="true"><canvas data-onda></canvas></div>
      <p class="vd-intro" data-intro></p>
      <div class="row"><button type="button" class="btn gold" data-ouvir="${esc(e.voz.intro)}">${esc(tr('ouvir'))}</button></div>
    </header>
    ${e.secoes.map((s, i) => secao(s, i)).join('')}
    <article class="card vd-tx">
      <p class="vd-badge tx">✶ ${esc(tr('tx'))}<small>${esc(tr('txS'))}</small></p>
      <h3 class="vd-h3">${esc(e.interp.t)}</h3>
      ${e.interp.p.map(p => `<p>${rico(p)}</p>`).join('')}
      <div class="row"><button type="button" class="btn ghost" data-ouvir="${esc(e.voz.interp)}">${esc(tr('ouvir'))}</button></div>
    </article>
    <article class="card vd-pratica">
      <p class="vd-badge pr">◈ ${esc(tr('pratica'))}</p><h3 class="vd-h3">${esc(e.pratica.t)}</h3>
      <ol>${e.pratica.passos.map(p => `<li>${rico(p)}</li>`).join('')}</ol>
    </article>
    <article class="card vd-ref">
      <p class="vd-badge">✎ ${esc(tr('reflexao'))}</p><p class="vd-perg">${esc(e.reflexao)}</p>
      <textarea rows="4" maxlength="4000" data-ref placeholder="${esc(tr('refPh'))}"></textarea>
      <div class="row"><button type="button" class="btn" data-salvar>${esc(tr('salvarDiario'))}</button></div>
    </article>
    <details class="card vd-fontes"><summary class="kicker">${esc(tr('fontes'))} (${e.fontes.length})</summary>
      <ol>${e.fontes.map(f => `<li>${f.u ? `<a href="${esc(f.u)}" target="_blank" rel="noopener noreferrer">${esc(f.t)}</a>` : esc(f.t)}</li>`).join('')}</ol>
    </details>
    <div class="row"><button type="button" class="btn gold" data-concluir ${feito ? 'disabled' : ''}>${esc(feito ? tr('concluidaBtn') : tr('concluir', { xp: e.xp }))}</button></div>
    <p class="nota">${esc(tr('rodape'))}</p>`;
  decodifica($('[data-intro]', box), e.intro, 1800);
  onda($('[data-onda]', box));
  $('[data-vvolta]', box).onclick = () => { C.voz.stop(); atual = null; render(); scrollTo({ top: 0 }); };
  $$('[data-ouvir]', box).forEach(b => b.onclick = () => {
    const id = b.dataset.ouvir;
    if (C.voz.playing === id) { C.voz.stop(); return; }
    const txt = id === e.voz.intro ? e.intro : e.interp.t + '. ' + e.interp.p.join(' ');
    $$('[data-ouvir]', box).forEach(x => x.textContent = tr('ouvir'));
    b.textContent = tr('parar');
    C.voz.unlock();
    Promise.resolve(C.voz.clip(id, txt)).then(() => { if (b.isConnected) b.textContent = tr('ouvir'); });
  });
  $('[data-salvar]', box).onclick = async (ev) => {
    const t = $('[data-ref]', box).value.trim(); if (!t) { $('[data-ref]', box).focus(); return; }
    try { await C.salvarDiario(`${e.reflexao}\n\n${t}`, 'insight', 'verdade:' + e.id); C.toast(tr('salvo')); ev.currentTarget.disabled = true; } catch (er) { C.toast('⚠ ' + er.message); }
  };
  $('[data-concluir]', box).onclick = (ev) => {
    if (st().feitos.includes(e.id)) return;
    st().feitos.push(e.id); C.save(); C.ganharXP(e.xp);
    ev.currentTarget.textContent = tr('concluidaBtn'); ev.currentTarget.disabled = true;
  };
  e.secoes.forEach((s, i) => { const el = $(`[data-sec="${i}"]`, box); if (s.tipo === 'grafico' && GRAF[s.g]) GRAF[s.g](s, $('[data-viz]', el)); if (s.tipo === 'calc' && CALC[s.c]) CALC[s.c](s, $('[data-viz]', el)); });
  // tabelas: as linhas acendem quando entram na tela
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('on'); io.unobserve(x.target); } }), { threshold: 0.2 });
    $$('.htable', box).forEach(t => io.observe(t));
  } else $$('.htable', box).forEach(t => t.classList.add('on'));
}
function formulas(f) { return f && f.length ? `<div class="vd-forms">${f.map(x => `<div class="vd-f"><div class="vd-fe">${rico(x.e)}</div><small>${esc(x.l)}</small></div>`).join('')}</div>` : ''; }
function secao(s, i) {
  if (s.tipo === 'ciencia') return `<article class="card vd-sci" data-sec="${i}"><p class="vd-badge sci">⚛ ${esc(tr('ciencia'))}<small>${esc(tr('cienciaS'))}</small></p><h3 class="vd-h3">${esc(s.t)}</h3>${s.p.map(p => `<p>${rico(p)}</p>`).join('')}${formulas(s.f)}</article>`;
  if (s.tipo === 'tabela') return `<article class="card vd-tab" data-sec="${i}"><p class="vd-badge">▦ ${esc(tr('tabela'))}</p><h3 class="vd-h3">${esc(s.t)}</h3>
    <div class="htable-w"><table class="htable"><thead><tr>${s.cols.map(c => `<th scope="col">${rico(c)}</th>`).join('')}</tr></thead><tbody>${s.rows.map((r, k) => `<tr style="--k:${k}">${r.map((c, j) => j ? `<td>${rico(c)}</td>` : `<th scope="row">${rico(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${s.nota ? `<p class="nota">${esc(s.nota)}</p>` : ''}</article>`;
  if (s.tipo === 'grafico') return `<article class="card vd-viz" data-sec="${i}"><p class="vd-badge">◎ ${esc(tr('grafico'))}</p><h3 class="vd-h3">${esc(s.t)}</h3><p class="sec-s">${esc(s.l || '')}</p><div data-viz></div></article>`;
  if (s.tipo === 'calc') return `<article class="card vd-calc" data-sec="${i}"><p class="vd-badge calc">∑ ${esc(tr('calc'))}</p><h3 class="vd-h3">${esc(s.t)}</h3>${formulas(s.f)}<div data-viz></div>${s.rot && s.rot.nota ? `<p class="nota vd-nota">${esc(s.rot.nota)}</p>` : ''}</article>`;
  if (s.tipo === 'ressalva') return `<article class="card vd-ress" data-sec="${i}"><p class="vd-badge warn">⚠ ${esc(tr('ressalva'))}</p><h3 class="vd-h3">${esc(s.t)}</h3>${s.p.map(p => `<p>${rico(p)}</p>`).join('')}</article>`;
  return '';
}
function limpa() { timers.forEach(t => clearTimeout(t)); timers.clear(); }
function linhasOut(rows) { return `<dl class="vd-out">${rows.map(([k, v]) => `<div class="vd-o"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`; }

// onda de "sinal recebido" no cabeçalho
function onda(cvs) {
  const [g, w, h] = fit(cvs, 46);
  loop(cvs, (t) => {
    g.clearRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) {
      g.beginPath(); g.strokeStyle = ['rgba(94,247,255,.85)', 'rgba(255,210,122,.6)', 'rgba(0,255,156,.4)'][k]; g.lineWidth = k ? 1 : 1.6;
      for (let x = 0; x <= w; x += 3) { const y = h / 2 + Math.sin(x / (18 + k * 7) + t / (380 + k * 140)) * (h * 0.32) * Math.sin(x / w * Math.PI) * (0.6 + 0.4 * Math.sin(t / 700 + k)); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  });
}

// ================= GRÁFICOS =================
const GRAF = {
  escala(s, el) {
    const its = s.itens;
    el.innerHTML = `<canvas class="vd-cv" data-cv></canvas>
      <label class="slider"><span data-lab></span><input type="range" min="-35" max="27" step="0.1" value="0.2" data-n aria-label="log10"></label>
      <div class="vd-read"><b data-big></b><span data-obj></span></div>`;
    const cvs = $('[data-cv]', el), inp = $('[data-n]', el);
    let [g, w, h] = fit(cvs, 190);
    const A = -36, B = 28, X = (v) => 14 + (v - A) / (B - A) * (w - 28);
    const med = (-34.8 + 26.9) / 2;
    const upd = () => {
      const n = +inp.value; let best = its[0];
      for (const it of its) if (Math.abs(it[0] - n) < Math.abs(best[0] - n)) best = it;
      $('[data-big]', el).innerHTML = `10<sup>${nf(n, 1).replace('-', '−')}</sup> m`;
      $('[data-obj]', el).textContent = '≈ ' + best[1];
      $('[data-lab]', el).innerHTML = `${esc(fmtLenTxt(Math.pow(10, n)))}`;
    };
    function fmtLenTxt(m) { return fmtLen(m).replace(/<sup>(.*?)<\/sup>/g, '^$1'); }
    inp.oninput = upd; upd();
    addEventListener('resize', () => { if (cvs.isConnected) [g, w, h] = fit(cvs, 190); });
    loop(cvs, (t) => {
      const n = +inp.value;
      g.clearRect(0, 0, w, h);
      // zoom infinito: anéis em potências de dez
      const cxp = w / 2, cyp = 70, fr = ((n % 1) + 1) % 1;
      for (let k = -1; k < 5; k++) { const r = 6 * Math.pow(10, (k + 1 - fr) / 2.2); if (r > 4 && r < w) { g.beginPath(); g.strokeStyle = `rgba(94,247,255,${Math.max(0, 0.55 - k * 0.1).toFixed(2)})`; g.lineWidth = 1; g.arc(cxp, cyp, r, 0, 6.283); g.stroke(); } }
      const pul = 4 + 2 * Math.sin(t / 300); g.fillStyle = 'rgba(255,210,122,.9)'; g.shadowColor = '#ffd27a'; g.shadowBlur = 16; g.beginPath(); g.arc(cxp, cyp, pul, 0, 6.283); g.fill(); g.shadowBlur = 0;
      // eixo
      const y0 = 150; g.strokeStyle = 'rgba(94,247,255,.6)'; g.beginPath(); g.moveTo(X(A), y0); g.lineTo(X(B), y0); g.stroke();
      g.font = '9px Orbitron, sans-serif'; g.textAlign = 'center';
      for (let v = -35; v <= 25; v += 10) { g.fillStyle = 'rgba(134,174,166,.9)'; g.fillRect(X(v), y0 - 4, 1, 8); g.fillText('10' + (v < 0 ? '⁻' : '') + String(Math.abs(v)).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''), X(v), y0 + 18); }
      for (const it of its) { const hu = Math.abs(it[0] - 0.23) < 0.01; g.fillStyle = hu ? '#ffd27a' : 'rgba(0,255,156,.85)'; g.beginPath(); g.arc(X(it[0]), y0, hu ? 4 : 2.6, 0, 6.283); g.fill(); }
      g.fillStyle = '#ff6b9a'; g.fillRect(X(med) - 0.5, y0 - 12, 1, 24);
      g.fillStyle = 'rgba(255,107,154,.9)'; g.fillText(tr('medio'), X(med), y0 - 16);
      g.fillStyle = 'rgba(255,210,122,.95)'; g.fillText(tr('aqui'), X(0.23), y0 + 32);
      // cursor
      const xc = X(n); const gr = g.createLinearGradient(0, 100, 0, y0); gr.addColorStop(0, 'rgba(94,247,255,0)'); gr.addColorStop(1, 'rgba(94,247,255,.8)');
      g.fillStyle = gr; g.fillRect(xc - 1.5, 104, 3, y0 - 104); g.fillStyle = '#eaffff'; g.beginPath(); g.arc(xc, y0, 5, 0, 6.283); g.fill();
    });
  },
  fenda(s, el) {
    const R = s.rot;
    el.innerHTML = `<div class="seg" role="tablist"><button type="button" role="tab" aria-selected="true" data-det="0">${esc(R.sem)}</button><button type="button" role="tab" aria-selected="false" data-det="1">${esc(R.com)}</button></div>
      <canvas class="vd-cv" data-cv></canvas><p class="nota"><b data-cnt>0</b> ${esc(R.n)}</p>`;
    const cvs = $('[data-cv]', el); let [g, w, h] = fit(cvs, 230);
    let det = 0, pts = [];
    const sinc2 = (u) => u === 0 ? 1 : Math.pow(Math.sin(u) / u, 2);
    const I = (x) => det ? 0.5 * (sinc2(3.2 * (x - 0.12)) + sinc2(3.2 * (x + 0.12))) : Math.pow(Math.cos(10 * x), 2) * sinc2(3.2 * x);
    const amostra = () => { for (let k = 0; k < 200; k++) { const x = Math.random() * 2 - 1; if (Math.random() < I(x)) return x; } return 0; };
    $$('[data-det]', el).forEach(b => b.onclick = () => { det = +b.dataset.det; pts = []; $$('[data-det]', el).forEach(x => x.setAttribute('aria-selected', x === b)); });
    loop(cvs, () => {
      if (pts.length < 2600) for (let k = 0; k < 7; k++) pts.push([amostra(), Math.random()]);
      g.clearRect(0, 0, w, h);
      const top = 10, sh = 130;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(10, top, w - 20, sh);
      g.fillStyle = 'rgba(94,247,255,.85)';
      for (const [x, y] of pts) g.fillRect(w / 2 + x * (w / 2 - 14) - 0.7, top + 3 + y * (sh - 6), 1.4, 1.4);
      // curva |ψ|²
      g.beginPath(); g.strokeStyle = det ? '#ffd27a' : '#00ff9c'; g.lineWidth = 1.6;
      for (let px = 0; px <= w - 28; px++) { const x = px / (w - 28) * 2 - 1, y = h - 12 - I(x) * (h - top - sh - 26); px ? g.lineTo(14 + px, y) : g.moveTo(14 + px, y); }
      g.stroke();
      $('[data-cnt]', el).textContent = pts.length.toLocaleString(LOC());
    });
  }
};

// ================= CALCULADORAS =================
const C2 = 299792458 ** 2;
const CALC = {
  emc2(s, el) {
    const R = s.rot, U = L().unidades;
    el.innerHTML = `<div class="vd-in">
        <label><span>${esc(R.massa)}</span><input type="number" min="0" step="any" value="1" inputmode="decimal" data-m></label>
        <label><span>${esc(R.un)}</span><select data-u>${U.map(([u, f]) => `<option value="${f}" ${u === 'g' ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
        <label class="full"><span>${esc(R.proc)}</span><select data-p>${R.procs.map(([t, f]) => `<option value="${f}">${esc(t)}</option>`).join('')}</select></label>
      </div><div data-out></div><canvas class="vd-cv" data-cv></canvas><p class="nota" data-leg></p>`;
    const cvs = $('[data-cv]', el); let [g, w, h] = fit(cvs, 70);
    let logE = 0;
    const refs = [[Math.log10(6.3e13), '☢'], [Math.log10(6.2e20), '🌍'], [Math.log10(3.828e26), '☀']];
    $('[data-leg]', el).textContent = tr('legE');
    const upd = () => {
      const m = Math.max(0, +$('[data-m]', el).value || 0) * +$('[data-u]', el).value, f = +$('[data-p]', el).value;
      const E = m * f * C2, kwh = E / 3.6e6, o = R.saidas;
      logE = E > 0 ? Math.log10(E) : 0;
      $('[data-out]', el).innerHTML = linhasOut([
        [o.j, `<b class="big">${sci(E)} J</b>`], [o.kwh, sci(kwh) + ' kWh'], [o.tnt, sci(E / 4.184e9)], [o.hiro, sci(E / 6.3e13)],
        [o.sol, fmtDur(E / 3.828e26, R)], [o.mundo, sci(E / 6.2e20 * 100) + ' %'], [o.casa, sci(kwh / 2000)]]);
    };
    $$('input,select', el).forEach(x => x.oninput = upd); upd();
    loop(cvs, (t) => {
      g.clearRect(0, 0, w, h);
      const A = 0, B = 30, X = (v) => 12 + (Math.max(A, Math.min(B, v)) - A) / (B - A) * (w - 24), y = 34;
      const gr = g.createLinearGradient(12, 0, w - 12, 0); gr.addColorStop(0, 'rgba(0,255,156,.25)'); gr.addColorStop(0.6, 'rgba(94,247,255,.35)'); gr.addColorStop(1, 'rgba(255,210,122,.5)');
      g.fillStyle = gr; g.fillRect(12, y - 5, w - 24, 10);
      g.fillStyle = 'rgba(94,247,255,.95)'; g.shadowColor = '#5ef7ff'; g.shadowBlur = 12 + 6 * Math.sin(t / 250); g.fillRect(12, y - 5, X(logE) - 12, 10); g.shadowBlur = 0;
      g.font = '13px sans-serif'; g.textAlign = 'center';
      for (const [v, ic] of refs) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(X(v), y - 9, 1, 18); g.fillText(ic, X(v), y - 13); }
      g.font = '9px Orbitron, sans-serif'; g.fillStyle = 'rgba(134,174,166,.9)';
      for (let v = 0; v <= 30; v += 10) g.fillText(`10^${v} J`, X(v), y + 24);
    });
  },
  vazio(s, el) {
    const R = s.rot;
    el.innerHTML = `<div class="vd-in">
        <label class="full"><span>${esc(R.elem)}</span><select data-el>${R.els.map((x, i) => `<option value="${i}">${esc(x[0])}</option>`).join('')}</select></label>
      </div>
      <label class="slider"><span>${esc(R.rn)}: <b data-rnv></b></span><input type="range" min="0.5" max="8" step="0.01" data-rn></label>
      <label class="slider"><span>${esc(R.ra)}: <b data-rav></b></span><input type="range" min="25" max="300" step="0.1" data-ra></label>
      <canvas class="vd-cv" data-cv></canvas><div data-out></div>
      <h4 class="vd-h4">${esc(R.compT)}</h4>
      <div class="vd-in"><label><span>${esc(R.kg)}</span><input type="number" min="0" step="any" value="70" inputmode="decimal" data-kg></label>
        <div class="vd-pres"><button type="button" class="chip" data-kgp="70">${esc(R.voce)}</button><button type="button" class="chip" data-kgp="4.05e11">${esc(R.hum)}</button></div></div>
      <div data-out2></div>`;
    const cvs = $('[data-cv]', el); let [g, w, h] = fit(cvs, 150);
    const rn = $('[data-rn]', el), ra = $('[data-ra]', el), sel = $('[data-el]', el);
    let ratio = 1;
    const setEl = () => { const x = R.els[+sel.value]; rn.value = x[1]; ra.value = x[2]; upd(); };
    const upd = () => {
      const a = +rn.value, b = +ra.value * 1000; ratio = b / a; const f = Math.pow(a / b, 3);
      $('[data-rnv]', el).textContent = nf(a, 2); $('[data-rav]', el).textContent = nf(+ra.value, 1);
      $('[data-out]', el).innerHTML = linhasOut([[R.razao, `${nf(ratio, 0)} ${esc(R.vezes)}`], [R.ocup, sci(f)], [R.vazio, `<b class="big">${pctVazio(f)}</b>`], [R.gude, fmtLen(ratio * 0.01)]]);
    };
    const upd2 = () => { const kg = Math.max(0, +$('[data-kg]', el).value || 0), v = kg / 2.3e17; $('[data-out2]', el).innerHTML = linhasOut([[R.vol, v < 1e-6 ? sci(v * 1e9) + ' mm³' : sci(v * 1e6) + ' cm³'], [R.lado, fmtLen(Math.cbrt(v))]]); };
    sel.onchange = setEl; rn.oninput = upd; ra.oninput = upd; $('[data-kg]', el).oninput = upd2;
    $$('[data-kgp]', el).forEach(b => b.onclick = () => { $('[data-kg]', el).value = b.dataset.kgp; upd2(); });
    setEl(); upd2();
    loop(cvs, (t) => {
      g.clearRect(0, 0, w, h);
      const cx0 = w / 2, cy0 = h / 2, Ra = h / 2 - 8;
      const gr = g.createRadialGradient(cx0, cy0, 0, cx0, cy0, Ra); gr.addColorStop(0, 'rgba(94,247,255,.10)'); gr.addColorStop(0.7, 'rgba(94,247,255,.06)'); gr.addColorStop(1, 'rgba(94,247,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx0, cy0, Ra, 0, 6.283); g.fill();
      g.strokeStyle = 'rgba(94,247,255,.35)'; g.setLineDash([3, 5]); g.beginPath(); g.arc(cx0, cy0, Ra, 0, 6.283); g.stroke(); g.setLineDash([]);
      for (let k = 0; k < 40; k++) { const a = k * 2.4 + t / 900, r = Ra * (0.25 + 0.75 * Math.abs(Math.sin(k * 1.7 + t / 1300))); g.fillStyle = 'rgba(94,247,255,.35)'; g.fillRect(cx0 + Math.cos(a) * r, cy0 + Math.sin(a) * r, 1.3, 1.3); }
      const rnp = Math.max(Ra / ratio, 0.0001); g.fillStyle = '#ffd27a'; g.shadowColor = '#ffd27a'; g.shadowBlur = 10; g.beginPath(); g.arc(cx0, cy0, Math.max(1.4, rnp), 0, 6.283); g.fill(); g.shadowBlur = 0;
      g.font = '9px Orbitron, sans-serif'; g.fillStyle = 'rgba(255,210,122,.9)'; g.textAlign = 'left';
      g.fillText(`← ${tr('ampliado')} ×${nf(Math.max(1, 1.4 / rnp), 0)}`, cx0 + 8, cy0 + 3);
    });
  },
  giro(s, el) {
    const R = s.rot;
    el.innerHTML = `<div class="vd-pres">${R.pres.map((p, i) => `<button type="button" class="chip" aria-pressed="${i === 0}" data-pr="${i}">${esc(p[0])}</button>`).join('')}</div>
      <div class="vd-in"><label class="full"><span>${esc(R.w1)}</span><input type="number" min="0" step="any" data-w1></label>
        <label><span>${esc(R.r1)} (<i data-un></i>)</span><input type="number" min="0" step="any" data-r1></label>
        <label><span>${esc(R.r2)} (<i data-un></i>)</span><input type="number" min="0" step="any" data-r2></label></div>
      <canvas class="vd-cv" data-cv></canvas><div data-out></div>`;
    const cvs = $('[data-cv]', el); let [g, w, h] = fit(cvs, 170);
    let w1 = 1, r1 = 1, r2 = 1, ang = 0, last = 0;
    const setP = (i) => { const p = R.pres[i]; $('[data-w1]', el).value = p[1]; $('[data-r1]', el).value = p[2]; $('[data-r2]', el).value = p[3]; $$('[data-un]', el).forEach(x => x.textContent = p[4]); $$('[data-pr]', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.pr === i)); upd(); };
    const upd = () => {
      w1 = Math.max(0, +$('[data-w1]', el).value || 0); r1 = Math.max(1e-9, +$('[data-r1]', el).value || 1); r2 = Math.max(1e-9, +$('[data-r2]', el).value || 1);
      const k = Math.pow(r1 / r2, 2);
      $('[data-out]', el).innerHTML = linhasOut([[R.w2, `<b class="big">${sci(w1 * k)} ${esc(R.un)}</b>`], [R.fator, '× ' + sci(k)], [R.en, '× ' + sci(k)]]);
    };
    $$('[data-pr]', el).forEach(b => b.onclick = () => setP(+b.dataset.pr));
    $$('input', el).forEach(x => x.oninput = upd); setP(0);
    loop(cvs, (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      const ph = (Math.sin(t / 1600) + 1) / 2;                 // braços abrindo e fechando
      const r = r1 + (r2 - r1) * ph, wv = w1 * Math.pow(r1 / r, 2);
      const vis = Math.min(3, 0.4 + Math.log10(1 + wv / Math.max(w1, 1e-9)) * 1.4) * (w1 > 0 ? 1 : 0); // velocidade visual comprimida
      ang += vis * 6.283 * dt * 0.5;
      g.clearRect(0, 0, w, h);
      const cx0 = w / 2, cy0 = h / 2 - 6, Lmax = h / 2 - 22, Lr = Lmax * (r / Math.max(r1, r2));
      g.strokeStyle = 'rgba(94,247,255,.25)'; g.beginPath(); g.arc(cx0, cy0, Lmax, 0, 6.283); g.stroke();
      g.strokeStyle = '#5ef7ff'; g.lineWidth = 3; g.shadowColor = '#5ef7ff'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(cx0 - Math.cos(ang) * Lr, cy0 - Math.sin(ang) * Lr); g.lineTo(cx0 + Math.cos(ang) * Lr, cy0 + Math.sin(ang) * Lr); g.stroke();
      g.fillStyle = '#ffd27a'; [1, -1].forEach(sg => { g.beginPath(); g.arc(cx0 + sg * Math.cos(ang) * Lr, cy0 + sg * Math.sin(ang) * Lr, 5, 0, 6.283); g.fill(); });
      g.beginPath(); g.arc(cx0, cy0, 9, 0, 6.283); g.fill(); g.shadowBlur = 0; g.lineWidth = 1;
      g.font = '10px Orbitron, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(234,255,255,.9)';
      g.fillText(`ω = ${sci(wv).replace(/<sup>(.*?)<\/sup>/, '^$1')} ${R.un}`, cx0, h - 6);
    });
  },
  pendulo(s, el) {
    const R = s.rot;
    el.innerHTML = `<div class="vd-in"><label class="full"><span>${esc(R.g)}</span><select data-g>${R.gs.map(([n, v]) => `<option value="${v}">${esc(n)} · g = ${nf(v, 2)} m/s²</option>`).join('')}</select></label></div>
      <label class="slider"><span>${esc(R.h)}: <b data-hv></b></span><input type="range" min="0.1" max="5" step="0.1" value="2" data-h></label>
      <canvas class="vd-cv" data-cv></canvas><p class="vd-leg"><i style="background:#00ff9c"></i>${esc(R.ep)} <i style="background:#5ef7ff"></i>${esc(R.ec)} <i style="background:#ffd27a"></i>${esc(R.tot)}</p><div data-out></div>`;
    const cvs = $('[data-cv]', el); let [g, w, h] = fit(cvs, 200);
    const Lp = 5; let gv = 9.81, hh = 2, th = 0, om = 0, last = 0;
    const reset = () => { gv = +$('[data-g]', el).value; hh = +$('[data-h]', el).value; th = Math.acos(1 - hh / Lp); om = 0; $('[data-hv]', el).textContent = nf(hh, 1);
      const v = Math.sqrt(2 * gv * hh); $('[data-out]', el).innerHTML = linhasOut([[R.v, `<b class="big">${nf(v, 2)} m/s</b> · ${nf(v * 3.6, 1)} km/h`]]); };
    $('[data-g]', el).onchange = reset; $('[data-h]', el).oninput = reset; reset();
    loop(cvs, (t) => {
      let dt = last ? Math.min(0.04, (t - last) / 1000) : 0; last = t;
      for (let k = 0; k < 8; k++) { om += -(gv / Lp) * Math.sin(th) * dt / 8; th += om * dt / 8; }
      // corrige deriva numérica mantendo a energia total exata
      const yv = Lp * (1 - Math.cos(th)); const v2 = Math.max(0, 2 * gv * (hh - yv)); om = Math.sign(om || -th) * Math.sqrt(v2) / Lp;
      g.clearRect(0, 0, w, h);
      const px = w * 0.3, py = 14, sc = Math.min((h - 40) / Lp, (w - 130 - w * 0.3) / Lp), bx = px + Math.sin(th) * Lp * sc, by = py + Math.cos(th) * Lp * sc;
      g.strokeStyle = 'rgba(94,247,255,.25)'; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(px - Lp * sc * 0.9, py + (Lp - hh) * sc); g.lineTo(px + Lp * sc * 0.9, py + (Lp - hh) * sc); g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#5ef7ff'; g.beginPath(); g.moveTo(px, py); g.lineTo(bx, by); g.stroke();
      g.fillStyle = '#ffd27a'; g.shadowColor = '#ffd27a'; g.shadowBlur = 14; g.beginPath(); g.arc(bx, by, 8, 0, 6.283); g.fill(); g.shadowBlur = 0;
      const tot = gv * hh, ep = gv * yv, ec = Math.max(0, tot - ep), bw = 16, base = h - 14, bh = h - 34, x0 = w - 92;
      [[ep, '#00ff9c', R.ep], [ec, '#5ef7ff', R.ec], [tot, '#ffd27a', R.tot]].forEach(([v, c, n], i) => {
        const hv = bh * v / tot; g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x0 + i * 30, base - bh, bw, bh);
        g.fillStyle = c; g.fillRect(x0 + i * 30, base - hv, bw, hv);
      });
    });
  }
};

// ---------- integração ----------
export function aplicaLang() { if (!C) return; $$('[data-vd]').forEach(el => { const v = L()[el.dataset.vd]; if (typeof v === 'string') el.textContent = v; }); }
export function initVerdade(ctx) { C = ctx; st(); aplicaLang(); dados().catch(() => {}); }
export function sair(v) { if (v !== 'verdade') { limpa(); cosmos(false); } }
