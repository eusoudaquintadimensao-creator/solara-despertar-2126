import { T } from './i18n.js';
import { rain } from './rain.js';
import { Holo } from './holo.js';
import { Voz } from './voice.js';
import { prep, search } from './kb-core.js';
import { JOGOS } from './games.js';
import * as Vida from './vida.js';
import * as Verdade from './verdade.js';
import * as Arq from './arquetipos.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'solara-despertar-2126';
const S = Object.assign({ lang: null, xp: 0, niveis: [], jogos: 0, rec: {}, som: true }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
if (!S.lang) { const n = (navigator.language || 'pt').slice(0, 2); S.lang = ['pt', 'en', 'es'].includes(n) ? n : 'pt'; }

const voz = new Voz(); voz.lang = S.lang; voz.muted = !S.som;
const holo = new Holo($('#holo'), '/img/solara-face.webp', $('#holo-wrap'));
holo.levelFn = () => voz.level();
rain($('#rain'));
voz.onCaption = (txt) => { if (document.body.classList.contains('home')) $('#legenda').textContent = txt; };

const VIEWS = ['inicio', 'animais', 'arquetipo', 'verdade', 'ritual', 'diario', 'capsula', 'biblioteca', 'dados', 'jornada', 'oraculo', 'frases', 'livro', 'jogos', 'sobre'];
let LEVELS = [], JOG = null, KB = {}, IDX = {}, view = 'inicio', IA = null;
const t = () => T[S.lang];
const fetchJSON = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });

async function kb(lang = S.lang) {
  if (!KB[lang]) { KB[lang] = await fetchJSON(`/data/kb-${lang}.json`); IDX[lang] = prep(KB[lang]); }
  return KB[lang];
}

// ---------- XP ----------
const rankOf = (xp) => Math.min(7, Math.floor(Math.sqrt(xp / 60)));
function ganharXP(n) {
  const antes = rankOf(S.xp); S.xp += n; save(); toast(t().xpGanho.replace('{n}', n));
  const depois = rankOf(S.xp);
  if (depois > antes) setTimeout(() => { toast(t().subiu.replace('{r}', t().ranks[depois])); voz.clip('ui-nivel', ''); }, 1200);
  hud();
}
function hud() {
  const r = rankOf(S.xp), a = 60 * r * r, b = 60 * (r + 1) * (r + 1);
  $('#xp-rank').textContent = t().ranks[r];
  $('#xp-fill').style.width = (r >= 7 ? 100 : Math.round((S.xp - a) / (b - a) * 100)) + '%';
  $('#xp-n').textContent = S.xp + ' XP';
  $('#st-niveis').textContent = `${S.niveis.length}/8`; $('#st-xp').textContent = S.xp; $('#st-jogos').textContent = S.jogos;
  const p = Math.round(S.niveis.length / 8 * 100); $('#prog-fill').style.width = p + '%'; $('#prog-n').textContent = p + '%';
}
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 2700); }

