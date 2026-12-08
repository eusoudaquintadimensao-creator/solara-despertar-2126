// Solara Despertar 2126 · Arte dos Animais de Poder gerada no próprio aparelho (funciona offline):
// certificado PNG 1080×1350, papel de parede 1080×1920 e PDF pessoal "Meu Animal de Poder" (páginas desenhadas em canvas + PDF mínimo com JPEG).
const DISP = 'Orbitron, sans-serif', BODY = '"Exo 2", sans-serif';
export async function fontes() { try { await Promise.all([document.fonts.load('800 40px Orbitron'), document.fonts.load('400 30px "Exo 2"'), document.fonts.load('italic 400 30px "Exo 2"')]); } catch (e) {} }
export function carregaImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('img ' + src)); i.src = src; }); }

function rnd(seed) { let s = (seed >>> 0) || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function fundo(x, W, H, seed, cor) {
  const g = x.createRadialGradient(W / 2, H * 0.32, 10, W / 2, H * 0.4, H * 0.9);
  g.addColorStop(0, '#16224a'); g.addColorStop(0.45, '#070d22'); g.addColorStop(1, '#02030a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const n1 = x.createRadialGradient(W * 0.1, H * 0.85, 0, W * 0.1, H * 0.85, W * 0.7); n1.addColorStop(0, 'rgba(110,40,170,.35)'); n1.addColorStop(1, 'rgba(110,40,170,0)');
  x.fillStyle = n1; x.fillRect(0, 0, W, H);
  const n2 = x.createRadialGradient(W * 0.95, H * 0.15, 0, W * 0.95, H * 0.15, W * 0.6); n2.addColorStop(0, 'rgba(0,160,190,.28)'); n2.addColorStop(1, 'rgba(0,160,190,0)');
  x.fillStyle = n2; x.fillRect(0, 0, W, H);
  const r = rnd(seed);
  for (let i = 0; i < 520; i++) { const a = r(); x.fillStyle = `rgba(${a < .12 ? '255,220,160' : a < .3 ? '160,210,255' : '235,250,255'},${0.25 + r() * 0.7})`; const s = r() < 0.04 ? 2.4 : r() * 1.5 + 0.3; x.beginPath(); x.arc(r() * W, r() * H, s, 0, 6.283); x.fill(); }
  x.strokeStyle = 'rgba(94,247,255,.05)'; x.lineWidth = 1;
  for (let y = 0; y < H; y += 6) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.strokeStyle = 'rgba(255,210,122,.55)'; x.lineWidth = 3; x.strokeRect(28, 28, W - 56, H - 56);
  x.strokeStyle = 'rgba(94,247,255,.35)'; x.lineWidth = 1.5; x.strokeRect(42, 42, W - 84, H - 84);
  for (const [cx, cy] of [[42, 42], [W - 42, 42], [42, H - 42], [W - 42, H - 42]]) { x.fillStyle = cor; x.beginPath(); x.arc(cx, cy, 6, 0, 6.283); x.fill(); }
}
function orbe(x, img, cx, cy, R, cor) {
  const gl = x.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 1.45); gl.addColorStop(0, 'rgba(255,214,120,.55)'); gl.addColorStop(1, 'rgba(255,214,120,0)');
  x.fillStyle = gl; x.beginPath(); x.arc(cx, cy, R * 1.45, 0, 6.283); x.fill();
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 6.283); x.clip(); x.drawImage(img, cx - R, cy - R, R * 2, R * 2); x.restore();
  x.lineWidth = 6; x.strokeStyle = '#ffd27a'; x.shadowColor = 'rgba(255,210,122,.9)'; x.shadowBlur = 30; x.beginPath(); x.arc(cx, cy, R, 0, 6.283); x.stroke(); x.shadowBlur = 0;
  x.lineWidth = 1.5; x.strokeStyle = 'rgba(94,247,255,.6)';
  for (const k of [1.08, 1.16]) { x.beginPath(); x.arc(cx, cy, R * k, 0, 6.283); x.stroke(); }
  x.setLineDash([4, 10]); x.strokeStyle = cor; x.beginPath(); x.arc(cx, cy, R * 1.25, 0, 6.283); x.stroke(); x.setLineDash([]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.fillStyle = 'rgba(255,210,122,.9)'; x.beginPath(); x.arc(cx + Math.cos(a) * R * 1.16, cy + Math.sin(a) * R * 1.16, 3, 0, 6.283); x.fill(); }
}
function linhas(x, txt, maxW) {
  const out = []; for (const par of String(txt).split('\n')) { let l = ''; for (const w of par.split(/\s+/)) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > maxW && l) { out.push(l); l = w; } else l = t; } out.push(l); } return out;
}
function texto(x, txt, cx, y, font, cor, maxW, lh, align = 'center') { x.font = font; x.fillStyle = cor; x.textAlign = align; const ls = linhas(x, txt, maxW); ls.forEach((l, i) => x.fillText(l, cx, y + i * lh)); return y + ls.length * lh; }
function brilho(x, txt, cx, y, font, cor, blur = 18) { x.font = font; x.textAlign = 'center'; x.fillStyle = cor; x.shadowColor = cor; x.shadowBlur = blur; x.fillText(txt, cx, y); x.shadowBlur = 0; }

