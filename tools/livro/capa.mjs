// Gera as capas do livro (PNG 1600x2400) com Chrome. Uso: PWCORE=... node tools/livro/capa.mjs <holo.png> <saida-dir>
import fs from 'fs';
const { chromium } = await import(process.env.PWCORE + '/index.mjs');
const [holo, outDir] = process.argv.slice(2);
const R = new URL('../../', import.meta.url).pathname;
const meta = l => Object.fromEntries(fs.readFileSync(R + `content/livro/${l}.md`, 'utf8').split('---')[1].trim().split('\n').map(x => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
const img = 'data:image/png;base64,' + fs.readFileSync(holo).toString('base64');
const K = { pt: 'TRANSMISSÃO HOLOGRÁFICA · ANO 2126', en: 'HOLOGRAPHIC TRANSMISSION · YEAR 2126', es: 'TRANSMISIÓN HOLOGRÁFICA · AÑO 2126' };
export function capaHTML(l) {
  const m = meta(l);
  let rng = 7; const rnd = () => (rng = (rng * 16807) % 2147483647) / 2147483647;
  const G = 'アイウエオカキクケコサシスセソ01234567890ABCDEFZ';
  const cols = Array.from({ length: 34 }, (_, i) => { const n = 8 + Math.floor(rnd() * 26); const op = (0.10 + rnd() * 0.35).toFixed(2);
    return `<div class="col" style="left:${i * 48 + 6}px;top:${Math.floor(-rnd() * 900)}px;opacity:${op}">${Array.from({ length: n }, (_, j) => `<span${j === n - 1 ? ' class="h"' : ''}>${G[Math.floor(rnd() * G.length)]}</span>`).join('')}</div>`; }).join('');
  const t = m.titulo.split(' ');
  // quebra o título em 2 linhas equilibradas
  let best = 1, diff = 1e9; for (let i = 1; i < t.length; i++) { const d = Math.abs(t.slice(0, i).join(' ').length - t.slice(i).join(' ').length); if (d < diff) { diff = d; best = i; } }
  const tit = `<span>${t.slice(0, best).join(' ')}</span><span>${t.slice(best).join(' ')}</span>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:1600px;height:2400px;background:#01080a;overflow:hidden}
  .c{position:relative;width:1600px;height:2400px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#06323a 0%,#021418 45%,#01080a 75%)}
  .col{position:absolute;display:flex;flex-direction:column;font:700 40px/1.12 'Orbitron',monospace;color:#00ff9c;text-shadow:0 0 12px #00ff9c}
  .col .h{color:#eaffff;text-shadow:0 0 18px #fff,0 0 30px #00ff9c}
  .floor{position:absolute;left:-400px;right:-400px;bottom:-200px;height:900px;transform:perspective(700px) rotateX(62deg);background-image:linear-gradient(rgba(94,247,255,.45) 2px,transparent 2px),linear-gradient(90deg,rgba(94,247,255,.45) 2px,transparent 2px);background-size:110px 110px;mask-image:linear-gradient(transparent,#000 60%);-webkit-mask-image:linear-gradient(to top,#000 10%,transparent 85%)}
  .retrato{position:absolute;left:150px;top:230px;width:1300px;height:1733px;background:url(${img}) center/contain no-repeat;filter:drop-shadow(0 0 40px rgba(94,247,255,.45));-webkit-mask-image:radial-gradient(ellipse 46% 50% at 50% 46%,#000 62%,transparent 100%)}
  .ring{position:absolute;left:50%;border:3px solid rgba(94,247,255,.55);border-radius:50%;transform:translateX(-50%) rotateX(74deg);box-shadow:0 0 40px rgba(94,247,255,.6),inset 0 0 40px rgba(94,247,255,.4)}
  .r1{width:1150px;height:1150px;top:1180px}.r2{width:850px;height:850px;top:1330px;border-color:rgba(255,107,154,.5);box-shadow:0 0 40px rgba(255,107,154,.5)}
  .beam{position:absolute;left:50%;top:1650px;width:900px;height:500px;transform:translateX(-50%);background:radial-gradient(ellipse at 50% 100%,rgba(94,247,255,.35),transparent 70%)}
  .scan{position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 5px,rgba(0,0,0,.22) 5px 7px);pointer-events:none}
  .vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 50%,rgba(0,0,0,.75) 100%)}
  .k{position:absolute;top:110px;left:0;right:0;text-align:center;font:600 34px 'Rajdhani','Exo 2',sans-serif;letter-spacing:.42em;color:#5ef7ff;text-shadow:0 0 14px #5ef7ff}
  .k:before,.k:after{content:"";display:inline-block;width:120px;height:2px;background:#5ef7ff;vertical-align:middle;margin:0 28px;box-shadow:0 0 10px #5ef7ff}
  .txt{position:absolute;left:0;right:0;bottom:170px;text-align:center;padding:0 110px}
  .t{display:flex;flex-direction:column;font:900 150px/1.02 'Orbitron',sans-serif;color:#eaffff;letter-spacing:.02em;text-transform:uppercase;text-shadow:0 0 18px rgba(94,247,255,.9),0 0 50px rgba(94,247,255,.6),4px 0 0 rgba(255,59,92,.55),-4px 0 0 rgba(0,255,156,.5)}
  .s{margin-top:44px;font:700 62px 'Exo 2',sans-serif;color:#ffd27a;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 0 20px rgba(255,210,122,.7)}
  .l{margin:34px auto 0;max-width:1200px;font:400 40px/1.35 'Exo 2',sans-serif;color:#bfefff}
  .a{position:absolute;left:0;right:0;bottom:70px;text-align:center;font:600 32px 'Rajdhani',sans-serif;letter-spacing:.35em;color:#7fd8e0;text-transform:uppercase}
  .shade{position:absolute;left:0;right:0;bottom:0;height:1100px;background:linear-gradient(transparent,rgba(1,8,10,.82) 45%,rgba(1,8,10,.96))}
  </style></head><body><div class="c">
  <div class="floor"></div>${cols}<div class="beam"></div><div class="ring r1"></div><div class="ring r2"></div>
  <div class="retrato"></div><div class="shade"></div><div class="scan"></div><div class="vig"></div>
  <p class="k">${K[l]}</p>
  <div class="txt"><h1 class="t">${tit}</h1><p class="s">${m.subtitulo}</p><p class="l">${m.linha}</p></div>
  <p class="a">${m.autor}</p>
  </div></body></html>`;
}
if (outDir) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 2400 } });
  for (const l of ['pt', 'en', 'es']) {
    await p.setContent(capaHTML(l), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${outDir}/capa-${l}.png` }); console.log('capa', l);
  }
  await b.close();
}
