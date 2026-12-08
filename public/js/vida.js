// Solara Despertar 2126 · Vida: Rituais, Diário do Observador, Cápsula do Tempo, Biblioteca por nível, Offline e Dados.
// Tudo funciona sem servidor: diário e cápsulas ficam no IndexedDB do aparelho; progresso no localStorage.
import { TV } from './vida-i18n.js';
import { EMO, detecta, EXTRA_STOP } from './vida-lex.js';
import { norm, toks } from './kb-core.js';
import { tileHome as verdadeTile } from './verdade.js';
import { tileHome as arqTile, tileGuia as arqGuiaTile } from './arquetipos.js';

let C = null;            // contexto vindo do app.js
let RIT = null, BIB = null, MIDIA = null;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = () => TV[C.S.lang];
const tr = (k, o = {}) => String(L()[k] ?? k).replace(/\{(\w+):([^|}]*)\|([^}]*)\}/g, (_, x, a, b) => +o[x] === 1 ? a : b).replace(/\{(\w+)\}/g, (_, x) => o[x] ?? '');
const EMOK = Object.fromEntries(EMO.map(e => [e.k, e]));
const pad = (n) => String(n).padStart(2, '0');
export const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const LOC = () => ({ pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[C.S.lang]);
const fmtData = (iso, opt = { dateStyle: 'medium' }) => new Date(iso).toLocaleDateString(LOC(), opt);
const fmtDH = (iso) => new Date(iso).toLocaleString(LOC(), { dateStyle: 'medium', timeStyle: 'short' });
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- IndexedDB ----------
let _db = null;
function db() {
  if (_db) return _db;
  _db = new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('sem-idb'));
    const r = indexedDB.open('solara-vida', 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('diario')) d.createObjectStore('diario', { keyPath: 'id' }); if (!d.objectStoreNames.contains('capsulas')) d.createObjectStore('capsulas', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return _db;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); });
}
const todos = (store) => tx(store, 'readonly', s => s.getAll()).then(a => a || []).catch(() => []);
const grava = (store, obj) => tx(store, 'readwrite', s => s.put(obj));
const apaga = (store, id) => tx(store, 'readwrite', s => s.delete(id));