// ---------- idioma ----------
function aplicaLang() {
  document.documentElement.lang = { pt: 'pt-BR', en: 'en', es: 'es' }[S.lang];
  $$('[data-i]').forEach(el => { const v = t()[el.dataset.i]; if (typeof v === 'string') el.textContent = v; });
  $$('[data-ph]').forEach(el => el.placeholder = t()[el.dataset.ph]);
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === S.lang));
  $('#sobre').innerHTML = t().sobreHTML;
  voz.lang = S.lang; hud(); verdade(); trilha(); sugs(); listaJogos(); iaStatus();
  Vida.aplicaLang(); Verdade.aplicaLang(); Arq.aplicaLang(); renderVida(view);
  if (view === 'nivel' && nivelAtual) abrirNivel(nivelAtual);
  if (view === 'frases') renderFrases();
  if (view === 'livro') renderLivro();
}
function setLang(l) { if (l === S.lang) return; voz.stop(); S.lang = l; save(); aplicaLang(); kb().catch(() => {}); }
$$('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

// ---------- navegação ----------
function go(v, push = true) {
  if (v !== 'jogos') fecharJogo();
  if (v !== 'livro') { const au = $('#leitor audio'); if (au) au.pause(); }
  if (v !== view && ['ritual', 'capsula', 'verdade', 'animais', 'arquetipo'].includes(view)) voz.stop();
  Vida.sair(v); Verdade.sair(v); Arq.sair(v);
  view = v;
  $$('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  document.body.classList.toggle('home', v === 'inicio');
  document.body.classList.toggle('oraculo', v === 'oraculo');
  document.body.classList.toggle('in-verdade', v === 'verdade');
  document.body.classList.toggle('in-arq', v === 'animais' || v === 'arquetipo');
  $$('.tabbar [data-go]').forEach(b => { if (b.dataset.go === (v === 'nivel' ? 'jornada' : v)) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); } else b.removeAttribute('aria-current'); });
  if (push && location.hash !== '#' + v) history.pushState(null, '', '#' + v);
  scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  if (v === 'oraculo') { ensureChat(); }
  if (v === 'frases') renderFrases();
  if (v === 'livro') renderLivro();
  renderVida(v);
  if (v !== 'inicio') $('#legenda').textContent = '';
}
function renderVida(v) {
  const f = { inicio: Vida.home, ritual: () => Vida.renderRitual(), diario: Vida.renderDiario, capsula: Vida.renderCapsula, biblioteca: () => Vida.renderBiblioteca(), dados: Vida.renderDados, verdade: Verdade.render, animais: Arq.renderAnimais, arquetipo: Arq.renderGuia }[v];
  if (f) Promise.resolve(f()).catch(e => console.warn(e));
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); go(b.dataset.go); } });
addEventListener('popstate', () => { const h = location.hash.slice(1) || 'inicio'; if (h.startsWith('nivel-')) abrirNivel(+h.slice(6), false); else go(VIEWS.includes(h) ? h : 'inicio', false); });
$('#holo-wrap').addEventListener('click', () => { if (view === 'inicio') falarIntro(); else go('oraculo'); });
$('#holo-wrap').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#holo-wrap').click(); } });

// ---------- som ----------
function aplicaSom() { $('#b-som').setAttribute('aria-pressed', S.som); voz.muted = !S.som; }
$('#b-som').addEventListener('click', () => { S.som = !S.som; save(); aplicaSom(); if (!S.som) voz.stop(); else voz.unlock(); });

