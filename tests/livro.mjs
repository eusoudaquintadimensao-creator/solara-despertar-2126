// Verifica frases, banco, livro (leitor, PDFs, EPUB, audiolivro). Uso: node tests/livro.mjs <baseURL> <saida-screens> [capsAudio=12]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PWCORE || 'playwright-core');
const base = process.argv[2], out = process.argv[3] || '/tmp', NCAP = +(process.argv[4] || 12);
const errs = [], r = {};
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
const p = await ctx.newPage();
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('response', x => { if (x.status() >= 400 && !x.url().includes('/api/')) errs.push('http ' + x.status() + ' ' + x.url()); });
await p.goto(base + '/#inicio', { waitUntil: 'networkidle' });
await p.click('[data-lang=pt] >> nth=0').catch(() => {});
await p.click('#boot-mute'); await p.waitForTimeout(800);
// frases
await p.click('.tabbar [data-go=frases]'); await p.waitForSelector('.frase');
r.frases = await p.locator('.frase').count();
r.frase1 = (await p.locator('.frase').first().innerText()).replace(/\s+/g, ' ').slice(0, 260);
await p.screenshot({ path: `${out}/10-frases.png` });
await p.locator('.frase [data-tema]').first().click(); await p.waitForTimeout(700);
r.temaAberto = (await p.locator('.msg.ela').last().innerText()).replace(/\s+/g, ' ').slice(0, 160);
// pergunta com fontes
await p.fill('#q', 'O que é o teorema de Bell?'); await p.press('#q', 'Enter'); await p.waitForTimeout(900);
r.fontesNoOraculo = await p.locator('.msg.ela .src').last().innerText().catch(() => 'sem fontes');
await p.screenshot({ path: `${out}/11-oraculo-fontes.png` });
// banco
r.kb = await p.evaluate(async () => Object.fromEntries(await Promise.all(['pt', 'en', 'es'].map(async l => [l, (await (await fetch(`/data/kb-${l}.json`)).json()).length]))));
// livro
await p.click('.tabbar [data-go=livro]'); await p.waitForSelector('#caps li');
r.livroTitulo = await p.textContent('#h-livro');
r.caps = await p.locator('#caps li').count();
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/12-livro.png` });
await p.click('#caps [data-cap="1"]'); await p.waitForTimeout(600);
r.leitorParagrafos = await p.locator('.cap-corpo p').count();
r.audioSrc = await p.getAttribute('#leitor audio', 'src');
r.audioPlay = await p.evaluate(async () => { const a = document.querySelector('#leitor audio'); try { await a.play(); } catch (e) { return 'erro ' + e.message; } await new Promise(s => setTimeout(s, 3000)); const t = a.currentTime; a.pause(); return { t: +t.toFixed(2), dur: +a.duration.toFixed(1) }; });
await p.evaluate(() => scrollTo(0, 0));
await p.screenshot({ path: `${out}/13-livro-leitor.png` });
await p.click('[data-lang=es] >> nth=0'); await p.waitForTimeout(700);
r.leitorES = { titulo: await p.textContent('.cap-t'), audio: await p.getAttribute('#leitor audio', 'src') };
await p.click('[data-lang=en] >> nth=0'); await p.waitForTimeout(700);
r.leitorEN = { titulo: await p.textContent('.cap-t'), audio: await p.getAttribute('#leitor audio', 'src') };
// downloads
r.downloads = await p.evaluate(async (NCAP) => {
  const hrefs = [...document.querySelectorAll('#livro-dl a')].map(a => a.getAttribute('href'));
  const files = ['/livro/pdf/a-matrix-da-vida-real-pt.pdf', '/livro/pdf/the-matrix-of-real-life-en.pdf', '/livro/pdf/la-matrix-de-la-vida-real-es.pdf',
    '/livro/epub/a-matrix-da-vida-real-pt.epub', '/livro/epub/the-matrix-of-real-life-en.epub', '/livro/epub/la-matrix-de-la-vida-real-es.epub'];
  for (const l of ['pt', 'en', 'es']) for (let i = 1; i <= NCAP; i++) files.push(`/livro/audio/${l}/cap-${String(i).padStart(2, '0')}.mp3`);
  const res = {}; let bad = [];
  for (const f of files) { const x = await fetch(f, { method: 'HEAD' }); const o = `${x.status} ${x.headers.get('content-type')} ${x.headers.get('content-length')}`; if (!f.includes('/audio/') || f.endsWith('cap-01.mp3')) res[f] = o; if (x.status !== 200) bad.push(f + ' ' + o); }
  return { hrefs, res, bad, total: files.length };
}, NCAP);
const d = await b.newContext({ viewport: { width: 1440, height: 900 } }); const pd = await d.newPage();
pd.on('pageerror', e => errs.push('desk pageerror: ' + e.message));
await pd.goto(base + '/#livro', { waitUntil: 'networkidle' }); await pd.click('#boot-mute'); await pd.waitForTimeout(1200);
await pd.screenshot({ path: `${out}/14-livro-desktop.png` });
console.log(JSON.stringify(r, null, 1));
console.log('ERRORS', errs.length, JSON.stringify(errs.slice(0, 20), null, 1));
await b.close();
