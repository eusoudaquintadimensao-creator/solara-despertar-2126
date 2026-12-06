// Jogos de aprendizagem: Pílula Vermelha (quiz), Observador, Neuroplástico, Dupla Fenda.
const $ = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
let AC = null;
function tom(f, d = 0.16) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, AC.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + d + 0.02);
  } catch (e) {}
}
function canvasFit(cv, w, h) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = w * dpr; cv.height = h * dpr; cv.style.aspectRatio = `${w}/${h}`;
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); return c;
}
function topo(G, titulo) {
  const el = $(`<div class="topo"><button type="button" class="btn ghost" data-sair>${esc(G.t.sair)}</button><b class="placar" data-placar>${esc(titulo)}</b></div>`);
  el.querySelector('[data-sair]').onclick = () => G.sair();
  return el;
}

export const JOGOS = [
  { id: 'pilula', ic: '💊', n: 'g1', d: 'g1d', run: quiz },
  { id: 'observador', ic: '👁️', n: 'g2', d: 'g2d', run: observador },
  { id: 'neuro', ic: '🧠', n: 'g3', d: 'g3d', run: neuro },
  { id: 'fenda', ic: '⚛️', n: 'g4', d: 'g4d', run: fenda },
];

function quiz(G) {
  const P = G.palco, L = G.lang, t = G.t;
  const qs = shuffle(G.data.quiz).slice(0, 7);
  let i = 0, ok = 0;
  P.append(topo(G, `${t.g1} · 1/${qs.length}`));
  const box = document.createElement('div'); P.append(box);
  function show() {
    const Q = qs[i], [perg, ops, exp] = Q[L];
    P.querySelector('[data-placar]').textContent = `${t.g1} · ${i + 1}/${qs.length} · ${ok * 10} XP`;
    const ordem = shuffle(ops.map((o, k) => k));
    box.innerHTML = `<p class="quiz-q">${esc(perg)}</p><div class="quiz-ops">${ordem.map((k, n) => `<button type="button" class="btn ${n % 2 ? 'blue' : 'red'}" data-k="${k}">${esc(ops[k])}</button>`).join('')}</div><p class="explica" hidden></p><div class="row"><button type="button" class="btn gold" data-next hidden>→</button></div>`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, certo = k === Q.a;
      box.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; if (+x.dataset.k === Q.a) x.classList.add('ok'); });
      if (!certo) b.classList.add('nok'); else ok++;
      tom(certo ? 880 : 220, 0.25);
      G.voz.clip(certo ? 'ui-acerto' : 'ui-erro', '');
      const e = box.querySelector('.explica'); e.textContent = exp; e.hidden = false;
      const n = box.querySelector('[data-next]'); n.hidden = false; n.focus();
      n.onclick = () => { i++; if (i < qs.length) show(); else G.fim(ok * 10, `${ok}/${qs.length}`); };
    });
  }
  show();
}