// ---------- início ----------
const falas = {};
async function carregaFalas() { try { Object.assign(falas, await fetchJSON('/data/falas.json')); } catch (e) {} }
function falarIntro() { voz.clip('ui-intro', falas.intro ? falas.intro[S.lang] : ''); }
$('#b-intro').addEventListener('click', falarIntro);
function verdade() {
  if (!LEVELS.length) return;
  const todas = LEVELS.flatMap(n => n[S.lang].tr);
  const d = new Date(); const k = (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % todas.length;
  $('#verdade').textContent = todas[k];
}

// ---------- jornada ----------
let nivelAtual = null;
function trilha() {
  if (!LEVELS.length) return;
  const prox = LEVELS.find(n => !S.niveis.includes(n.id));
  $('#trilha').innerHTML = LEVELS.map(n => {
    const L = n[S.lang], cls = S.niveis.includes(n.id) ? 'feito' : (prox && prox.id === n.id ? 'atual' : '');
    return `<li class="${cls}" data-n="${n.id}"><button type="button" class="no" data-nivel="${n.id}"><span class="gl">${n.glyph}</span><span><b>${esc(L.t)}</b><small>${esc(L.r)}</small></span></button></li>`;
  }).join('');
  $$('#trilha [data-nivel]').forEach(b => b.onclick = () => abrirNivel(+b.dataset.nivel));
}
function abrirNivel(id, push = true) {
  const n = LEVELS.find(x => x.id === id); if (!n) return;
  nivelAtual = id; const L = n[S.lang], tt = t(), feito = S.niveis.includes(id);
  go('nivel', false); if (push) history.pushState(null, '', '#nivel-' + id);
  $('#nivel').innerHTML = `
    <p class="num">${tt.nivel} ${id} / 8</p><div class="gl">${n.glyph}</div><h2 id="h-nivel">${esc(L.t)}</h2>
    <div class="row"><button type="button" class="btn" data-ouvir>${tt.ouvir}</button></div>
    <p class="corpo">${esc(L.b)}</p>
    <button type="button" class="revelar" data-rev>${tt.revelar}</button>
    <p class="kicker">${tt.verdades}</p>
    <div class="verdades">${L.tr.map((v, i) => `<div class="vc"><button type="button" aria-label="${tt.tocar} ${i + 1}"><span class="f">${tt.tocar} · ${i + 1}</span><span class="b">${esc(v)}</span></button></div>`).join('')}</div>
    <div class="card mat"><p class="kicker">${tt.camadaMat}</p><div class="eq">${esc(n.math)}</div><canvas width="600" height="120" data-plot></canvas><p>${esc(L.m)}</p></div>
    <div class="pratica"><p class="kicker">${tt.pratica}</p>${esc(L.p)}</div>
    <div class="row"><button type="button" class="btn gold" data-ok ${feito ? 'disabled' : ''}>${feito ? tt.concluido : tt.concluir}</button>${id < 8 ? `<button type="button" class="btn ghost" data-prox>${tt.proximo}</button>` : ''}</div>`;
  const ouvir = $('[data-ouvir]');
  ouvir.onclick = () => {
    if (voz.playing === 'nivel-' + id) { voz.stop(); ouvir.textContent = tt.ouvir; return; }
    ouvir.textContent = tt.parar;
    voz.clip('nivel-' + id, `${L.t}. ${L.b} ${L.r}`).then(() => { ouvir.textContent = tt.ouvir; });
  };
  $('[data-rev]').onclick = (e) => { const b = e.currentTarget; if (b.classList.contains('aberto')) return; b.classList.add('aberto'); b.textContent = L.r; };
  $$('.vc').forEach(v => v.querySelector('button').onclick = () => v.classList.toggle('on'));
  $('[data-ok]').onclick = (e) => {
    if (S.niveis.includes(id)) return;
    S.niveis.push(id); save(); ganharXP(25); e.currentTarget.textContent = tt.concluido; e.currentTarget.disabled = true; trilha();
    if (S.niveis.length === 8) setTimeout(() => voz.clip('ui-completo', falas.completo ? falas.completo[S.lang] : ''), 1500);
  };
  const px = $('[data-prox]'); if (px) px.onclick = () => abrirNivel(id + 1);
  plot($('[data-plot]'), id);
}
function plot(cv, id) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height; let t0 = performance.now();
  const f = [
    x => 1 - Math.exp(-x * 4), x => Math.min(1, (Math.floor(x * 6) + 1) / 6 * (0.5 + 0.5 * Math.sin(x * 9) ** 2)), x => 1 - x * 0.8,
    x => 0.5 + 0.35 * Math.sin(x * 18) * Math.exp(-x * 2.5), x => x * x, x => 1 / (1 + x * 6), x => { let v = 0.3; for (let k = 0; k < x * 30; k++) v = 3.6 * v * (1 - v); return v; },
    x => 0.5 + 0.45 * Math.cos(x * Math.PI * 2),
  ][id - 1];
  (function anim(now) {
    if (!document.body.contains(cv)) return;
    const p = Math.min(1, (now - t0) / 1600);
    c.clearRect(0, 0, W, H);
    c.strokeStyle = 'rgba(94,247,255,.15)'; c.lineWidth = 1;
    for (let x = 0; x < W; x += 30) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    c.strokeStyle = '#00ff9c'; c.lineWidth = 2.5; c.shadowColor = '#00ff9c'; c.shadowBlur = 10; c.beginPath();
    for (let i = 0; i <= W * p; i += 3) { const x = i / W, y = H - 10 - f(x) * (H - 20); i ? c.lineTo(i, y) : c.moveTo(i, y); }
    c.stroke(); c.shadowBlur = 0;
    if (p < 1) requestAnimationFrame(anim);
  })(t0);
}