// ---------- estado ----------
function st() {
  const S = C.S;
  S.rit = Object.assign({ dias: {}, melhor: 0, lembrete: { on: false, m: '07:00', n: '21:00', ult: '' } }, S.rit || {});
  S.lib = Object.assign({ lidas: [] }, S.lib || {});
  S.diar = Object.assign({ xpDias: [] }, S.diar || {});
  return S;
}
export function streak() {
  const D = st().rit.dias; let n = 0; const d = new Date();
  if (!D[dkey(d)]) d.setDate(d.getDate() - 1);
  while (D[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const melhor = () => Math.max(st().rit.melhor || 0, streak());
const rank = () => C.rankOf(C.S.xp);
const diaIdx = () => { if (!RIT) return 0; const d = new Date(); const ms = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); return Math.floor(ms / 864e5) % RIT.dias.length; };

async function carrega() {
  if (!RIT) RIT = await C.fetchJSON('/data/rituais.json');
  if (!BIB) BIB = await C.fetchJSON('/data/biblioteca.json');
}

// ---------- idioma ----------
export function aplicaLang() {
  $$('[data-v]').forEach(el => { const v = L()[el.dataset.v]; if (typeof v === 'string') el.textContent = v; });
  $$('[data-vph]').forEach(el => el.placeholder = L()[el.dataset.vph] || '');
  home();
}

// ---------- início: santuário ----------
export async function home() {
  const box = $('#vida-home'); if (!box || !C) return;
  st();
  let nd = 0, nc = 0, prox = null;
  try { const [d, c] = await Promise.all([todos('diario'), todos('capsulas')]); nd = d.length; nc = c.length; prox = c.filter(x => !aberta(x)).sort((a, b) => a.abreEm.localeCompare(b.abreEm))[0]; } catch (e) {}
  const hoje = st().rit.dias[dkey()] || {}, s = streak();
  const lidas = st().lib.lidas.length, total = BIB ? BIB.length : 24;
  const off = await prontoOffline();
  const tiles = [
    ['ritual', '☀', tr('hRitual'), (hoje.m ? '☀✓ ' : '☀· ') + (hoje.n ? '☾✓' : '☾·') + ` · 🔥 ${s}`],
    ['diario', '✎', tr('hDiario'), tr('hDiarioN', { n: nd })],
    ['capsula', '⏳', tr('hCapsula'), prox ? tr('hCapsProx', { d: fmtData(prox.abreEm) }) : tr('hCapsulaN', { n: nc })],
    ['biblioteca', '❖', tr('hBiblio'), `${lidas}/${total} · ${tr('hBiblioN')}`],
    ['dados', '⛁', tr('hDados'), off ? tr('offOk') : tr('offNao')],

    ['animais', '🜂', ...arqTile(C.S), 'vh-wide vh-arq'],
    ['arquetipo', '☉', ...arqGuiaTile(C.S), 'vh-arq2'],
    ['verdade', '✶', ...verdadeTile(C.S), 'vh-cosmos'],
  ];
  box.innerHTML = `<p class="kicker">${esc(tr('santuarioK'))}</p><h3 class="sec-t sm">${esc(tr('santuarioT'))}</h3><p class="sec-s">${esc(tr('santuarioS'))}</p>
  <div class="vh-grid">${tiles.map(([v, g, t, s2, cls]) => `<button type="button" class="vh ${cls || ''}" data-go="${v}"><span class="vh-g">${g}</span><b>${esc(t)}</b><small>${esc(s2)}</small></button>`).join('')}</div>`;
}

// ================= RITUAIS =================
let ritTimer = null, ritRaf = 0;
function ritParar() { cancelAnimationFrame(ritRaf); ritRaf = 0; clearInterval(ritTimer); ritTimer = null; }
function tipoSugerido() { const h = new Date().getHours(); return h >= 15 || h < 4 ? 'n' : 'm'; }
export async function renderRitual(tipo) {
  await carrega(); st(); ritParar();
  const box = $('#ritual'); const D = st().rit.dias[dkey()] || {}; const i = diaIdx(), dia = RIT.dias[i];
  tipo = tipo || (D[tipoSugerido()] ? (D.m ? 'n' : 'm') : tipoSugerido());
  const s = streak(), mb = melhor();
  box.innerHTML = `
    <div class="rit-top">
      <div class="hud"><b>🔥 ${s}</b><span>${esc(tr('seqAtual'))}</span></div>
      <div class="hud"><b>${mb}</b><span>${esc(tr('seqMelhor'))}</span></div>
      <div class="hud"><b>${i + 1}/${RIT.dias.length}</b><span>${esc(tr('ciclo'))}</span></div>
    </div>
    <div class="seg" role="tablist">
      <button type="button" role="tab" data-rt="m" aria-selected="${tipo === 'm'}">☀ ${esc(tr('manha'))} ${D.m ? '✓' : ''}</button>
      <button type="button" role="tab" data-rt="n" aria-selected="${tipo === 'n'}">☾ ${esc(tr('noite'))} ${D.n ? '✓' : ''}</button>
    </div>
    <article class="card rit-card">
      <p class="kicker">${esc(tr(tipo === 'm' ? 'ritManhaK' : 'ritNoiteK'))} · ${esc(tr('diaN', { n: i + 1 }))}</p>
      <h3 class="rit-frase">“${esc(dia[tipo][C.S.lang][0])}”</h3>
      <p class="sec-s">${esc(tr('ritPassos'))}</p>
      <div class="row"><button type="button" class="btn gold" data-start>${esc(D[tipo] ? tr('ritRefazer') : tr('ritComecar'))}</button></div>
      ${D[tipo] ? `<p class="nota">${esc(tr('ritFeitoHoje'))}</p>` : ''}
    </article>
    <details class="card lembrete"><summary>${esc(tr('lembT'))}</summary>
      <p class="sec-s">${esc(tr('lembS'))}</p>
      <label class="tog"><input type="checkbox" data-lemb ${st().rit.lembrete.on ? 'checked' : ''}> ${esc(tr('lembOn'))}</label>
      <div class="row"><label>☀ <input type="time" data-lm value="${esc(st().rit.lembrete.m)}"></label><label>☾ <input type="time" data-ln value="${esc(st().rit.lembrete.n)}"></label></div>
      <p class="nota" data-lemb-st></p>
    </details>`;
  $$('[data-rt]', box).forEach(b => b.onclick = () => renderRitual(b.dataset.rt));
  $('[data-start]', box).onclick = () => ritualFluxo(tipo);
  const lemb = $('[data-lemb]', box), lst = $('[data-lemb-st]', box);
  const stLemb = () => { lst.textContent = !('Notification' in window) ? tr('lembSem') : Notification.permission === 'denied' ? tr('lembNegado') : st().rit.lembrete.on ? tr('lembAtivo') : ''; };
  stLemb();
  lemb.onchange = async () => {
    if (lemb.checked && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (e) {} }
    st().rit.lembrete.on = lemb.checked && 'Notification' in window && Notification.permission === 'granted'; lemb.checked = st().rit.lembrete.on; C.save(); stLemb();
  };
  $('[data-lm]', box).onchange = e => { st().rit.lembrete.m = e.target.value; C.save(); };
  $('[data-ln]', box).onchange = e => { st().rit.lembrete.n = e.target.value; C.save(); };
}

function ritualFluxo(tipo) {
  ritParar(); C.voz.unlock(); C.voz.stop();
  const box = $('#ritual'), lg = C.S.lang, i = diaIdx(), dia = RIT.dias[i][tipo][lg];
  const T = RIT.tempo[tipo === 'm' ? 'manha' : 'noite'][lg], V = RIT.voz[tipo === 'm' ? 'manha' : 'noite'][lg];
  const cyc = RIT.ciclo, CYC = cyc[0] + cyc[1] + cyc[2], NC = RIT.ciclos;
  const t0 = performance.now(); let fase = 1;
  box.innerHTML = `
    <div class="rit-flow">
      <div class="rit-head"><button type="button" class="voltar" data-sair>← ${esc(tr('ritSair'))}</button><span class="rit-clock" data-clock>3:00</span></div>
      <ol class="rit-steps"><li class="on">${esc(tr('passo1'))}</li><li>${esc(tr('passo2'))}</li><li>${esc(tr('passo3'))}</li></ol>
      <section data-f1>
        <div class="orb-wrap"><div class="orb" data-orb><span data-fase>${esc(tr('ouvirSolara'))}</span></div></div>
        <p class="rit-cap" data-cap>${esc(V.intro)}</p>
        <div class="row"><button type="button" class="btn ghost" data-pular>${esc(tr('ritContinuar'))} →</button></div>
      </section>
      <section data-f2 hidden>
        <article class="card rit-card">
          <p class="kicker">${esc(tr(tipo === 'm' ? 'intencao' : 'reflexao'))}</p><h3 class="rit-frase">“${esc(dia[0])}”</h3>
          <p class="kicker">${esc(tr('pratica'))}</p><p>${esc(dia[1])}</p>
          <div class="row"><button type="button" class="btn ghost" data-ouvir>▶ ${esc(tr('ouvirDia'))}</button><button type="button" class="btn" data-f2ok>${esc(tr('ritContinuar'))} →</button></div>
        </article>
      </section>
      <section data-f3 hidden>
        <article class="card rit-card">
          <p class="kicker">${esc(tr('pergunta'))}</p><h3 class="rit-frase">${esc(dia[2])}</h3>
          <textarea data-resp rows="4" maxlength="4000" placeholder="${esc(tr('respPh'))}"></textarea>
          <p class="nota">${esc(tr('respNota'))}</p>
          <div class="row"><button type="button" class="btn gold" data-fim>${esc(tr('ritConcluir'))} ✓</button></div>
        </article>
      </section>
    </div>`;
  const orb = $('[data-orb]', box), lab = $('[data-fase]', box), cap = $('[data-cap]', box), clock = $('[data-clock]', box);
  const steps = $$('.rit-steps li', box);
  const passo = (n) => { fase = n; ['f1', 'f2', 'f3'].forEach((k, j) => $(`[data-${k}]`, box).hidden = j !== n - 1); steps.forEach((li, j) => li.classList.toggle('on', j < n)); };
  ritTimer = setInterval(() => { const r = Math.max(0, 180 - Math.floor((performance.now() - t0) / 1000)); clock.textContent = `${Math.floor(r / 60)}:${pad(r % 60)}`; }, 500);
  const comAudio = !C.voz.muted; let semAudioT0 = performance.now();
  if (comAudio) C.voz.clip(`rit-${tipo}-abre`, '').then(() => { if (fase === 1) { lab.textContent = tr('respOk'); cap.textContent = V.fim; } });
  let ultimaCue = '';
  (function anim() {
    if (!document.body.contains(orb)) return;
    let t;
    if (comAudio && C.voz.playing === `rit-${tipo}-abre`) t = C.voz.a.currentTime - T.resp;
    else if (comAudio && C.voz.playing) t = -1; else t = (performance.now() - semAudioT0) / 1000;
    if (!comAudio && t > NC * CYC) { lab.textContent = tr('respOk'); orb.style.setProperty('--s', 0.75); cap.textContent = V.fim; return; }
    if (t < 0) { const p = 0.7 + 0.05 * Math.sin(performance.now() / 600); orb.style.setProperty('--s', p); lab.textContent = tr('ouvirSolara'); }
    else if (t <= NC * CYC) {
      const c = t % CYC; let s, f;
      if (c < cyc[0]) { s = 0.6 + 0.4 * (c / cyc[0]); f = 'inspire'; }
      else if (c < cyc[0] + cyc[1]) { s = 1; f = 'segure'; }
      else { s = 1 - 0.4 * ((c - cyc[0] - cyc[1]) / cyc[2]); f = 'expire'; }
      orb.style.setProperty('--s', s.toFixed(3)); orb.dataset.f = f;
      lab.textContent = `${tr(f)} · ${Math.ceil(f === 'inspire' ? cyc[0] - c : f === 'segure' ? cyc[0] + cyc[1] - c : CYC - c)}`;
      const cue = f === 'inspire' ? V.cues[0] : f === 'segure' ? V.cues[1] : V.cues[2];
      if (cue !== ultimaCue) { ultimaCue = cue; cap.textContent = Math.floor(t / CYC) === 2 ? V.meio : cue; }
    } else { orb.style.setProperty('--s', 0.75); lab.textContent = tr('respOk'); if (cap.textContent !== V.fim) cap.textContent = V.fim; }
    ritRaf = requestAnimationFrame(anim);
  })();
  $('[data-sair]', box).onclick = () => { C.voz.stop(); renderRitual(tipo); };
  $('[data-pular]', box).onclick = () => { C.voz.stop(); passo(2); C.voz.clip(`rd-${pad(i + 1)}-${tipo}`, `${dia[0]} ${dia[1]} ${dia[2]}`); };
  $('[data-ouvir]', box).onclick = () => C.voz.clip(`rd-${pad(i + 1)}-${tipo}`, `${dia[0]} ${dia[1]} ${dia[2]}`);
  $('[data-f2ok]', box).onclick = () => { passo(3); $('[data-resp]', box).focus(); };
  $('[data-fim]', box).onclick = async (e) => {
    e.currentTarget.disabled = true;
    const resp = $('[data-resp]', box).value.trim();
    const S = st(), k = dkey(), ja = !!(S.rit.dias[k] && S.rit.dias[k][tipo]);
    S.rit.dias[k] = Object.assign({}, S.rit.dias[k], { [tipo]: 1 });
    S.rit.melhor = Math.max(S.rit.melhor || 0, streak()); C.save();
    if (resp) { try { await grava('diario', novaEntrada({ tipo: 'ritual', texto: `${dia[2]}\n${resp}`, origem: 'ritual-' + tipo })); } catch (er) {} }
    if (!ja) C.ganharXP(S.rit.dias[k].m && S.rit.dias[k].n ? 15 : 10);
    C.voz.clip(`rit-${tipo}-fecha`, V.fecha);
    ritParar();
    box.innerHTML = `<article class="card fim rit-fim"><p class="kicker">${esc(tr('ritConcluidoK'))}</p><div class="rit-chama">🔥 ${streak()}</div><p>${esc(tr('ritSeq', { n: streak() }))}</p><p class="sec-s">${esc(V.fecha)}</p>
      <div class="row"><button type="button" class="btn gold" data-go="diario">${esc(tr('irDiario'))}</button><button type="button" class="btn ghost" data-go="biblioteca">${esc(tr('irBiblio'))}</button></div></article>`;
    home();
  };
}
// lembrete local: só funciona enquanto o app está aberto ou instalado em segundo plano recente (sem servidor de push)
function checaLembrete() {
  const S = st(), R = S.rit.lembrete; if (!R.on || !('Notification' in window) || Notification.permission !== 'granted') return;
  const agora = new Date(), hm = `${pad(agora.getHours())}:${pad(agora.getMinutes())}`, k = dkey(), D = S.rit.dias[k] || {};
  for (const tp of ['m', 'n']) {
    const marca = k + tp;
    if (!D[tp] && hm >= R[tp] && R.ult.indexOf(marca) < 0 && (tp === 'n' || hm < R.n)) {
      R.ult = (R.ult + ',' + marca).slice(-60); C.save();
      const opts = { body: tr(tp === 'm' ? 'notifM' : 'notifN'), icon: '/img/icon-192.png', badge: '/img/icon-192.png', tag: 'ritual-' + tp };
      navigator.serviceWorker && navigator.serviceWorker.ready.then(r => r.showNotification('Solara · ' + tr(tp === 'm' ? 'manha' : 'noite'), opts)).catch(() => { try { new Notification('Solara', opts); } catch (e) {} });
    }
  }
}

// ================= DIÁRIO =================
const TIPOS = ['pensamento', 'sonho', 'sincronicidade', 'gratidao', 'insight', 'ritual'];
const TIPO_IC = { pensamento: '💭', sonho: '🌙', sincronicidade: '✨', gratidao: '🙏', insight: '💡', ritual: '☀' };
function novaEntrada(o) {
  const auto = detecta(o.texto || '', C.S.lang, norm);
  return { id: uid('d'), criado: new Date().toISOString(), tipo: o.tipo || 'pensamento', texto: o.texto || '', emocoes: o.emocoes || [], auto: auto.slice(0, 3), consciencia: o.consciencia || null, lang: C.S.lang, origem: o.origem || null };
}
const emosDe = (e) => (e.emocoes && e.emocoes.length ? e.emocoes : e.auto || []).filter(k => EMOK[k]);
const valDe = (e) => { const a = emosDe(e); return a.length ? a.reduce((s, k) => s + EMOK[k].v, 0) / a.length : null; };
let diarioFiltro = 'todos', diarioPrefill = '';
export function prefillDiario(txt) { diarioPrefill = txt; }
// usado por outras abas (ex.: Verdade Universal) para guardar uma reflexão direto no diário
export async function salvarNoDiario(texto, tipo = 'insight', origem = null) { const e = novaEntrada({ tipo, texto, origem }); await grava('diario', e); home(); return e; }
export async function renderDiario() {
  st();
  const box = $('#diario');
  let lista = [];
  try { lista = (await todos('diario')).sort((a, b) => b.criado.localeCompare(a.criado)); } catch (e) { box.innerHTML = `<p class="card">${esc(tr('semIDB'))}</p>`; return; }
  box.innerHTML = `
    <form class="card diario-form" data-form>
      <p class="kicker">${esc(tr('novoReg'))}</p>
      <div class="chips" data-tipos>${TIPOS.filter(x => x !== 'ritual').map((x, j) => `<button type="button" class="chip" aria-pressed="${j === 0}" data-tipo="${x}">${TIPO_IC[x]} ${esc(tr('tp_' + x))}</button>`).join('')}</div>
      <textarea data-txt rows="5" maxlength="8000" required placeholder="${esc(tr('diarioPh'))}">${esc(diarioPrefill)}</textarea>
      <p class="kicker">${esc(tr('comoSente'))}</p>
      <div class="chips emos" data-emos>${EMO.map(e => `<button type="button" class="chip" aria-pressed="false" data-emo="${e.k}">${e.e} ${esc(nomeEmo(e.k))}</button>`).join('')}</div>
      <label class="slider"><span>${esc(tr('nivelCons'))} <b data-cv>5</b>/10</span><input type="range" min="1" max="10" value="5" data-cons></label>
      <div class="row"><button type="submit" class="btn gold">${esc(tr('salvarReg'))}</button></div>
      <p class="nota">${esc(tr('diarioPriv'))}</p>
    </form>
    <section class="card padroes" data-pad></section>
    <div class="row filtros">${['todos', ...TIPOS].map(x => `<button type="button" class="chip" aria-pressed="${diarioFiltro === x}" data-filtro="${x}">${x === 'todos' ? esc(tr('todos')) : TIPO_IC[x] + ' ' + esc(tr('tp_' + x))}</button>`).join('')}</div>
    <input type="search" class="busca" data-busca placeholder="${esc(tr('buscarPh'))}" aria-label="${esc(tr('buscarPh'))}">
    <ol class="entradas" data-lista></ol>`;
  diarioPrefill = '';
  let tipo = 'pensamento'; const sel = new Set();
  $$('[data-tipo]', box).forEach(b => b.onclick = () => { tipo = b.dataset.tipo; $$('[data-tipo]', box).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $$('[data-emo]', box).forEach(b => b.onclick = () => { const k = b.dataset.emo; sel.has(k) ? sel.delete(k) : sel.size < 3 && sel.add(k); b.setAttribute('aria-pressed', sel.has(k)); });
  const cons = $('[data-cons]', box); cons.oninput = () => $('[data-cv]', box).textContent = cons.value;
  $('[data-form]', box).onsubmit = async (ev) => {
    ev.preventDefault();
    const texto = $('[data-txt]', box).value.trim(); if (!texto) return;
    const e = novaEntrada({ tipo, texto, emocoes: [...sel], consciencia: +cons.value });
    await grava('diario', e);
    const S = st(), k = dkey();
    if (!S.diar.xpDias.includes(k)) { S.diar.xpDias = [...S.diar.xpDias.slice(-400), k]; C.save(); C.ganharXP(5); } else C.toast(tr('regSalvo'));
    renderDiario(); home();
  };
  $$('[data-filtro]', box).forEach(b => b.onclick = () => { diarioFiltro = b.dataset.filtro; $$('[data-filtro]', box).forEach(x => x.setAttribute('aria-pressed', x === b)); desenhaLista(); });
  $('[data-busca]', box).oninput = () => desenhaLista();
  function desenhaLista() {
    const q = norm($('[data-busca]', box).value);
    const arr = lista.filter(e => (diarioFiltro === 'todos' || e.tipo === diarioFiltro) && (!q || norm(e.texto).includes(q)));
    $('[data-lista]', box).innerHTML = arr.length ? arr.slice(0, 200).map(e => `<li class="entrada card"><div class="en-h"><span>${TIPO_IC[e.tipo] || '💭'} ${esc(tr('tp_' + e.tipo))}</span><time>${esc(fmtDH(e.criado))}</time></div>
      <p>${esc(e.texto).replace(/\n/g, '<br>')}</p>
      <div class="en-f">${emosDe(e).map(k => `<span class="tag">${EMOK[k].e} ${esc(nomeEmo(k))}${e.emocoes && e.emocoes.length ? '' : ' ·auto'}</span>`).join('')}${e.consciencia ? `<span class="tag">◉ ${e.consciencia}/10</span>` : ''}<button type="button" class="link apagar" data-del="${esc(e.id)}">${esc(tr('apagar'))}</button></div></li>`).join('') : `<li class="nota">${esc(tr('semReg'))}</li>`;
    $$('[data-del]', box).forEach(b => b.onclick = async () => { if (!confirm(tr('apagarConf'))) return; await apaga('diario', b.dataset.del); renderDiario(); home(); });
  }
  desenhaLista();
  padroes($('[data-pad]', box), lista);
}
function nomeEmo(k) { const e = EMOK[k]; if (!e) return k; const n = e[C.S.lang]; return Array.isArray(n) ? n[0] : n; }
function deEmo(k) { const e = EMOK[k], lg = C.S.lang; if (lg === 'en') return 'from ' + e.en; const [n, g] = e[lg]; return lg === 'pt' ? (g === 'o' ? 'do ' : 'da ') + n : (g === 'el' ? 'del ' : 'de la ') + n; }
function paraEmo(k) { const e = EMOK[k], lg = C.S.lang; if (lg === 'en') return 'to ' + e.en; const [n, g] = e[lg]; return lg === 'pt' ? (g === 'o' ? 'para o ' : 'para a ') + n : (g === 'el' ? 'al ' : 'a la ') + n; }
function dominante(arr) { const c = {}; arr.forEach(e => emosDe(e).forEach((k, j) => c[k] = (c[k] || 0) + (j ? 0.5 : 1))); const o = Object.entries(c).sort((a, b) => b[1] - a[1]); return o.length ? o[0][0] : null; }
function temas(arr, n = 8) {
  const c = new Map(), forma = new Map();
  for (const e of arr) {
    for (const w of String(e.texto).toLowerCase().split(/[^\p{L}\p{N}]+/u)) { const k = norm(w); if (k && !forma.has(k)) forma.set(k, w); }
    for (const w of new Set(toks(e.texto))) { if (w.length < 4 || EXTRA_STOP.has(w) || /^\d+$/.test(w)) continue; c.set(w, (c.get(w) || 0) + 1); }
  }
  return [...c.entries()].filter(([, v]) => v >= (arr.length > 6 ? 2 : 1)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([w, v]) => [forma.get(w) || w, v]);
}
const media = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
function periodo(lista, dias, offset = 0) { const fim = Date.now() - offset * 864e5, ini = fim - dias * 864e5; return lista.filter(e => { const t = Date.parse(e.criado); return t > ini && t <= fim; }); }
function reflexao(lista, dias) {
  const a = periodo(lista, dias), b = periodo(lista, dias, dias);
  if (!a.length) return tr('reflVazia', { p: tr(dias === 7 ? 'semana' : 'mes') });
  const dom = dominante(a), va = media(a.map(valDe).filter(v => v !== null)), vb = media(b.map(valDe).filter(v => v !== null));
  const ca = media(a.map(e => e.consciencia).filter(Boolean)), cb = media(b.map(e => e.consciencia).filter(Boolean));
  const tm = temas(a, 4).map(x => x[0]);
  const sonhos = a.filter(e => e.tipo === 'sonho').length, sinc = a.filter(e => e.tipo === 'sincronicidade').length;
  let txt = tr('reflAbre', { n: a.length, p: tr(dias === 7 ? 'semana' : 'mes') });
  if (dom) txt += ' ' + tr('reflDom', { e: nomeEmo(dom), i: EMOK[dom].e });
  if (va !== null && vb !== null) txt += ' ' + tr(va - vb > 0.3 ? 'reflSubiu' : va - vb < -0.3 ? 'reflDesceu' : 'reflEstavel');
  if (tm.length) txt += ' ' + tr('reflTemas', { t: tm.join(', ') });
  if (ca) txt += ' ' + tr('reflCons', { c: ca.toLocaleString(LOC(), { maximumFractionDigits: 1 }) }) + (cb ? ' ' + tr(ca > cb + 0.3 ? 'reflConsSobe' : ca < cb - 0.3 ? 'reflConsDesce' : 'reflConsIgual') : '');
  if (sonhos || sinc) txt += ' ' + tr('reflSonhos', { s: sonhos, y: sinc });
  if (dom) txt += '\n' + (L().conselho[dom] || '');
  return txt;
}
function mudanca(lista) {
  const com = lista.filter(e => emosDe(e).length).sort((a, b) => a.criado.localeCompare(b.criado));
  if (com.length < 4) return null;
  const n = Math.max(2, Math.floor(com.length / 3));
  const de = dominante(com.slice(0, n)), para = dominante(com.slice(-n));
  if (!de || !para || de === para) return null;
  const sobe = EMOK[para].v > EMOK[de].v;
  return { de, para, sobe, txt: tr(sobe ? 'mudSobe' : 'mudDesce', { de: deEmo(de), para: paraEmo(para) }) };
}
function padroes(el, lista) {
  const c30 = periodo(lista, 30);
  const mud = mudanca(lista);
  const dist = {}; c30.forEach(e => emosDe(e).forEach(k => dist[k] = (dist[k] || 0) + 1));
  const maxD = Math.max(1, ...Object.values(dist));
  const tm = temas(c30.length ? c30 : lista, 10);
  el.innerHTML = `<p class="kicker">${esc(tr('memoriaK'))}</p><h3 class="sec-t sm">${esc(tr('memoriaT'))}</h3>
    ${lista.length < 2 ? `<p class="sec-s">${esc(tr('memoriaVazia'))}</p>` : ''}
    ${mud ? `<p class="mudanca ${mud.sobe ? 'sobe' : 'desce'}">${EMOK[mud.de].e} → ${EMOK[mud.para].e} ${esc(mud.txt)}</p>` : ''}
    <div class="graf"><canvas width="640" height="200" data-graf aria-label="${esc(tr('grafT'))}"></canvas><p class="nota"><span class="lg c">━</span> ${esc(tr('grafHumor'))} · <span class="lg g">●</span> ${esc(tr('grafCons'))} · ${esc(tr('grafDias'))}</p></div>
    ${Object.keys(dist).length ? `<p class="kicker">${esc(tr('distT'))}</p><div class="barras">${Object.entries(dist).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="barra"><span>${EMOK[k].e} ${esc(nomeEmo(k))}</span><i style="width:${Math.round(v / maxD * 100)}%" class="${EMOK[k].v < 0 ? 'neg' : 'pos'}"></i><b>${v}</b></div>`).join('')}</div>` : ''}
    ${tm.length ? `<p class="kicker">${esc(tr('temasT'))}</p><div class="chips">${tm.map(([w, n]) => `<span class="tag">${esc(w)} · ${n}</span>`).join('')}</div>` : ''}
    <div class="refls">
      <div class="refl"><p class="kicker">${esc(tr('reflSemanaK'))}</p><p data-rs>${esc(reflexao(lista, 7)).replace(/\n/g, '<br>')}</p></div>
      <div class="refl"><p class="kicker">${esc(tr('reflMesK'))}</p><p data-rm>${esc(reflexao(lista, 30)).replace(/\n/g, '<br>')}</p></div>
    </div>
    <div class="row"><button type="button" class="btn ghost" data-ouvirr>▶ ${esc(tr('ouvirRefl'))}</button><button type="button" class="btn" data-ia ${lista.length ? '' : 'disabled'}>✦ ${esc(tr('reflIA'))}</button></div>
    <div data-iaout></div><p class="nota">${esc(tr('reflIANota'))}</p>`;
  grafico($('[data-graf]', el), lista);
  $('[data-ouvirr]', el).onclick = () => { C.voz.unlock(); C.voz.speak(reflexao(lista, 7)); };
  $('[data-ia]', el).onclick = async (ev) => {
    const b = ev.currentTarget, out = $('[data-iaout]', el); b.disabled = true; out.innerHTML = `<p class="nota">…</p>`;
    const a = periodo(lista, 30), dom = dominante(a);
    const resumo = tr('iaPrompt', { n: a.length, e: dom ? nomeEmo(dom) : '-', t: temas(a, 5).map(x => x[0]).join(', ') || '-', c: (media(a.map(x => x.consciencia).filter(Boolean)) || 0).toFixed(1), m: mud ? mud.txt : '-' }).slice(0, 490);
    let txt = null;
    try {
      if (!navigator.onLine) throw 0;
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: resumo, lang: C.S.lang }), signal: ctl.signal });
      clearTimeout(to); const j = await r.json(); if (r.ok && j.answer) txt = j.answer;
    } catch (e) {}
    out.innerHTML = `<div class="refl ia"><p class="kicker">${esc(txt ? tr('reflIAK') : tr('reflLocalK'))}</p><p>${esc(txt || reflexao(lista, 30)).replace(/\n/g, '<br>')}</p>${txt ? '' : `<p class="nota">${esc(tr('iaOffDiario'))}</p>`}</div>`;
    b.disabled = false;
  };
}
function grafico(cv, lista) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, N = 30, P = 24;
  c.clearRect(0, 0, W, H);
  c.strokeStyle = 'rgba(94,247,255,.12)'; c.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const y = P + (H - 2 * P) * i / 4; c.beginPath(); c.moveTo(P, y); c.lineTo(W - 8, y); c.stroke(); }
  c.fillStyle = 'rgba(134,174,166,.8)'; c.font = '12px sans-serif'; c.fillText('+', 6, P + 4); c.fillText('−', 6, H - P + 4);
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const dias = [...Array(N)].map((_, i) => { const d = new Date(hoje); d.setDate(d.getDate() - (N - 1 - i)); return dkey(d); });
  const porDia = Object.fromEntries(dias.map(k => [k, []]));
  lista.forEach(e => { const k = dkey(new Date(e.criado)); if (porDia[k]) porDia[k].push(e); });
  const x = (i) => P + (W - P - 12) * i / (N - 1);
  const yv = (v) => P + (H - 2 * P) * (1 - (v + 2) / 4), yc = (v) => P + (H - 2 * P) * (1 - (v - 1) / 9);
  const pts = dias.map((k, i) => { const v = media(porDia[k].map(valDe).filter(z => z !== null)); return v === null ? null : [x(i), yv(v)]; }).filter(Boolean);
  if (pts.length) {
    c.strokeStyle = '#5ef7ff'; c.lineWidth = 2.5; c.shadowColor = '#5ef7ff'; c.shadowBlur = 10; c.beginPath();
    pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#5ef7ff'; pts.forEach(([px, py]) => { c.beginPath(); c.arc(px, py, 3.5, 0, 7); c.fill(); });
  }
  c.fillStyle = '#ffd27a'; c.shadowColor = '#ffd27a'; c.shadowBlur = 8;
  dias.forEach((k, i) => { const v = media(porDia[k].map(e => e.consciencia).filter(Boolean)); if (v) { c.beginPath(); c.arc(x(i), yc(v), 3, 0, 7); c.fill(); } });
  c.shadowBlur = 0;
}

// ================= CÁPSULA DO TEMPO =================
const aberta = (c) => Date.parse(c.abreEm) <= Date.now();
let capTimer = null, gravador = null, gravChunks = [], gravBlob = null, gravStream = null;
function pararGravacao() { try { if (gravador && gravador.state !== 'inactive') gravador.stop(); } catch (e) {} if (gravStream) gravStream.getTracks().forEach(t => t.stop()); gravStream = null; }
export function sairCapsula() { clearInterval(capTimer); capTimer = null; pararGravacao(); }
function contagem(iso) {
  let s = Math.max(0, Math.floor((Date.parse(iso) - Date.now()) / 1000));
  const anos = Math.floor(s / (365.25 * 86400)); s -= Math.floor(anos * 365.25 * 86400);
  const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
  return `${anos ? anos + tr('a') + ' ' : ''}${d}${tr('d')} ${pad(h)}:${pad(m)}:${pad(s)}`;
}
export async function renderCapsula() {
  sairCapsula(); gravBlob = null;
  const box = $('#capsula');
  let lista = [];
  try { lista = (await todos('capsulas')).sort((a, b) => a.abreEm.localeCompare(b.abreEm)); } catch (e) { box.innerHTML = `<p class="card">${esc(tr('semIDB'))}</p>`; return; }
  const amanha = new Date(Date.now() + 864e5);
  box.innerHTML = `
    <form class="card cap-form" data-cform>
      <p class="kicker">${esc(tr('capNova'))}</p>
      <label class="lbl">${esc(tr('capPara'))}<select data-para>${['eu', 'filhos', 'netos', 'herdeiros', 'alguem'].map(x => `<option value="${x}">${esc(tr('para_' + x))}</option>`).join('')}</select></label>
      <label class="lbl" data-nomewrap hidden>${esc(tr('capNome'))}<input data-nome maxlength="80"></label>
      <label class="lbl">${esc(tr('capTitulo'))}<input data-tit maxlength="120" required placeholder="${esc(tr('capTituloPh'))}"></label>
      <textarea data-msg rows="6" maxlength="20000" required placeholder="${esc(tr('capMsgPh'))}"></textarea>
      <div class="grav"><button type="button" class="btn ghost" data-grav>● ${esc(tr('gravar'))}</button><span class="nota" data-gst></span><audio controls data-gprev hidden></audio></div>
      <p class="kicker">${esc(tr('capAbrir'))}</p>
      <div class="chips" data-anos>${[1, 5, 10, 25, 50].map((n, j) => `<button type="button" class="chip" aria-pressed="${j === 0}" data-anos="${n}">${esc(tr('emAnos', { n }))}</button>`).join('')}<button type="button" class="chip" aria-pressed="false" data-anos="x">${esc(tr('dataCustom'))}</button></div>
      <input type="date" data-dcustom hidden min="${dkey(amanha)}">
      <p class="nota" data-quando></p>
      <div class="row"><button type="submit" class="btn gold">⏳ ${esc(tr('selar'))}</button></div>
      <p class="nota">${esc(tr('capNota'))}</p>
    </form>
    <div class="row"><label class="btn ghost file">${esc(tr('capImportar'))}<input type="file" accept=".json,application/json" data-cimp hidden></label></div>
    <ol class="caps-lista" data-clista></ol>`;
  const para = $('[data-para]', box); para.onchange = () => $('[data-nomewrap]', box).hidden = para.value !== 'alguem';
  let anos = 1;
  const dc = $('[data-dcustom]', box), quando = $('[data-quando]', box);
  const dataAbre = () => { if (anos === 'x') return dc.value ? new Date(dc.value + 'T09:00:00') : null; const d = new Date(); d.setFullYear(d.getFullYear() + anos); return d; };
  const mostraQuando = () => { const d = dataAbre(); quando.textContent = d ? tr('abreEm', { d: d.toLocaleDateString(LOC(), { dateStyle: 'long' }) }) : ''; };
  $$('[data-anos]', box).forEach(b => { if (!b.dataset.anos || b.tagName !== 'BUTTON') return; b.onclick = () => { anos = b.dataset.anos === 'x' ? 'x' : +b.dataset.anos; $$('button[data-anos]', box).forEach(x => x.setAttribute('aria-pressed', x === b)); dc.hidden = anos !== 'x'; mostraQuando(); }; });
  dc.onchange = mostraQuando; mostraQuando();
  // gravação de voz
  const bg = $('[data-grav]', box), gst = $('[data-gst]', box), gprev = $('[data-gprev]', box);
  if (!window.MediaRecorder || !navigator.mediaDevices) { bg.disabled = true; gst.textContent = tr('gravSem'); }
  let gt0 = 0, gint = null;
  bg.onclick = async () => {
    if (gravador && gravador.state === 'recording') { pararGravacao(); return; }
    try {
      gravStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
      gravador = new MediaRecorder(gravStream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined); gravChunks = [];
      gravador.ondataavailable = e => e.data.size && gravChunks.push(e.data);
      gravador.onstop = () => { clearInterval(gint); gravBlob = new Blob(gravChunks, { type: gravador.mimeType || 'audio/webm' }); gprev.src = URL.createObjectURL(gravBlob); gprev.hidden = false; bg.textContent = '● ' + tr('regravar'); gst.textContent = tr('gravOk'); };
      gravador.start(); gt0 = Date.now(); bg.textContent = '■ ' + tr('pararGrav');
      gint = setInterval(() => { const s = Math.floor((Date.now() - gt0) / 1000); gst.textContent = `${tr('gravando')} ${Math.floor(s / 60)}:${pad(s % 60)} / 3:00`; if (s >= 180) pararGravacao(); }, 300);
    } catch (e) { gst.textContent = tr('gravNegado'); }
  };
  $('[data-cform]', box).onsubmit = async (ev) => {
    ev.preventDefault();
    const d = dataAbre(); if (!d || d.getTime() <= Date.now()) { C.toast(tr('dataInvalida')); return; }
    if (gravador && gravador.state === 'recording') pararGravacao();
    if (!confirm(tr('selarConf', { d: d.toLocaleDateString(LOC(), { dateStyle: 'long' }) }))) return;
    const cap = { id: uid('c'), criada: new Date().toISOString(), abreEm: d.toISOString(), para: para.value, nome: $('[data-nome]', box).value.trim(), titulo: $('[data-tit]', box).value.trim(), mensagem: $('[data-msg]', box).value.trim(), lang: C.S.lang, audio: gravBlob || null, nivel: rank() };
    await grava('capsulas', cap);
    C.toast(tr('selada')); if (!st().capXP) { st().capXP = 1; C.save(); C.ganharXP(20); }
    renderCapsula(); home();
  };
  $('[data-cimp]', box).onchange = async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); const caps = j.formato === 'solara-capsula' ? [j.capsula] : j.capsulas || []; let n = 0; for (const c of caps) { const o = await capDeJSON(c); if (o) { await grava('capsulas', o); n++; } } C.toast(tr('importadas', { n })); renderCapsula(); home(); } catch (e) { C.toast(tr('arquivoInvalido')); }
  };
  const ul = $('[data-clista]', box);
  const desenha = () => {
    ul.innerHTML = lista.length ? lista.map(c => {
      const ab = aberta(c), dest = c.para === 'alguem' && c.nome ? c.nome : tr('para_' + c.para);
      return `<li class="card capsula ${ab ? 'aberta' : 'selada'}" data-cid="${esc(c.id)}">
        <div class="cap-h"><span class="cap-ic">${ab ? '✉️' : '⏳'}</span><div><b>${esc(c.titulo || '—')}</b><small>${esc(tr('paraX', { p: dest }))} · ${esc(tr('criadaEm', { d: fmtData(c.criada) }))}</small></div></div>
        ${ab ? `<div class="cap-corpo"><p>${esc(c.mensagem).replace(/\n/g, '<br>')}</p>${c.audio ? `<audio controls data-aud="${esc(c.id)}"></audio>` : ''}<p class="nota">${esc(tr('abertaEm', { d: fmtData(c.abreEm) }))}</p></div>`
             : `<div class="selo"><p class="kicker">${esc(tr('seladaAte', { d: fmtData(c.abreEm, { dateStyle: 'long' }) }))}</p><p class="cont" data-cont="${esc(c.abreEm)}">${contagem(c.abreEm)}</p>${c.audio ? `<p class="nota">🎙 ${esc(tr('temAudio'))}</p>` : ''}</div>`}
        <div class="row"><button type="button" class="btn ghost" data-cexp="${esc(c.id)}">⇩ ${esc(tr('capExportar'))}</button><button type="button" class="link apagar" data-cdel="${esc(c.id)}">${esc(tr('apagar'))}</button></div></li>`;
    }).join('') : `<li class="nota">${esc(tr('semCaps'))}</li>`;
    lista.filter(c => aberta(c) && c.audio).forEach(c => { const a = $(`[data-aud="${CSS.escape(c.id)}"]`, ul); if (a) a.src = URL.createObjectURL(c.audio); });
    $$('[data-cexp]', ul).forEach(b => b.onclick = async () => { const c = lista.find(x => x.id === b.dataset.cexp); baixar(JSON.stringify({ formato: 'solara-capsula', versao: 1, exportadoEm: new Date().toISOString(), app: APP, capsula: await capParaJSON(c) }, null, 1), `capsula-${dkey(new Date(c.abreEm))}-${slug(c.titulo)}.json`, 'application/json'); });
    $$('[data-cdel]', ul).forEach(b => b.onclick = async () => { if (!confirm(tr('apagarCapConf'))) return; await apaga('capsulas', b.dataset.cdel); renderCapsula(); home(); });
  };
  desenha();
  capTimer = setInterval(() => { let reabrir = false; $$('[data-cont]', ul).forEach(el => { if (Date.parse(el.dataset.cont) <= Date.now()) reabrir = true; else el.textContent = contagem(el.dataset.cont); }); if (reabrir) renderCapsula(); }, 1000);
}
const slug = (s) => norm(s || 'capsula').replace(/\s+/g, '-').slice(0, 40) || 'capsula';
const b64 = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.readAsDataURL(blob); });
async function capParaJSON(c) { const o = Object.assign({}, c); o.audio = c.audio ? { mime: c.audio.type || 'audio/webm', base64: await b64(c.audio) } : null; return o; }
async function capDeJSON(c) {
  if (!c || !c.id || !c.abreEm || typeof c.mensagem !== 'string') return null;
  const o = Object.assign({}, c);
  if (c.audio && c.audio.base64) { const bin = atob(c.audio.base64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); o.audio = new Blob([u], { type: c.audio.mime || 'audio/webm' }); } else o.audio = null;
  return o;
}

// ================= BIBLIOTECA =================
const req = (l) => ({ rank: l.nivel - 1, seq: l.ordem === 3 ? l.seq : 0 });
const livre = (l) => rank() >= l.nivel - 1 && melhor() >= (l.ordem === 3 ? l.seq : 0);
function falta(l) {
  const r = req(l), out = [];
  if (rank() < r.rank) out.push(tr('reqRank', { r: C.ranks()[r.rank], x: Math.max(0, 60 * r.rank * r.rank - C.S.xp) }));
  if (melhor() < r.seq) out.push(tr('reqSeq', { n: r.seq }));
  return out.join(' · ');
}
function proximoPasso() {
  const lidas = new Set(st().lib.lidas);
  const nl = BIB.find(l => livre(l) && !lidas.has(l.id));
  if (nl) return { l: nl, txt: tr('proxLer', { t: nl[C.S.lang].t }) };
  const bl = BIB.find(l => !livre(l));
  if (bl) return { l: bl, txt: tr('proxDesbloq', { t: bl[C.S.lang].t, f: falta(bl) }) };
  return { l: null, txt: tr('proxCiclo') };
}
export async function renderBiblioteca(abrir) {
  await carrega(); st();
  const box = $('#biblioteca'), lg = C.S.lang, lidas = new Set(st().lib.lidas);
  if (abrir) return abrirLicao(abrir);
  const pp = proximoPasso();
  const niveis = [...new Set(BIB.map(l => l.nivel))];
  box.innerHTML = `
    <div class="rit-top"><div class="hud"><b>${lidas.size}/${BIB.length}</b><span>${esc(tr('lidas'))}</span></div><div class="hud"><b>${esc(C.ranks()[rank()])}</b><span>${esc(tr('seuNivel'))}</span></div><div class="hud"><b>🔥 ${melhor()}</b><span>${esc(tr('seqMelhor'))}</span></div></div>
    <article class="card prox"><p class="kicker">${esc(tr('proxK'))}</p><p class="prox-t">${esc(pp.txt)}</p>${pp.l && livre(pp.l) ? `<div class="row"><button type="button" class="btn gold" data-lic="${pp.l.id}">${esc(tr('lerAgora'))}</button></div>` : `<div class="row"><button type="button" class="btn ghost" data-go="ritual">${esc(tr('irRitual'))}</button><button type="button" class="btn ghost" data-go="jogos">${esc(tr('irJogos'))}</button></div>`}</article>
    ${niveis.map(n => `<section class="bib-nivel"><p class="kicker">${esc(tr('nivelN', { n }))} · ${esc(C.ranks()[n - 1])}</p><ol class="bib-lista">${BIB.filter(l => l.nivel === n).map(l => {
      const ok = livre(l), lida = lidas.has(l.id);
      return `<li><button type="button" class="no ${ok ? '' : 'trancada'} ${lida ? 'lida' : ''}" data-lic="${l.id}" ${ok ? '' : 'aria-disabled="true"'}><span class="gl">${ok ? (lida ? '✓' : l.g) : '🔒'}</span><span><b>${esc(l[lg].t)}</b><small>${esc(ok ? l[lg].s : tr('requer') + ' ' + falta(l))}</small></span></button></li>`;
    }).join('')}</ol></section>`).join('')}
    <p class="nota">${esc(tr('bibNota'))}</p>`;
  $$('[data-lic]', box).forEach(b => b.onclick = () => { const l = BIB.find(x => x.id === b.dataset.lic); if (livre(l)) abrirLicao(l.id); else C.toast(tr('requer') + ' ' + falta(l)); });
}
function abrirLicao(id) {
  const l = BIB.find(x => x.id === id); if (!l || !livre(l)) return renderBiblioteca();
  const box = $('#biblioteca'), T = l[C.S.lang], lida = st().lib.lidas.includes(id);
  const idx = BIB.indexOf(l), prox = BIB[idx + 1];
  box.innerHTML = `<button type="button" class="voltar" data-bvolta>← ${esc(tr('hBiblio'))}</button>
    <article class="card licao">
      <p class="kicker">${esc(tr('nivelN', { n: l.nivel }))} · ${esc(tr('licaoN', { n: l.ordem }))}</p><div class="gl big">${l.g}</div>
      <h3 class="cap-t">${esc(T.t)}</h3><p class="livro-sub">${esc(T.s)}</p>
      <div class="row"><button type="button" class="btn ghost" data-louvir>▶ ${esc(tr('ouvirLicao'))}</button></div>
      <div class="cap-corpo">${T.b.map(p => `<p>${esc(p)}</p>`).join('')}</div>
      <div class="pratica"><p class="kicker">${esc(tr('pratica'))}</p>${esc(T.p)}</div>
      <div class="pratica perg"><p class="kicker">${esc(tr('pergunta'))}</p>${esc(T.q)}</div>
      <div class="row"><button type="button" class="btn gold" data-lok ${lida ? 'disabled' : ''}>${esc(lida ? tr('estudada') : tr('marcarEstudada'))}</button><button type="button" class="btn ghost" data-ldiario>✎ ${esc(tr('escreverDiario'))}</button></div>
      <div class="prox mini"><p class="kicker">${esc(tr('proxK'))}</p><p>${esc(prox ? (livre(prox) ? tr('proxLer', { t: prox[C.S.lang].t }) : tr('proxDesbloq', { t: prox[C.S.lang].t, f: falta(prox) })) : tr('proxCiclo'))}</p>${prox && livre(prox) ? `<button type="button" class="btn" data-lprox>${esc(tr('seguinte'))} →</button>` : ''}</div>
    </article>`;
  scrollTo({ top: 0 });
  $('[data-bvolta]', box).onclick = () => { C.voz.stop(); renderBiblioteca(); };
  $('[data-louvir]', box).onclick = () => { C.voz.unlock(); C.voz.speak(`${T.t}. ${T.b.join(' ')} ${T.p}`); };
  $('[data-lok]', box).onclick = (e) => { if (st().lib.lidas.includes(id)) return; st().lib.lidas.push(id); C.save(); C.ganharXP(15); e.currentTarget.textContent = tr('estudada'); e.currentTarget.disabled = true; home(); };
  $('[data-ldiario]', box).onclick = () => { prefillDiario(`${T.q}\n`); C.go('diario'); };
  const px = $('[data-lprox]', box); if (px) px.onclick = () => abrirLicao(prox.id);
}

// ================= OFFLINE E DADOS =================
const APP = { nome: 'Solara Despertar 2126', url: 'https://solara-despertar-2126.mestresolar.workers.dev', formatoDoc: '/dados/formato.md' };
async function prontoOffline() { try { return !!(await caches.match('/js/vida.js')) || !!(await caches.match('/js/vida.js?v=' + (window.__SDV || ''))); } catch (e) { return false; } }
function baixar(conteudo, nome, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const mb = (b) => b >= 1073741824 ? (b / 1073741824).toLocaleString(LOC(), { maximumFractionDigits: 1 }) + ' GB' : (b / 1048576).toLocaleString(LOC(), { maximumFractionDigits: b > 104857600 ? 0 : 1 }) + ' MB';
export async function exportarTudo() {
  const [diario, caps] = await Promise.all([todos('diario'), todos('capsulas')]);
  const progresso = JSON.parse(JSON.stringify(C.S));
  const ae = C.S.arq && C.S.arq.escolha;
  const animalDePoder = ae ? { animal: ae.animal, numero: ae.numero, ordemAnimal: ae.ordemAnimal, data: ae.data, escolhidoEm: ae.escolhidoEm, pendente: !!ae.pendente, arquivo: APP.url + '/api/arquetipos/export' } : null;
  return { formato: 'solara-despertar-2126', versao: 1, exportadoEm: new Date().toISOString(), app: APP, progresso, animalDePoder, diario, capsulas: await Promise.all(caps.map(capParaJSON)) };
}
async function importarTudo(j) {
  if (!j || j.formato !== 'solara-despertar-2126' || typeof j.versao !== 'number') throw new Error('formato');
  const S = st(), p = j.progresso || {};
  S.xp = Math.max(S.xp || 0, +p.xp || 0); S.jogos = Math.max(S.jogos || 0, +p.jogos || 0);
  S.niveis = [...new Set([...(S.niveis || []), ...(p.niveis || [])])].filter(n => Number.isInteger(n));
  S.rec = Object.assign({}, p.rec || {}, S.rec || {}); for (const k in p.rec || {}) S.rec[k] = Math.max(S.rec[k] || 0, p.rec[k]);
  // Animal de Poder: escolha permanente; só é importada se este aparelho ainda não tiver uma
  if (p.arq && p.arq.escolha && !(C.S.arq && C.S.arq.escolha)) { C.S.arq = Object.assign({}, C.S.arq || {}, { token: p.arq.token || (C.S.arq || {}).token, escolha: p.arq.escolha }); }
  if (p.arq && p.arq.guiaLido) { C.S.arq = Object.assign({}, C.S.arq || {}, { guiaLido: true }); }
  if (p.rit) { S.rit.dias = Object.assign({}, p.rit.dias || {}, S.rit.dias); S.rit.melhor = Math.max(S.rit.melhor || 0, p.rit.melhor || 0); }
  if (p.lib) S.lib.lidas = [...new Set([...S.lib.lidas, ...(p.lib.lidas || [])])];
  if (p.diar) S.diar.xpDias = [...new Set([...S.diar.xpDias, ...(p.diar.xpDias || [])])];
  if (p.capXP) S.capXP = 1;
  C.save(); C.hud();
  const ex = new Set((await todos('diario')).map(e => e.id)); let nd = 0, nc = 0;
  for (const e of j.diario || []) if (e && e.id && typeof e.texto === 'string' && !ex.has(e.id)) { await grava('diario', e); nd++; }
  const exc = new Set((await todos('capsulas')).map(e => e.id));
  for (const c of j.capsulas || []) if (c && !exc.has(c.id)) { const o = await capDeJSON(c); if (o) { await grava('capsulas', o); nc++; } }
  return { nd, nc };
}
function diarioHTML(lista) {
  const tt = L();
  const linhas = lista.map(e => `<article><h2>${TIPO_IC[e.tipo] || ''} ${esc(tr('tp_' + e.tipo))} · <time>${esc(fmtDH(e.criado))}</time></h2><p>${esc(e.texto).replace(/\n/g, '<br>')}</p><p class="m">${emosDe(e).map(k => EMOK[k].e + ' ' + esc(nomeEmo(k))).join(' · ')}${e.consciencia ? ` · ◉ ${e.consciencia}/10` : ''}</p></article>`).join('\n');
  return `<!doctype html><html lang="${esc(C.S.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(tt.expHtmlT)}</title>
<style>body{font:17px/1.6 Georgia,serif;max-width:720px;margin:40px auto;padding:0 18px;color:#1d2a2a;background:#fbfaf6}h1{font-family:sans-serif;letter-spacing:.04em}h2{font:600 14px sans-serif;color:#0a6b66;margin:28px 0 6px;text-transform:uppercase;letter-spacing:.08em}article{border-bottom:1px solid #e4e0d6;padding-bottom:14px}.m{color:#7a6a3a;font-size:14px}footer{margin-top:40px;color:#777;font-size:13px}</style></head>
<body><h1>✎ ${esc(tt.expHtmlT)}</h1><p>${esc(tr('expHtmlS', { n: lista.length, d: fmtDH(new Date().toISOString()) }))}</p>
${linhas}
<footer>${esc(tt.expHtmlF)} · Solara Despertar 2126</footer></body></html>`;
}
function diarioMD(lista) {
  return `# ✎ ${L().expHtmlT}\n\n${tr('expHtmlS', { n: lista.length, d: fmtDH(new Date().toISOString()) })}\n\n` + lista.map(e => `## ${TIPO_IC[e.tipo] || ''} ${tr('tp_' + e.tipo)} · ${fmtDH(e.criado)}\n\n${e.texto}\n\n${emosDe(e).map(k => EMOK[k].e + ' ' + nomeEmo(k)).join(' · ')}${e.consciencia ? ` · ◉ ${e.consciencia}/10` : ''}\n`).join('\n---\n\n') + `\n\n_${L().expHtmlF} · Solara Despertar 2126_\n`;
}
async function cacheLista(nome, urls, prog) {
  const c = await caches.open(nome); let feitos = 0, bytes = 0; const fila = [...urls];
  const worker = async () => { while (fila.length) { const u = fila.shift(); try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) { await c.put(u, r.clone()); bytes += +(r.headers.get('content-length') || 0); } } } catch (e) {} prog(++feitos, urls.length); } };
  await Promise.all([...Array(6)].map(worker));
  return bytes;
}
async function contaCache(nome, urls) { try { const c = await caches.open(nome); const ks = new Set((await c.keys()).map(r => new URL(r.url).pathname)); return urls.filter(u => ks.has(u)).length; } catch (e) { return 0; } }
export async function renderDados() {
  const box = $('#dados'); st();
  try { MIDIA = MIDIA || await C.fetchJSON('/data/midia.json'); } catch (e) { MIDIA = null; }
  const lg = C.S.lang, nomes = { pt: 'Português', en: 'English', es: 'Español' };
  let est = null, pers = null; try { est = await navigator.storage.estimate(); pers = await navigator.storage.persisted(); } catch (e) {}
  const off = await prontoOffline();
  const [nd, nc] = await Promise.all([todos('diario'), todos('capsulas')]).then(([a, b]) => [a.length, b.length]).catch(() => [0, 0]);
  const vozU = MIDIA ? MIDIA.voz[lg].f.map(f => `/voz/${lg}/${f}`) : [], livU = MIDIA ? MIDIA.livro[lg].f.map(f => `/livro/audio/${lg}/${f}`) : [];
  const [vozN, livN] = await Promise.all([contaCache('sd2126-voz', vozU), contaCache('sd2126-audio', livU)]);
  box.innerHTML = `
    <article class="card manifesto"><p class="kicker">${esc(tr('seusDadosK'))}</p><h3 class="sec-t sm">${esc(tr('seusDadosT'))}</h3>${L().manifesto.map(p => `<p>${esc(p)}</p>`).join('')}</article>
    <article class="card"><p class="kicker">${esc(tr('offK'))}</p>
      <p class="status ${off ? 'ok' : ''}">${off ? '● ' + esc(tr('offOk')) : '○ ' + esc(tr('offNao'))} · ${navigator.onLine ? esc(tr('online')) : esc(tr('offline'))}</p>
      ${est ? `<div class="medidor"><i style="width:${Math.min(100, Math.max(1, est.usage / est.quota * 100)).toFixed(1)}%"></i></div><p class="nota">${esc(tr('armaz', { u: mb(est.usage || 0), q: mb(est.quota || 0) }))} · ${esc(pers ? tr('persOk') : tr('persNao'))}</p>` : ''}
      ${!pers && navigator.storage && navigator.storage.persist ? `<div class="row"><button type="button" class="btn ghost" data-pers>🛡 ${esc(tr('persPedir'))}</button></div>` : ''}
      <div class="dl-linha"><div><b>${esc(tr('vozesOff', { l: nomes[lg] }))}</b><small>${MIDIA ? `${vozN}/${vozU.length} · ${mb(MIDIA.voz[lg].b)}` : '—'}</small><div class="medidor fino"><i data-pv style="width:${vozU.length ? vozN / vozU.length * 100 : 0}%"></i></div></div><button type="button" class="btn" data-dlvoz ${MIDIA ? '' : 'disabled'}>${esc(vozN >= vozU.length && vozU.length ? '✓' : tr('baixarOff'))}</button></div>
      <div class="dl-linha"><div><b>${esc(tr('livroOff', { l: nomes[lg] }))}</b><small>${MIDIA ? `${livN}/${livU.length} · ${mb(MIDIA.livro[lg].b)}` : '—'}</small><div class="medidor fino"><i data-pl style="width:${livU.length ? livN / livU.length * 100 : 0}%"></i></div></div><button type="button" class="btn" data-dllivro ${MIDIA ? '' : 'disabled'}>${esc(livN >= livU.length && livU.length ? '✓' : tr('baixarOff'))}</button></div>
      <div class="row"><button type="button" class="link apagar" data-limpa>${esc(tr('limparAudio'))}</button></div>
    </article>
    <article class="card"><p class="kicker">${esc(tr('expK'))}</p><p class="sec-s">${esc(tr('expS', { d: nd, c: nc }))}</p>
      <div class="row"><button type="button" class="btn gold" data-exp>⇩ ${esc(tr('expJson'))}</button><label class="btn ghost file">⇧ ${esc(tr('impJson'))}<input type="file" accept=".json,application/json" data-imp hidden></label></div>
      <div class="row"><button type="button" class="btn ghost" data-exphtml>⇩ ${esc(tr('expHtml'))}</button><button type="button" class="btn ghost" data-expmd>⇩ ${esc(tr('expMd'))}</button></div>
      <p class="nota">${esc(tr('formatoNota'))} <a href="/dados/formato.md" target="_blank" rel="noopener">/dados/formato.md</a></p>
    </article>`;
  const bp = $('[data-pers]', box); if (bp) bp.onclick = async () => { try { const ok = await navigator.storage.persist(); C.toast(ok ? tr('persOk') : tr('persRecusado')); } catch (e) {} renderDados(); };
  $('[data-dlvoz]', box).onclick = async (e) => { e.currentTarget.disabled = true; await cacheLista('sd2126-voz', vozU, (a, b) => { $('[data-pv]', box).style.width = (a / b * 100) + '%'; e.target.textContent = `${a}/${b}`; }); C.toast(tr('baixado')); renderDados(); };
  $('[data-dllivro]', box).onclick = async (e) => { e.currentTarget.disabled = true; await cacheLista('sd2126-audio', livU, (a, b) => { $('[data-pl]', box).style.width = (a / b * 100) + '%'; e.target.textContent = `${a}/${b}`; }); C.toast(tr('baixado')); renderDados(); };
  $('[data-limpa]', box).onclick = async () => { if (!confirm(tr('limparConf'))) return; await caches.delete('sd2126-audio'); await caches.delete('sd2126-voz'); renderDados(); };
  $('[data-exp]', box).onclick = async () => { const j = await exportarTudo(); baixar(JSON.stringify(j, null, 1), `solara-despertar-backup-${dkey()}.json`, 'application/json'); };
  $('[data-imp]', box).onchange = async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try { const r = await importarTudo(JSON.parse(await f.text())); C.toast(tr('impOk', { d: r.nd, c: r.nc })); C.refresh(); renderDados(); home(); } catch (e) { C.toast(tr('arquivoInvalido')); }
  };
  const ordenada = async () => (await todos('diario')).sort((a, b) => a.criado.localeCompare(b.criado));
  $('[data-exphtml]', box).onclick = async () => baixar(diarioHTML(await ordenada()), `diario-do-observador-${dkey()}.html`, 'text/html');
  $('[data-expmd]', box).onclick = async () => baixar(diarioMD(await ordenada()), `diario-do-observador-${dkey()}.md`, 'text/markdown');
}

// ---------- init ----------
export function initVida(ctx) {
  C = ctx; st();
  carrega().then(home).catch(() => {});
  setInterval(checaLembrete, 60000); setTimeout(checaLembrete, 4000);
  addEventListener('online', () => { if (ctx.view() === 'dados') renderDados(); });
  addEventListener('offline', () => { if (ctx.view() === 'dados') renderDados(); });
}
export function sair(v) { if (v !== 'ritual') { ritParar(); } if (v !== 'capsula') sairCapsula(); }