function observador(G) {
  const P = G.palco, L = G.lang, t = G.t, D = G.data.pensamentos;
  P.append(topo(G, t.g2));
  P.append($(`<p class="sec-s">${esc(t.obsDica)}</p>`));
  const cv = document.createElement('canvas'); P.append(cv);
  const W = Math.min(P.clientWidth || 360, 720), H = Math.round(W * 1.15);
  const c = canvasFit(cv, W, H);
  let objs = [], burst = [], score = 0, foco = 5, t0 = performance.now(), lastSpawn = 0, vivo = true;
  const DUR = 45000;
  function spawn(now) {
    const auto = Math.random() < 0.68;
    const lista = auto ? D.auto[L] : D.lucidos[L];
    const txt = lista[Math.random() * lista.length | 0];
    c.font = '600 15px "Exo 2", sans-serif';
    const w = c.measureText(txt).width + 26;
    objs.push({ txt, auto, w, h: 34, x: 8 + Math.random() * (W - w - 16), y: H + 20, vy: 0.55 + Math.random() * 0.5 + (now - t0) / DUR * 1.2 });
  }
  function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  cv.addEventListener('pointerdown', ev => {
    const b = cv.getBoundingClientRect(), px = (ev.clientX - b.left) * W / b.width, py = (ev.clientY - b.top) * H / b.height;
    for (let k = objs.length - 1; k >= 0; k--) {
      const o = objs[k];
      if (px >= o.x - 6 && px <= o.x + o.w + 6 && py >= o.y - 6 && py <= o.y + o.h + 6) {
        objs.splice(k, 1);
        for (let n = 0; n < 14; n++) burst.push({ x: o.x + o.w / 2, y: o.y + o.h / 2, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, l: 1, c: o.auto ? '#00ff9c' : '#ff3b5c' });
        if (o.auto) { score += 10; tom(660 + Math.random() * 200, 0.1); } else { score = Math.max(0, score - 5); foco--; tom(180, 0.2); }
        break;
      }
    }
  });
  function frame(now) {
    if (!vivo) return;
    if (!document.body.contains(cv)) { vivo = false; return; }
    const el = now - t0, rate = Math.max(420, 1000 - el / DUR * 560);
    if (now - lastSpawn > rate) { spawn(now); lastSpawn = now; }
    c.clearRect(0, 0, W, H);
    // zona dos agentes no topo
    const zg = c.createLinearGradient(0, 0, 0, 70); zg.addColorStop(0, 'rgba(255,59,92,.35)'); zg.addColorStop(1, 'rgba(255,59,92,0)');
    c.fillStyle = zg; c.fillRect(0, 0, W, 70);
    c.font = '700 11px Orbitron, sans-serif'; c.fillStyle = '#ff8aa0'; c.fillText('AGENTS ▲', 10, 18);
    c.font = '600 15px "Exo 2", sans-serif'; c.textBaseline = 'middle';
    for (let k = objs.length - 1; k >= 0; k--) {
      const o = objs[k]; o.y -= o.vy * 2;
      const j = o.auto ? (Math.random() < 0.15 ? (Math.random() - 0.5) * 4 : 0) : 0;
      rr(o.x + j, o.y, o.w, o.h, 17);
      c.fillStyle = o.auto ? 'rgba(255,59,92,.22)' : 'rgba(0,255,156,.16)'; c.fill();
      c.strokeStyle = o.auto ? '#ff3b5c' : '#00ff9c'; c.lineWidth = 1.5; c.shadowColor = c.strokeStyle; c.shadowBlur = 10; c.stroke(); c.shadowBlur = 0;
      c.fillStyle = '#fff'; c.fillText(o.txt, o.x + 13 + j, o.y + o.h / 2);
      if (o.y + o.h < 0) { objs.splice(k, 1); if (o.auto) { foco--; tom(140, 0.25); } else score += 3; }
    }
    for (let k = burst.length - 1; k >= 0; k--) { const p = burst[k]; p.x += p.vx; p.y += p.vy; p.l -= 0.03; if (p.l <= 0) { burst.splice(k, 1); continue; } c.globalAlpha = p.l; c.fillStyle = p.c; c.fillRect(p.x, p.y, 3, 3); c.globalAlpha = 1; }
    const rest = Math.max(0, Math.ceil((DUR - el) / 1000));
    P.querySelector('[data-placar]').textContent = `${score} ${t.pontos} · ${t.foco} ${'◆'.repeat(Math.max(0, foco))} · ${rest}s`;
    if (foco <= 0 || el >= DUR) { vivo = false; G.fim(Math.max(5, score / 2 | 0), `${score} ${t.pontos}`); return; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function neuro(G) {
  const P = G.palco, t = G.t;
  P.append(topo(G, t.g3));
  const msg = $(`<p class="sec-s" style="text-align:center"></p>`); P.append(msg);
  const grid = $(`<div class="neuro"></div>`); P.append(grid);
  const FREQ = [262, 294, 330, 392, 440, 523, 587, 659, 784];
  const bs = FREQ.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'neurônio ' + (i + 1)); grid.append(b); return b; });
  const go = $(`<div class="row"><button type="button" class="btn gold">${esc(t.iniciar)}</button></div>`); P.append(go);
  let seq = [], pos = 0, aceita = false, rodada = 0;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function mostra() {
    aceita = false; msg.textContent = t.observe;
    const sp = Math.max(260, 560 - rodada * 25);
    await sleep(500);
    for (const k of seq) { if (!document.body.contains(grid)) return; bs[k].classList.add('lit'); tom(FREQ[k], sp / 1000); await sleep(sp); bs[k].classList.remove('lit'); await sleep(110); }
    pos = 0; aceita = true; msg.textContent = `${t.suaVez} · ${t.rodada} ${rodada}`;
  }
  function prox() { rodada++; seq.push(Math.random() * 9 | 0); P.querySelector('[data-placar]').textContent = `${t.g3} · ${t.rodada} ${rodada}`; mostra(); }
  bs.forEach((b, k) => b.onclick = async () => {
    if (!aceita) return;
    b.classList.add('lit'); tom(FREQ[k], 0.18); setTimeout(() => b.classList.remove('lit'), 180);
    if (k !== seq[pos]) {
      aceita = false; b.classList.add('bad'); tom(150, 0.4); await sleep(600); b.classList.remove('bad');
      G.fim(Math.max(5, (rodada - 1) * 8), `${t.rodada} ${rodada - 1}`); return;
    }
    pos++;
    if (pos === seq.length) { aceita = false; grid.style.filter = `drop-shadow(0 0 ${4 + rodada * 2}px #5ef7ff)`; await sleep(450); prox(); }
  });
  go.querySelector('button').onclick = () => { go.remove(); prox(); };
}