// dados: {img, nome, art, epiteto, numero, ordemTxt, dataTxt, q[], s[], cor, T:{kicker, escolhedor, animal, luz, sombra, url, pendente}}
export async function certificado(d, W = 1080, H = 1350) {
  await fontes();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const wall = H / W > 1.6;
  fundo(x, W, H, (d.numero || 7) * 97 + d.nome.length, d.cor);
  x.textBaseline = 'alphabetic';
  brilho(x, d.T.kicker, W / 2, 104, `700 26px ${DISP}`, '#5ef7ff', 10);
  const R = wall ? 380 : 285, cy = wall ? 620 : 440;
  orbe(x, d.img, W / 2, cy, R, d.cor);
  let y = cy + R + (wall ? 150 : 110);
  x.font = `600 24px ${DISP}`; x.fillStyle = 'rgba(234,255,255,.75)'; x.textAlign = 'center'; x.fillText(d.T.animal.toUpperCase(), W / 2, y - 80);
  brilho(x, d.nome.toUpperCase(), W / 2, y, `900 ${d.nome.length > 14 ? 58 : 76}px ${DISP}`, '#ffd27a', 24);
  y = texto(x, d.epiteto, W / 2, y + 52, `italic 400 34px ${BODY}`, '#eaf6ff', W - 200, 42);
  y += 26;
  x.strokeStyle = 'rgba(255,210,122,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - 220, y - 18); x.lineTo(W / 2 + 220, y - 18); x.stroke();
  brilho(x, d.numero ? d.T.escolhedor : d.T.pendente, W / 2, y + 40, `800 ${d.numero ? 46 : 34}px ${DISP}`, '#5ef7ff', 20);
  y = texto(x, [d.ordemTxt, d.dataTxt].filter(Boolean).join(' · '), W / 2, y + 92, `400 28px ${BODY}`, 'rgba(220,247,240,.85)', W - 160, 34);
  if (!wall) {
    y += 28; const colW = (W - 200) / 2;
    for (const [i, [tit, arr, cor]] of [[d.T.luz, d.q, '#ffd27a'], [d.T.sombra, d.s, '#c9a8ff']].entries()) {
      const cx = 100 + colW * i + colW / 2;
      x.font = `700 20px ${DISP}`; x.fillStyle = cor; x.textAlign = 'center'; x.fillText(tit, cx, y);
      arr.slice(0, 3).forEach((t, k) => texto(x, '✦ ' + t, cx, y + 40 + k * 38, `400 25px ${BODY}`, '#eaf6ff', colW - 20, 30));
    }
  } else {
    y += 40; texto(x, d.q.slice(0, 3).join('  ✦  '), W / 2, y, `400 30px ${BODY}`, '#ffd27a', W - 160, 40);
  }
  x.font = `600 22px ${DISP}`; x.fillStyle = 'rgba(94,247,255,.8)'; x.textAlign = 'center'; x.fillText(d.T.url, W / 2, H - 70);
  return c;
}
export const paraBlob = (c, tipo = 'image/png', q) => new Promise(ok => c.toBlob(ok, tipo, q));

