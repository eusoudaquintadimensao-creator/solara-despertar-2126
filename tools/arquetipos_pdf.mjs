// Gera "O Livro dos Arquétipos" (pt/en/es, A5): guia completo + os 30 Animais de Poder com imagem, qualidades e sombras.
// Uso: PWCORE=<playwright-core> node tools/arquetipos_pdf.mjs <dir-imagens-jpg> <dir-saida>
import fs from 'fs';
import { execFileSync } from 'child_process';
const { chromium } = await import(process.env.PWCORE + '/index.mjs');
const [imgs, out] = process.argv.slice(2);
const R = new URL('../', import.meta.url).pathname;
const NOMES = { pt: 'o-livro-dos-arquetipos-pt', en: 'the-book-of-archetypes-en', es: 'el-libro-de-los-arquetipos-es' };
const URL_APP = 'solara-despertar-2126.mestresolar.workers.dev';
const TX = {
  pt: { sum: 'Sumário', p1: 'Parte I · O Guia dos Arquétipos', p2: 'Parte II · Os 30 Animais de Poder', p2s: 'Leia cada animal com calma. Note qual deles faz o seu coração reconhecer algo antigo.', ess: 'Essência', luz: 'Qualidades · a luz', som: 'Sombras · o desafio', g: 'Como protege e guia', pr: 'Prática', r: 'Pergunta de reflexão', mit: 'Arquétipo mítico', le: 'Leituras para aprofundar', col: 'Texto original de Solara para o Projeto Maestria Adelino. Primeira edição digital, 2026. Distribuição gratuita. Imagens simbólicas criadas para o Arquivo Primordial.', app: 'Escolha o seu animal de poder, ouça a Solara e receba o seu certificado em', eras: 'Criado para atravessar as eras.' },
  en: { sum: 'Contents', p1: 'Part I · The Guide to Archetypes', p2: 'Part II · The 30 Power Animals', p2s: 'Read each animal slowly. Notice which one makes your heart recognize something ancient.', ess: 'Essence', luz: 'Qualities · the light', som: 'Shadows · the challenge', g: 'How it protects and guides', pr: 'Practice', r: 'Reflection question', mit: 'Mythic archetype', le: 'Further reading', col: 'Original text by Solara for Projeto Maestria Adelino. First digital edition, 2026. Free distribution. Symbolic images created for the Primordial Archive.', app: 'Choose your power animal, listen to Solara and receive your certificate at', eras: 'Built to cross the ages.' },
  es: { sum: 'Índice', p1: 'Parte I · La Guía de los Arquetipos', p2: 'Parte II · Los 30 Animales de Poder', p2s: 'Lee cada animal con calma. Observa cuál hace que tu corazón reconozca algo antiguo.', ess: 'Esencia', luz: 'Cualidades · la luz', som: 'Sombras · el desafío', g: 'Cómo protege y guía', pr: 'Práctica', r: 'Pregunta de reflexión', mit: 'Arquetipo mítico', le: 'Lecturas para profundizar', col: 'Texto original de Solara para el Projeto Maestria Adelino. Primera edición digital, 2026. Distribución gratuita. Imágenes simbólicas creadas para el Archivo Primordial.', app: 'Elige tu animal de poder, escucha a Solara y recibe tu certificado en', eras: 'Creado para atravesar las eras.' },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const animais = ['01', '02', '03'].flatMap(n => JSON.parse(fs.readFileSync(R + `content/arquetipos/${n}.json`, 'utf8')));
const img = id => 'data:image/jpeg;base64,' + fs.readFileSync(`${imgs}/${id}.jpg`).toString('base64');
const CSS = `
@page{size:148mm 210mm;margin:16mm 15mm 18mm 15mm}
body.nu{}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10.2pt/1.6 'Literata',serif;color:#1b1a26;hyphens:auto;text-align:justify}
.pg{break-after:page}
.capa{height:210mm;width:148mm;background:radial-gradient(circle at 50% 38%,#2a2150 0%,#0b0a1c 55%,#030209 100%);color:#fff6dc;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 14mm;position:relative;overflow:hidden}
.mos{display:grid;grid-template-columns:repeat(6,1fr);gap:1.6mm;width:112mm;margin-bottom:9mm}
.mos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:50%;border:.5pt solid rgba(255,214,120,.55);box-shadow:0 0 4mm rgba(255,200,90,.25)}
.capa .k{font:600 7.5pt 'Rajdhani',sans-serif;letter-spacing:.45em;color:#ffd77a;text-transform:uppercase}
.capa h1{font:600 27pt/1.05 'Cormorant Garamond',serif;margin:4mm 0 2mm;letter-spacing:.02em;color:#fff2c8}
.capa .s{font:600 9.5pt 'Cormorant SC',serif;letter-spacing:.18em;color:#d9c79a}
.capa .l{font:italic 10pt 'Cormorant Garamond',serif;color:#cfc6e8;margin-top:5mm;max-width:100mm}
.capa .a{position:absolute;bottom:12mm;font:600 7.5pt 'Rajdhani',sans-serif;letter-spacing:.3em;color:#ffd77a;text-transform:uppercase}
.linha{width:30mm;height:1pt;background:linear-gradient(90deg,transparent,#c9a24a,transparent);margin:5mm auto}
.colofao{height:172mm;display:flex;flex-direction:column;justify-content:flex-end;font-size:8pt;color:#55536a;text-align:left}
.colofao p{margin:0 0 3mm}
h2.sum{font:600 20pt 'Cormorant Garamond',serif;color:#2a2150;margin:0 0 6mm}
ol.toc{list-style:none;padding:0;margin:0;columns:1}
ol.toc li{display:flex;gap:3mm;align-items:baseline;padding:1.2mm 0;border-bottom:.4pt dotted #c9b98a;font-size:9.4pt}
ol.toc li.p{border:0;font:700 8pt 'Rajdhani',sans-serif;letter-spacing:.25em;text-transform:uppercase;color:#a07a22;padding-top:4mm}
ol.toc a{color:#1b1a26;text-decoration:none}ol.toc .n{color:#a07a22;font:600 8pt 'Rajdhani',sans-serif;min-width:6mm}
.parte{height:172mm;display:flex;flex-direction:column;justify-content:center;text-align:center;break-before:page}
.parte h2{font:600 23pt/1.15 'Cormorant Garamond',serif;color:#2a2150;margin:0}
.parte p{text-align:center;font-style:italic;color:#55536a;margin:4mm 12mm 0}
.intro{font:italic 11pt/1.6 'Cormorant Garamond',serif;color:#3a3756;margin:0 0 4mm}
.aviso{font-size:8.6pt;color:#55536a;border:.6pt solid #d8c48f;background:#fbf6e6;border-radius:2mm;padding:3mm 4mm;margin:4mm 0;text-align:left}
.sec{break-before:page}
.sec h3{font:600 17pt/1.15 'Cormorant Garamond',serif;color:#2a2150;margin:0 0 4mm;padding-bottom:2mm;border-bottom:.8pt solid #d8c48f}
.sec h3 .n{display:block;font:600 7.5pt 'Rajdhani',sans-serif;letter-spacing:.35em;color:#a07a22;text-transform:uppercase;margin-bottom:1mm}
.sec p{margin:0 0 2.6mm;orphans:3;widows:3}
.an{width:148mm;height:210mm;overflow:hidden;break-after:page;position:relative}
.an > *:not(.ft){margin-left:14mm!important;margin-right:14mm!important}
.an .rod{position:absolute;bottom:6mm;left:0;right:0;text-align:center;font:600 6.5pt 'Rajdhani',sans-serif;letter-spacing:.25em;color:#9a8a5a;text-transform:uppercase;margin:0!important}
.an .ft{margin:0 0 4.5mm;height:84mm;position:relative;overflow:hidden;background:#05040c}
.an .ft img{width:100%;height:100%;object-fit:cover;object-position:center 40%}
.an .ft:after{content:"";position:absolute;inset:auto 0 0 0;height:22mm;background:linear-gradient(transparent,rgba(5,4,12,.85))}
.an .ft .num{position:absolute;left:15mm;bottom:4mm;z-index:1;font:600 7.5pt 'Rajdhani',sans-serif;letter-spacing:.35em;color:#ffd77a;text-transform:uppercase}
.an h4{font:600 21pt/1 'Cormorant Garamond',serif;margin:0;color:#1d1840}
.an .ep{font:600 9pt 'Cormorant SC',serif;letter-spacing:.14em;color:#a07a22;margin:1mm 0 3mm}
.an .es{margin:0 0 3mm;font-size:9.6pt}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin:0 0 3mm}
.cols div{border-radius:2mm;padding:2.4mm 3mm;font-size:8.5pt;line-height:1.4;text-align:left}
.cols .l{background:#fbf5e2;border:.5pt solid #e3cd8e}.cols .s{background:#efedf6;border:.5pt solid #c9c3e0}
.cols b,.bx b{display:block;font:700 6.8pt 'Rajdhani',sans-serif;letter-spacing:.22em;text-transform:uppercase;margin-bottom:1mm}
.cols .l b{color:#99701a}.cols .s b{color:#4b4380}
.cols ul{margin:0;padding-left:3.5mm}.cols li{margin:0 0 .6mm}
.bx{font-size:8.9pt;line-height:1.45;margin:0 0 2.4mm;text-align:left}
.bx b{color:#a07a22}
.bx.r{font-style:italic;color:#2a2150;border-left:2pt solid #c9a24a;padding-left:3mm}
.mt{display:inline-block;font:700 6.5pt 'Rajdhani',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#7a4fc0;border:.5pt solid #b9a2e6;border-radius:9pt;padding:.3mm 2mm;margin-left:2mm;vertical-align:middle}
.le{break-before:page}.le h3{font:600 17pt 'Cormorant Garamond',serif;color:#2a2150}.le li{margin:0 0 2mm;text-align:left}
.fim{height:150mm;display:flex;flex-direction:column;justify-content:center;text-align:center}
.fim p{font:italic 11.5pt/1.6 'Cormorant Garamond',serif;color:#3a3756;text-align:center}
.fim .u{font:600 8.5pt 'Rajdhani',sans-serif;letter-spacing:.12em;color:#a07a22;font-style:normal}
`;
function html(l) {
  const g = JSON.parse(fs.readFileSync(R + `content/arquetipos-guia-${l}.json`, 'utf8')), T = TX[l];
  const toc = `<li class="p">${esc(T.p1)}</li>` + g.secoes.map((s, i) => `<li><span class="n">${i + 1}</span><a>${esc(s.t)}</a></li>`).join('')
    + `<li class="p">${esc(T.p2)}</li>` + animais.map((a, i) => `<li><span class="n">${i + 1}</span><a>${esc(a[l].n)} · <i>${esc(a[l].e)}</i></a></li>`).join('')
    + `<li class="p"><a>${esc(T.le)}</a></li>`;
  const secs = g.secoes.map((s, i) => `<section class="sec" id="s${i}"><h3><span class="n">${i + 1} / ${g.secoes.length}</span>${esc(s.t)}</h3>${s.p.map(p => `<p>${esc(p)}</p>`).join('')}</section>`).join('');
  const ans = animais.map((a, i) => { const x = a[l]; return `<section class="an" id="a${a.id}"><div class="ft"><img src="${img(a.id)}"><span class="num">${esc(T.p2.split('·')[1].trim())}</span></div>
    <h4>${esc(x.n)}${a.mitico ? `<span class="mt">${esc(T.mit)}</span>` : ''}</h4><p class="ep">${esc(x.e)}</p><p class="es">${esc(x.es)}</p>
    <div class="cols"><div class="l"><b>${esc(T.luz)}</b><ul>${x.q.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div><div class="s"><b>${esc(T.som)}</b><ul>${x.s.map(q => `<li>${esc(q)}</li>`).join('')}</ul></div></div>
    <p class="bx"><b>${esc(T.g)}</b>${esc(x.g)}</p><p class="bx"><b>${esc(T.pr)}</b>${esc(x.p)}</p><p class="bx r"><b>${esc(T.r)}</b>${esc(x.r)}</p><p class="rod">${esc(JSON.parse(fs.readFileSync(R + `content/arquetipos-guia-${l}.json`, 'utf8')).titulo)} · ${i + 1} / 30</p></section>`; }).join('');
  const mos = animais.map(a => `<img src="data:image/jpeg;base64,${fs.readFileSync('/var/tmp/arq-pdfmini/' + a.id + '.jpg').toString('base64')}">`).join('');
  const H = (b, nu) => `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><title>${esc(g.titulo)}</title><style>${CSS}${nu ? '@page{margin:0}' : ''}</style></head><body>${b}</body></html>`;
  return [H(`<div class="pg capa"><div class="mos">${mos}</div><p class="k">Solara · 2126 · Arquivo Primordial</p><h1>${esc(g.titulo)}</h1><p class="s">${esc(g.subtitulo)}</p><div class="linha"></div><p class="l">${esc(g.linha)}</p><p class="a">Solara Despertar 2126 · Projeto Maestria Adelino</p></div>`, true), H(`<div class="pg colofao"><p><b>${esc(g.titulo)} · ${esc(g.subtitulo)}</b></p><p>${T.col}</p><p>${esc(g.aviso)}</p><p>${T.app} ${URL_APP}</p><p>${T.eras} © 2026 Projeto Maestria Adelino</p></div>
  <div class="pg"><h2 class="sum">${T.sum}</h2><ol class="toc">${toc}</ol></div>
  <section class="parte"><div class="linha"></div><h2>${esc(T.p1)}</h2><div class="linha"></div></section>
  <section class="sec"><p class="intro">${esc(g.intro)}</p><div class="aviso">${esc(g.aviso)}</div></section>
  ${secs}
  <section class="parte"><div class="linha"></div><h2>${esc(T.p2)}</h2><p>${esc(T.p2s)}</p><div class="linha"></div></section>`, false), H(ans, true), H(`<section class="le" id="le"><h3>${esc(T.le)}</h3><ul>${g.leituras.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
  <section class="sec fim"><div class="linha"></div><p>${esc(g.fim)}</p><p class="u">${URL_APP}</p><div class="linha"></div></section>`, false)];
}
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage();
for (const l of ['pt', 'en', 'es']) {
  const g = JSON.parse(fs.readFileSync(R + `content/arquetipos-guia-${l}.json`, 'utf8'));
  const dest = `${out}/${NOMES[l]}.pdf`; const partes = [];
  const pe = `<div style="width:100%;font:7pt 'Rajdhani',sans-serif;letter-spacing:.2em;color:#9a8a5a;text-align:center;text-transform:uppercase">${esc(g.titulo)}</div>`;
  for (const [k, h] of html(l).entries()) {
        await p.setContent(h, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    if (k === 2) { const ajuste = await p.evaluate(() => { const mm = 96 / 25.4, lim = 200 * mm; const r = [];
      for (const a of document.querySelectorAll('.an')) { const ft = a.querySelector('.ft'), rod = a.querySelector('.rod'); let h = 84, fs = 100;
        const fim = () => { const kids = [...a.children].filter(c => c !== rod); return kids.at(-1).getBoundingClientRect().bottom - a.getBoundingClientRect().top; };
        while (fim() > lim && h > 58) { h -= 2; ft.style.height = h + 'mm'; }
        while (fim() > lim && fs > 82) { fs -= 3; a.style.fontSize = fs + '%'; a.querySelectorAll('.es,.bx,.cols div').forEach(e => e.style.zoom = fs / 100); }
        r.push(fim() <= lim ? 0 : a.id); }
      return r.filter(Boolean); }); if (ajuste.length) throw new Error('não coube: ' + ajuste); }
    const f = `/var/tmp/arq-pdf-${l}-${k}.pdf`; partes.push(f);
    const semMargem = k === 0 || k === 2;
    await p.pdf({ path: f, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: !semMargem, headerTemplate: '<span></span>', footerTemplate: pe });
  }
  execFileSync('pdfunite', [...partes, dest]);
  const pags = execFileSync('pdfinfo', [dest]).toString().match(/Pages:\s+(\d+)/)[1];
  console.log('pdf', l, dest, pags + ' págs', (fs.statSync(dest).size / 1e6).toFixed(2) + ' MB');
}
await b.close();