function fenda(G) {
  const P = G.palco, t = G.t;
  P.append(topo(G, t.g4));
  P.append($(`<p class="sec-s">${esc(t.fDica)}</p>`));
  const cv = document.createElement('canvas'); P.append(cv);
  const W = 640, H = 400; const c = canvasFit(cv, W, H);
  const ctl = $(`<div class="fenda-ctl"><button type="button" class="btn gold" data-f>${esc(t.fDisparar)}</button><button type="button" class="btn ghost toggle" data-d aria-pressed="false">${esc(t.fDetector)}: ${esc(t.fDes)}</button><button type="button" class="btn ghost" data-l>${esc(t.fLimpar)}</button></div>`);
  P.append(ctl);
  const perg = document.createElement('div'); P.append(perg);
  let det = false, hits = [], hist = new Array(80).fill(0), voo = [], disparando = 0, n = { off: 0, on: 0 }, perguntou = false, vivo = true;
  const SX = 250, TX = 590, CY = H / 2 - 20, GAP = 46;
  const I = y => { const u = y / 34; const s = u === 0 ? 1 : Math.sin(u * 1.15) / (u * 1.15); return Math.pow(Math.cos(u * 3.1), 2) * s * s; };
  function amostra() {
    if (!det) { for (;;) { const y = (Math.random() - 0.5) * 300; if (Math.random() < I(y)) return y; } }
    const c0 = Math.random() < 0.5 ? -GAP / 2 : GAP / 2;
    let g = 0; for (let k = 0; k < 4; k++) g += Math.random(); g = (g - 2) / 2;
    return c0 * 1.8 + g * 58;
  }
  ctl.querySelector('[data-f]').onclick = () => { disparando += 160; };
  ctl.querySelector('[data-d]').onclick = (e) => { det = !det; e.currentTarget.setAttribute('aria-pressed', det); e.currentTarget.textContent = `${t.fDetector}: ${det ? t.fLig : t.fDes}`; limpar(); };
  ctl.querySelector('[data-l]').onclick = limpar;
  function limpar() { hits = []; hist.fill(0); voo = []; }
  function pergunta() {
    perguntou = true;
    const ops = shuffle(t.fOps.map((o, k) => k));
    perg.innerHTML = `<div class="card"><p class="quiz-q">${esc(t.fPerg)}</p><div class="quiz-ops">${ops.map(k => `<button type="button" class="btn ghost" data-k="${k}">${esc(t.fOps[k])}</button>`).join('')}</div><p class="explica" hidden></p></div>`;
    perg.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const certo = b.dataset.k === '0';
      perg.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; if (x.dataset.k === '0') x.classList.add('ok'); });
      if (!certo) b.classList.add('nok');
      const e = perg.querySelector('.explica'); e.textContent = t.fOk; e.hidden = false;
      G.voz.clip(certo ? 'ui-acerto' : 'ui-erro', '');
      setTimeout(() => G.fim(certo ? 40 : 15, certo ? '✓' : '✗'), 2600);
    });
    perg.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function frame() {
    if (!vivo || !document.body.contains(cv)) { vivo = false; return; }
    for (let k = 0; k < 3 && disparando > 0; k++, disparando--) voo.push({ x: 30, y: CY + (Math.random() - 0.5) * 6, ty: amostra(), slit: Math.random() < 0.5 ? -1 : 1 });
    c.fillStyle = 'rgba(1,8,10,1)'; c.fillRect(0, 0, W, H);
    // emissor
    c.fillStyle = '#ffd27a'; c.shadowColor = '#ffd27a'; c.shadowBlur = 16; c.beginPath(); c.arc(30, CY, 9, 0, 7); c.fill(); c.shadowBlur = 0;
    // barreira
    c.fillStyle = '#2a4b52'; c.fillRect(SX - 4, 10, 8, CY - GAP / 2 - 8 - 10); c.fillRect(SX - 4, CY - GAP / 2 + 8, 8, GAP - 16); c.fillRect(SX - 4, CY + GAP / 2 + 8, 8, H - 70 - (CY + GAP / 2 + 8));
    if (det) { c.strokeStyle = '#ff3b5c'; c.lineWidth = 2; c.shadowColor = '#ff3b5c'; c.shadowBlur = 12; c.strokeRect(SX + 8, CY - GAP / 2 - 12, 22, GAP + 24); c.shadowBlur = 0; c.fillStyle = '#ff8aa0'; c.font = '700 10px Orbitron'; c.fillText('DETECTOR', SX + 6, CY - GAP / 2 - 18); }
    // tela
    c.fillStyle = 'rgba(94,247,255,.15)'; c.fillRect(TX, 10, 6, H - 80);
    for (let k = voo.length - 1; k >= 0; k--) {
      const p = voo[k];
      if (p.x < SX) { p.x += 9; p.y += ((CY + p.slit * GAP / 2) - p.y) * 0.08; }
      else { p.x += 11; const ty = CY + p.ty; p.y += (ty - p.y) * 0.25; }
      c.fillStyle = '#5ef7ff'; c.fillRect(p.x, p.y, 3, 3);
      if (p.x >= TX) {
        voo.splice(k, 1); const y = CY + p.ty;
        if (y > 10 && y < H - 70) { hits.push(y); const b = Math.floor((y - 10) / ((H - 80) / hist.length)); if (b >= 0 && b < hist.length) hist[b]++; }
        if (det) n.on++; else n.off++;
      }
    }
    c.fillStyle = 'rgba(0,255,156,.9)'; for (const y of hits) c.fillRect(TX + 8 + Math.random() * 16, y, 2, 2);
    // histograma
    const mx = Math.max(4, ...hist), bh = (H - 80) / hist.length;
    c.fillStyle = det ? 'rgba(255,59,92,.6)' : 'rgba(94,247,255,.6)';
    for (let k = 0; k < hist.length; k++) { const w = hist[k] / mx * 70; c.fillRect(W - 2 - w, 10 + k * bh, w, bh - 1); }
    c.fillStyle = '#86aea6'; c.font = '12px "Exo 2"'; c.fillText(`${t.fDetector} ${t.fDes}: ${n.off}   ·   ${t.fDetector} ${t.fLig}: ${n.on}`, 14, H - 40);
    c.fillStyle = det ? '#ff8aa0' : '#5ef7ff'; c.font = '700 13px Orbitron'; c.fillText(det ? 'Σ |ψ₁|² + |ψ₂|²' : '|ψ₁ + ψ₂|²', 14, H - 18);
    P.querySelector('[data-placar]').textContent = `${t.g4} · ${n.off + n.on}`;
    if (!perguntou && n.off >= 120 && n.on >= 120) pergunta();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