// ---------- PDF pessoal ----------
// d: + {essencia, guia, pratica, reflexao, blocos:{...rótulos}, aviso}
export async function pdfPessoal(d) {
  await fontes();
  const W = 1240, H = 1754, M = 110, pages = [];
  const capa = await certificado(d, W, H); pages.push(capa);
  let c, x, y;
  const nova = () => { c = document.createElement('canvas'); c.width = W; c.height = H; x = c.getContext('2d'); fundo(x, W, H, pages.length * 31 + 5, d.cor); y = M + 40;
    x.font = `600 20px ${DISP}`; x.fillStyle = 'rgba(94,247,255,.7)'; x.textAlign = 'left'; x.fillText(`${d.T.kicker}`, M, 92); x.textAlign = 'right'; x.fillText(`${d.nome.toUpperCase()} · ${pages.length + 1}`, W - M, 92); pages.push(c); };
  const cabe = (h) => { if (y + h > H - M) nova(); };
  const titulo = (t, cor = '#ffd27a') => { cabe(90); x.font = `800 30px ${DISP}`; x.fillStyle = cor; x.textAlign = 'left'; x.shadowColor = cor; x.shadowBlur = 12; x.fillText(t.toUpperCase(), M, y + 30); x.shadowBlur = 0; x.fillStyle = cor; x.fillRect(M, y + 46, 120, 3); y += 84; };
  const par = (t, font = `400 30px ${BODY}`, cor = '#e6f6ff', lh = 44, ind = 0) => { x.font = font; for (const l of linhas(x, t, W - 2 * M - ind)) { cabe(lh); x.font = font; x.fillStyle = cor; x.textAlign = 'left'; x.fillText(l, M + ind, y + lh * 0.75); y += lh; } y += 14; };
  const lista = (arr, cor) => arr.forEach(t => { cabe(44); x.fillStyle = cor; x.font = `700 28px ${BODY}`; x.textAlign = 'left'; x.fillText('✦', M, y + 33); par(t, `400 30px ${BODY}`, '#e6f6ff', 42, 44); y -= 8; });
  nova();
  const B = d.blocos;
  titulo(B.essencia); par(d.essencia, `italic 400 32px ${BODY}`, '#ffffff', 46); y += 10;
  titulo(B.luz); lista(d.q, '#ffd27a'); y += 16;
  titulo(B.sombra, '#c9a8ff'); lista(d.s, '#c9a8ff'); y += 16;
  titulo(B.guia, '#5ef7ff'); par(d.guia); y += 10;
  titulo(B.pratica, '#00ff9c'); par(d.pratica); y += 10;
  titulo(B.reflexao, '#ff9ab8'); par('“' + d.reflexao + '”', `italic 400 32px ${BODY}`, '#ffffff', 46);
  for (let i = 0; i < 5; i++) { cabe(56); x.strokeStyle = 'rgba(234,246,255,.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(M, y + 46); x.lineTo(W - M, y + 46); x.stroke(); y += 56; }
  y += 24; titulo(B.registro, '#5ef7ff'); par(d.registroTxt); par(d.aviso, `400 24px ${BODY}`, 'rgba(220,247,240,.7)', 34);
  const jpgs = [];
  for (const p of pages) jpgs.push(new Uint8Array(await (await paraBlob(p, 'image/jpeg', 0.86)).arrayBuffer()));
  return montaPDF(jpgs, W, H, d.titulo);
}

// PDF 1.4 mínimo: uma imagem JPEG (DCTDecode) por página A4
export function montaPDF(jpgs, iw, ih, titulo = 'Solara') {
  const enc = new TextEncoder(), partes = [], offs = []; let pos = 0;
  const push = (b) => { const u = typeof b === 'string' ? enc.encode(b) : b; partes.push(u); pos += u.length; };
  const obj = (n, corpo) => { offs[n] = pos; push(`${n} 0 obj\n`); for (const c of [].concat(corpo)) push(c); push('\nendobj\n'); };
  const PW = 595.28, PH = 841.89, n = jpgs.length;
  const pdfStr = (s) => '(' + String(s).replace(/[^\x20-\x7e]/g, ch => ({ 'á': 'a', 'à': 'a', 'ã': 'a', 'â': 'a', 'é': 'e', 'ê': 'e', 'í': 'i', 'ó': 'o', 'õ': 'o', 'ô': 'o', 'ú': 'u', 'ç': 'c', 'ñ': 'n', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ç': 'C', 'º': 'o' }[ch] || '')).replace(/[()\\]/g, '\\$&') + ')';
  push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${jpgs.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`);
  obj(3, `<< /Title ${pdfStr(titulo)} /Producer (Solara Despertar 2126) /Creator (solara-despertar-2126.mestresolar.workers.dev) >>`);
  jpgs.forEach((j, i) => {
    const p = 4 + i * 3, im = p + 1, ct = p + 2, cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
    obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`);
    obj(im, [`<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`, j, '\nendstream']);
    obj(ct, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  });
  const total = 4 + n * 3, xref = pos;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(partes, { type: 'application/pdf' });
}