// ---------- oráculo ----------
const chat = $('#chat');
function iaStatus() { $('#ia-status').textContent = IA === false || !navigator.onLine ? t().iaOff : t().iaOn; }
function ensureChat() { if (!chat.children.length) addEla(falas.oraculo ? falas.oraculo[S.lang] : '…', { clip: 'ui-oraculo', silent: false }); }
function sugs() {
  $('#sugs').innerHTML = t().sugs.map(s => `<button type="button" class="chip">${esc(s)}</button>`).join('');
  $$('#sugs .chip').forEach(b => b.onclick = () => perguntar(b.textContent));
}
function addEu(txt) { const d = document.createElement('div'); d.className = 'msg eu'; d.textContent = txt; chat.append(d); rola(); }
function rola() { chat.scrollTop = chat.scrollHeight; }
function addEla(txt, o = {}) {
  const d = document.createElement('div'); d.className = 'msg ela';
  const tag = o.clip ? t().vozReal : t().vozDisp;
  d.innerHTML = `<div class="quem"><span>${t().solara}</span><span>${o.ia ? 'IA · ' : ''}${tag}</span></div>${String(txt).split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}${o.src && o.src.length ? `<p class="src"><b>${esc(t().fontesE)}</b> ${o.src.map(esc).join(' · ')}</p>` : ''}`;
  const ac = document.createElement('div'); ac.className = 'acoes';
  const ouvir = document.createElement('button'); ouvir.type = 'button'; ouvir.className = 'chip'; ouvir.textContent = t().ouvirResp;
  ouvir.onclick = () => o.clip ? voz.clip(o.clip, txt) : voz.speak(txt);
  ac.append(ouvir);
  if (o.deeper) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t().aprofundar; b.onclick = () => { b.remove(); perguntaIA(o.deeper, true); }; ac.append(b); }
  d.append(ac);
  if (o.refs && o.refs.length) {
    const f = document.createElement('div'); f.className = 'fontes';
    f.innerHTML = `<span class="nota">${t().fontes}</span>`;
    o.refs.forEach(e => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = e.t; b.onclick = () => { addEla(`${e.t}\n${e.a}`, { clip: e.id, src: e.s, silent: true }); voz.clip(e.id, e.a); }; f.append(b); });
    d.append(f);
  }
  chat.append(d); rola();
  if (!o.silent) { if (o.clip) voz.clip(o.clip, txt); else voz.speak(txt); }
  return d;
}
function digitando() { const d = document.createElement('div'); d.className = 'msg ela digitando'; d.innerHTML = '<span></span><span></span><span></span>'; chat.append(d); rola(); return d; }
const hist = [];
async function perguntar(q) {
  q = q.trim(); if (!q) return;
  addEu(q); $('#q').value = '';
  await kb();
  const r = search(IDX[S.lang], q, 4);
  const forte = r[0] && r[0].score >= 3.5 && r[0].cov >= 0.5;
  if (forte) {
    const e = r[0].e;
    addEla(`${e.t}\n${e.a}`, { clip: e.id, deeper: q, src: e.s, refs: r.slice(1, 4).map(x => x.e) });
    hist.push({ role: 'user', content: q }, { role: 'assistant', content: e.a });
    return;
  }
  perguntaIA(q, false, r);
}
async function perguntaIA(q, aprofundar, r) {
  r = r || search(IDX[S.lang], q, 4);
  if (!navigator.onLine) return fallback(q, r, true);
  const dot = digitando();
  try {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 25000);
    const res = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, lang: S.lang, deep: !!aprofundar, hist: hist.slice(-6) }), signal: ctl.signal });
    clearTimeout(to);
    const j = await res.json(); dot.remove();
    if (!res.ok || !j.answer) throw new Error(j.erro || res.status);
    IA = true; iaStatus();
    const refs = (j.refs || []).map(id => KB[S.lang].find(e => e.id === id)).filter(Boolean).slice(0, 4);
    addEla(j.answer, { ia: true, refs });
    hist.push({ role: 'user', content: q }, { role: 'assistant', content: j.answer });
  } catch (e) { dot.remove(); IA = false; iaStatus(); fallback(q, r, false); }
}
function fallback(q, r, off) {
  if (r && r[0]) { const e = r[0].e; addEla(`${off ? '' : t().erroIA + '\n'}${e.t}\n${e.a}`, { clip: e.id, src: e.s, refs: r.slice(1, 4).map(x => x.e), silent: false }); }
  else addEla(off ? (falas.offline ? falas.offline[S.lang] : t().naoSei) : t().naoSei, off ? { clip: 'ui-offline' } : {});
}
// abre um tema do banco direto no oráculo
async function abrirTema(id) {
  await kb(); const e = KB[S.lang].find(x => x.id === id); if (!e) return;
  go('oraculo'); voz.unlock();
  addEla(`${e.t}\n${e.a}`, { clip: e.id, src: e.s, silent: true }); voz.clip(e.id, e.a);
}

