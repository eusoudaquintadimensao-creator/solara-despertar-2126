// Gera os PDFs do livro (A5) a partir de content/livro/<lang>.md + capas PNG.
// Uso: PWCORE=... node tools/livro/pdf.mjs <dir-capas> <dir-saida>
import fs from 'fs';
import { execFileSync } from 'child_process';
const { chromium } = await import(process.env.PWCORE + '/index.mjs');
const [capas, out] = process.argv.slice(2);
const R = new URL('../../', import.meta.url).pathname;
const NOMES = { pt: 'a-matrix-da-vida-real-pt', en: 'the-matrix-of-real-life-en', es: 'la-matrix-de-la-vida-real-es' };
const TX = {
  pt: { sum: 'Sumário', cap: 'Capítulo', pr: 'Prática', col: 'Texto original de Solara para o Projeto Maestria Adelino. Primeira edição digital, 2026. Distribuição gratuita.', av: 'Matrix é uma marca registrada da Warner Bros.; este livro é uma obra independente de comentário e não é afiliado aos filmes. Conteúdo educativo: não substitui acompanhamento médico ou psicológico. Ao longo do livro, ciência e metáfora são separadas com clareza.', app: 'Leia, ouça o audiolivro e converse com a Solara em', fim: 'Fim da transmissão. O caminho continua com você.' },
  en: { sum: 'Contents', cap: 'Chapter', pr: 'Practice', col: 'Original text by Solara for Projeto Maestria Adelino. First digital edition, 2026. Free distribution.', av: 'The Matrix is a registered trademark of Warner Bros.; this book is an independent work of commentary and is not affiliated with the films. Educational content: it does not replace medical or psychological care. Throughout the book, science and metaphor are clearly separated.', app: 'Read, listen to the audiobook and talk with Solara at', fim: 'End of transmission. The path continues with you.' },
  es: { sum: 'Índice', cap: 'Capítulo', pr: 'Práctica', col: 'Texto original de Solara para el Projeto Maestria Adelino. Primera edición digital, 2026. Distribución gratuita.', av: 'Matrix es una marca registrada de Warner Bros.; este libro es una obra independiente de comentario y no está afiliado a las películas. Contenido educativo: no sustituye la atención médica o psicológica. A lo largo del libro, ciencia y metáfora se separan con claridad.', app: 'Lee, escucha el audiolibro y conversa con Solara en', fim: 'Fin de la transmisión. El camino continúa contigo.' },
};
const URL_APP = 'solara-despertar-2126.mestresolar.workers.dev';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function ler(l) {
  let s = fs.readFileSync(R + `content/livro/${l}.md`, 'utf8'); const meta = {};
  const m = s.match(/^---\n([\s\S]*?)\n---\n/); if (m) { m[1].split('\n').forEach(x => { const i = x.indexOf(':'); meta[x.slice(0, i).trim()] = x.slice(i + 1).trim(); }); s = s.slice(m[0].length); }
  const caps = [];
  for (const raw of s.split(/\n\s*\n/)) { const b = raw.trim(); if (!b) continue;
    if (b.startsWith('# ')) caps.push({ n: caps.length + 1, t: b.slice(2).trim(), bl: [] });
    else if (b.startsWith('## ')) caps.at(-1).bl.push(['h', b.slice(3).trim()]);
    else if (b.startsWith('> ')) caps.at(-1).bl.push(['pr', b.slice(2).trim()]);
    else caps.at(-1).bl.push(['p', b]); }
  return { meta, caps };
}
export { ler, NOMES, TX };
const CSS = `
@page{size:148mm 210mm;margin:18mm 16mm 20mm 16mm}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10.4pt/1.62 'Literata','Source Serif Pro',serif;color:#14232a;hyphens:auto;text-align:justify}
.pg{break-after:page}
.titulo{height:170mm;display:flex;flex-direction:column;justify-content:center;text-align:center}
.titulo .k{font:600 8pt 'Rajdhani',sans-serif;letter-spacing:.4em;color:#0a8f9c;text-transform:uppercase}
.titulo h1{font:900 25pt/1.1 'Orbitron',sans-serif;color:#03222a;text-transform:uppercase;margin:8mm 0 4mm}
.titulo .s{font:700 12pt 'Exo 2',sans-serif;color:#b37a12;letter-spacing:.12em;text-transform:uppercase}
.titulo .l{font-style:italic;color:#35545c;margin:6mm 8mm 0;text-align:center}
.titulo .a{margin-top:16mm;font:600 9pt 'Rajdhani',sans-serif;letter-spacing:.3em;color:#0a8f9c;text-transform:uppercase}
.linha{width:30mm;height:1.2pt;background:linear-gradient(90deg,transparent,#0fc7d6,transparent);margin:6mm auto}
.colofao{height:170mm;display:flex;flex-direction:column;justify-content:flex-end;font-size:8.2pt;color:#4a6168;text-align:left}
.colofao p{margin:0 0 3mm}
h2.sum{font:800 15pt 'Orbitron',sans-serif;color:#03222a;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8mm}
ol.toc{list-style:none;padding:0;margin:0}
ol.toc li{display:flex;gap:4mm;align-items:baseline;padding:2.4mm 0;border-bottom:.5pt dashed #9cc9cf}
ol.toc .n{font:700 9pt 'Orbitron',sans-serif;color:#0a8f9c;min-width:8mm}
ol.toc a{color:#14232a;text-decoration:none;font-size:10.5pt}
.cap{break-before:page}
.abre{margin:0 -16mm 9mm;padding:13mm 16mm 10mm;background:linear-gradient(160deg,#01080a 0%,#04252c 60%,#073c45 100%);color:#eaffff;position:relative;overflow:hidden}
.abre:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 3px,rgba(0,0,0,.18) 3px 4px)}
.abre .n{font:600 8pt 'Rajdhani',sans-serif;letter-spacing:.42em;color:#5ef7ff;text-transform:uppercase}
.abre .big{position:absolute;right:10mm;top:6mm;font:900 54pt 'Orbitron',sans-serif;color:rgba(94,247,255,.16)}
.abre h2{font:800 17pt/1.2 'Orbitron',sans-serif;margin:3mm 0 0;text-transform:uppercase;text-shadow:0 0 8px rgba(94,247,255,.5);position:relative;z-index:1}
.cap > p{margin:0 0 2.6mm;text-indent:5mm;orphans:3;widows:3}
.cap > p.first{text-indent:0}
.cap > p.first::first-letter{float:left;font:800 30pt/0.9 'Orbitron',sans-serif;color:#0a8f9c;margin:1mm 2mm 0 0}
.cap h3{font:700 11pt 'Exo 2',sans-serif;color:#0a6f7a;letter-spacing:.04em;margin:6mm 0 2.5mm;text-align:left;break-after:avoid}
.pr{break-inside:avoid;margin:5mm 0;padding:3.5mm 4.5mm;border:1pt solid #13b5a3;border-left:3.5pt solid #00c97a;border-radius:2.5mm;background:#effbf7}
.pr b{display:block;font:700 7.8pt 'Rajdhani',sans-serif;letter-spacing:.3em;color:#00936a;text-transform:uppercase;margin-bottom:1mm}
.pr p{margin:0;text-align:left}
.fim{height:160mm;display:flex;flex-direction:column;justify-content:center;text-align:center}
.fim p{font:italic 11pt 'Literata',serif;color:#35545c;text-align:center}
.fim .u{font:600 9pt 'Rajdhani',sans-serif;letter-spacing:.12em;color:#0a8f9c}
`;
function corpoHTML(l) {
  const { meta, caps } = ler(l), T = TX[l];
  const toc = caps.map(c => `<li><span class="n">${String(c.n).padStart(2, '0')}</span><a href="#c${c.n}">${esc(c.t)}</a></li>`).join('');
  const chs = caps.map(c => { let first = true;
    const body = c.bl.map(([tp, tx]) => { if (tp === 'h') return `<h3>${esc(tx)}</h3>`; if (tp === 'pr') { const m = tx.match(/^([^:]{3,22}):\s*/); return `<div class="pr"><b>${esc(m ? m[1] : T.pr)}</b><p>${esc(m ? tx.slice(m[0].length) : tx)}</p></div>`; }
      const cls = first ? ' class="first"' : ''; first = false; return `<p${cls}>${esc(tx)}</p>`; }).join('');
    return `<section class="cap" id="c${c.n}"><div class="abre"><span class="big">${String(c.n).padStart(2, '0')}</span><span class="n">${T.cap} ${c.n}</span><h2>${esc(c.t)}</h2></div>${body}</section>`; }).join('');
  return `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><title>${esc(meta.titulo)}</title><style>${CSS}</style></head><body>
  <div class="pg titulo"><p class="k">Solara · 2126</p><h1>${esc(meta.titulo)}</h1><p class="s">${esc(meta.subtitulo)}</p><div class="linha"></div><p class="l">${esc(meta.linha)}</p><p class="a">${esc(meta.autor)}</p></div>
  <div class="pg colofao"><p><b>${esc(meta.titulo)} · ${esc(meta.subtitulo)}</b></p><p>${T.col}</p><p>${T.av}</p><p>${T.app} ${URL_APP}</p><p>© 2026 Projeto Maestria Adelino</p></div>
  <div class="pg"><h2 class="sum">${T.sum}</h2><ol class="toc">${toc}</ol></div>
  ${chs}
  <section class="cap fim"><div class="linha"></div><p>${T.fim}</p><p class="u">${URL_APP}</p><div class="linha"></div></section>
  </body></html>`;
}
if (out) {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage();
  const tmp = '/var/tmp/livro-build';
  for (const l of ['pt', 'en', 'es']) {
    const { meta } = ler(l);
    const capa = 'data:image/jpeg;base64,' + fs.readFileSync(`${capas}/capa-${l}.jpg`).toString('base64');
    await p.setContent(`<!doctype html><html><head><style>@page{size:148mm 210mm;margin:0}html,body{margin:0}img{display:block;width:148mm;height:210mm;object-fit:cover}</style></head><body><img src="${capa}"></body></html>`, { waitUntil: 'load' });
    await p.pdf({ path: `${tmp}/capa-${l}.pdf`, preferCSSPageSize: true, printBackground: true });
    await p.setContent(corpoHTML(l), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: `${tmp}/corpo-${l}.pdf`, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="width:100%;font:7pt 'Rajdhani',sans-serif;letter-spacing:.2em;color:#5f8c93;text-align:center;text-transform:uppercase">${esc(meta.titulo)} · <span class="pageNumber"></span></div>` });
    const dest = `${out}/${NOMES[l]}.pdf`;
    execFileSync('pdfunite', [`${tmp}/capa-${l}.pdf`, `${tmp}/corpo-${l}.pdf`, dest]);
    console.log('pdf', l, dest, (fs.statSync(dest).size / 1e6).toFixed(2) + ' MB');
  }
  await b.close();
}