// ---------- frases ----------
let FRASES = null;
async function renderFrases() {
  const box = $('#frases');
  try { FRASES = FRASES || await fetchJSON('/data/frases.json'); } catch (e) { box.textContent = '…'; return; }
  await kb().catch(() => {});
  const L = S.lang, tt = t();
  box.innerHTML = FRASES.map((f, i) => {
    const tr = f[L], chips = f.kb.map(id => (KB[L] || []).find(e => e.id === id)).filter(Boolean)
      .map(e => `<button type="button" class="chip" data-tema="${e.id}">${esc(e.t)}</button>`).join('');
    return `<article class="card frase" id="${f.id}">
      <p class="fr-n">${String(i + 1).padStart(2, '0')}</p>
      <blockquote lang="en"><p>“${esc(f.q)}”</p></blockquote>
      ${L !== 'en' ? `<p class="fr-tr"><span class="kicker">${esc(tt.traducao)}</span> “${esc(tr.q)}”</p>` : ''}
      <p class="fr-who">— ${esc(f.who)} · <i>${esc(f.film)}</i> (${f.year})</p>
      <div class="fr-c"><span class="kicker">${esc(tt.comentario)}</span><p>${esc(tr.c)}</p></div>
      <div class="row"><button type="button" class="btn ghost fr-play" data-fr="${f.id}">${esc(tt.ouvirComent)}</button></div>
      ${chips ? `<div class="fontes"><span class="nota">${esc(tt.aprofunde)}</span>${chips}</div>` : ''}
    </article>`;
  }).join('');
  $$('[data-fr]', box).forEach(b => b.onclick = () => { const f = FRASES.find(x => x.id === b.dataset.fr); voz.unlock(); voz.clip(f.id, f[S.lang].q + ' ' + f[S.lang].c); });
  $$('[data-tema]', box).forEach(b => b.onclick = () => abrirTema(b.dataset.tema));
}

// ---------- livro ----------
const LIVRO = {}; let capAtual = 0;
const PDFS = { pt: 'a-matrix-da-vida-real-pt.pdf', en: 'the-matrix-of-real-life-en.pdf', es: 'la-matrix-de-la-vida-real-es.pdf' };
const EPUBS = { pt: 'a-matrix-da-vida-real-pt.epub', en: 'the-matrix-of-real-life-en.epub', es: 'la-matrix-de-la-vida-real-es.epub' };
async function renderLivro() {
  const L = S.lang, tt = t();
  try { LIVRO[L] = LIVRO[L] || await fetchJSON(`/livro/${L}.json`); } catch (e) { return; }
  const lv = LIVRO[L];
  $('#h-livro').textContent = lv.meta.titulo; $('#livro-sub').textContent = lv.meta.subtitulo || ''; $('#livro-linha').textContent = lv.meta.linha || '';
  $('#livro-img').alt = lv.meta.titulo; $('#livro-img').src = `/livro/capa-${L}.webp`;
  const nomes = { pt: 'Português', en: 'English', es: 'Español' };
  $('#livro-dl').innerHTML = ['pt', 'en', 'es'].map(l => `<a class="btn ${l === L ? 'gold' : 'ghost'}" href="/livro/pdf/${PDFS[l]}" download data-pdf="${l}">${tt.pdf} · ${nomes[l]}</a>`).join('') +
    `<a class="btn ghost" href="/livro/epub/${EPUBS[L]}" download data-epub="${L}">${tt.epub} · ${nomes[L]}</a>`;
  $('#caps').innerHTML = lv.caps.map(c => `<li><button type="button" class="no" data-cap="${c.n}"><span class="gl">${String(c.n).padStart(2, '0')}</span><span><b>${esc(c.t)}</b><small>${esc(tt.capitulo)} ${c.n} · ${esc(tt.ler)} · ▶</small></span></button></li>`).join('');
  $$('#caps [data-cap]').forEach(b => b.onclick = () => abrirCap(+b.dataset.cap));
  if (capAtual) abrirCap(capAtual, false); else { $('#leitor').hidden = true; $('#livro-indice').hidden = false; }
}
function abrirCap(n, rolar = true) {
  const L = S.lang, tt = t(), lv = LIVRO[L]; if (!lv) return;
  const c = lv.caps.find(x => x.n === n); if (!c) return;
  capAtual = n; voz.stop();
  const nn = String(n).padStart(2, '0');
  const corpo = c.blocos.map(([tp, tx]) => tp === 'h' ? `<h4>${esc(tx)}</h4>` : tp === 'pr' ? ((m) => `<div class="pratica-b"><span class="kicker">${esc(m ? m[1] : tt.pratica2)}</span><p>${esc(m ? tx.slice(m[0].length) : tx)}</p></div>`)(tx.match(/^([^:]{3,22}):\s*/)) : `<p>${esc(tx)}</p>`).join('');
  const el = $('#leitor');
  el.innerHTML = `<div class="row leitor-nav"><button type="button" class="btn ghost" data-idx>${esc(tt.indice)}</button></div>
    <p class="kicker">${esc(tt.capitulo)} ${n} / ${lv.caps.length}</p><h3 class="cap-t">${esc(c.t)}</h3>
    <div class="audio-cap"><span class="nota">${esc(tt.audioCap)}</span><audio controls preload="none" src="/livro/audio/${L}/cap-${nn}.mp3" data-audio="${L}-${nn}"></audio></div>
    <div class="cap-corpo">${corpo}</div>
    <div class="row leitor-nav">${n > 1 ? `<button type="button" class="btn ghost" data-prev>${esc(tt.anterior)}</button>` : ''}${n < lv.caps.length ? `<button type="button" class="btn" data-next>${esc(tt.seguinte)}</button>` : ''}</div>`;
  el.hidden = false; $('#livro-indice').hidden = true;
  $('[data-idx]', el).onclick = () => { capAtual = 0; $('audio', el).pause(); el.hidden = true; $('#livro-indice').hidden = false; };
  const pv = $('[data-prev]', el), nx = $('[data-next]', el);
  if (pv) pv.onclick = () => abrirCap(n - 1); if (nx) nx.onclick = () => abrirCap(n + 1);
  $('audio', el).addEventListener('play', () => voz.stop());
  if (rolar) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('#ask').addEventListener('submit', e => { e.preventDefault(); voz.unlock(); perguntar($('#q').value); });
addEventListener('online', iaStatus); addEventListener('offline', iaStatus);

// ---------- jogos ----------
function listaJogos() {
  $('#jogos-lista').innerHTML = JOGOS.map(j => `<button type="button" class="jg" data-jogo="${j.id}"><span class="rec">${S.rec[j.id] ? '★ ' + S.rec[j.id] + ' XP' : ''}</span><span class="ic">${j.ic}</span><b>${esc(t()[j.n])}</b><small>${esc(t()[j.d])}</small></button>`).join('');
  $$('#jogos-lista [data-jogo]').forEach(b => b.onclick = () => abrirJogo(b.dataset.jogo));
}
function fecharJogo() { const p = $('#palco'); p.innerHTML = ''; p.hidden = true; $('#jogos-lista').hidden = false; document.body.classList.remove('in-game'); }
function abrirJogo(id) {
  const J = JOGOS.find(j => j.id === id); if (!J || !JOG) return;
  voz.unlock(); voz.stop();
  const p = $('#palco'); p.innerHTML = ''; p.hidden = false; $('#jogos-lista').hidden = true; document.body.classList.add('in-game');
  scrollTo({ top: 0 });
  J.run({
    palco: p, t: t(), lang: S.lang, data: JOG, voz,
    sair: () => fecharJogo(),
    fim: (xp, info) => {
      S.jogos++; S.rec[id] = Math.max(S.rec[id] || 0, xp); save(); ganharXP(xp);
      p.innerHTML = `<div class="card fim"><p class="kicker">${esc(t().fimT)}</p><h3 class="sec-t">${esc(t()[J.n])}</h3><p>${esc(info || '')}</p><p>${esc(t().ganhou)}</p><p class="xpg">+${xp} XP</p><div class="row"><button type="button" class="btn gold" data-again>${esc(t().denovo)}</button><button type="button" class="btn ghost" data-out>${esc(t().outros)}</button></div></div>`;
      $('[data-again]', p).onclick = () => abrirJogo(id);
      $('[data-out]', p).onclick = () => { fecharJogo(); listaJogos(); };
    },
  });
}

// ---------- boot ----------
function entrar(comSom) {
  S.som = comSom; save(); aplicaSom();
  if (comSom) voz.unlock();
  $('#boot').classList.add('out'); setTimeout(() => $('#boot').remove(), 800);
  sessionStorage.setItem(KEY + '-in', '1');
  if (comSom && view === 'inicio') setTimeout(falarIntro, 450);
}
$('#boot-go').addEventListener('click', () => entrar(true));
$('#boot-mute').addEventListener('click', () => entrar(false));
(function bootText() {
  const el = $('#boot-code'), full = el.textContent; el.textContent = ''; let i = 0;
  const tm = setInterval(() => { el.textContent = full.slice(0, ++i); if (i >= full.length) clearInterval(tm); }, 28);
})();

let deferred = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; const s = $('#sobre'); if (s && !$('#b-inst')) { const b = document.createElement('button'); b.id = 'b-inst'; b.className = 'btn gold'; b.type = 'button'; b.textContent = t().instalar; b.onclick = () => { deferred.prompt(); }; s.append(b); } });

(async function init() {
  aplicaSom();
  try { [LEVELS, JOG] = await Promise.all([fetchJSON('/data/levels.json'), fetchJSON('/data/jogos.json'), carregaFalas()]); } catch (e) { console.warn(e); }
  Verdade.initVerdade({ S, save, ganharXP, toast, voz, go, rankOf, fetchJSON, ranks: () => t().ranks, view: () => view, salvarDiario: Vida.salvarNoDiario });
  Arq.initArq({ S, save, ganharXP, toast, voz, go, fetchJSON, view: () => view, salvarDiario: Vida.salvarNoDiario, home: () => Vida.home() });
  Vida.initVida({ S, save, ganharXP, toast, voz, go, rankOf, hud, fetchJSON, ranks: () => t().ranks, view: () => view, refresh: () => { hud(); trilha(); listaJogos(); } });
  aplicaLang();
  kb().catch(() => {});
  const h = location.hash.slice(1);
  if (h.startsWith('nivel-')) abrirNivel(+h.slice(6), false); else if (h) go(VIEWS.includes(h) ? h : 'inicio', false); else go('inicio', false);
  if (sessionStorage.getItem(KEY + '-in')) { $('#boot').remove(); }
  fetch('/api/health').then(r => r.json()).then(j => { IA = !!j.ia; iaStatus(); }).catch(() => { IA = false; iaStatus(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
