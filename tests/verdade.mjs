// Teste da aba "Em Busca da Verdade Universal": portal de acesso, mapa, estudos 1 e 2, calculadoras, diário, XP, idiomas e offline.
// Uso: PWCORE=<playwright-core> node tests/verdade.mjs <baseURL> [saida-screens]
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PWCORE || 'playwright-core');
const base = process.argv[2] || 'http://127.0.0.1:8823';
const out = process.argv[3] || '/var/tmp/verdade-shots';
fs.mkdirSync(out, { recursive: true });
const errs = [], R = {};
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: 'pt-BR' });
const p = await ctx.newPage();
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('response', r => { if (r.status() >= 400 && !r.url().includes('/api/')) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
const voz = []; p.on('response', r => { if (r.url().includes('/voz/') && r.url().includes('/vd')) voz.push(r.status() + ' ' + r.url().split('/voz/')[1]); });
const shot = async (n, sel, dy = 70) => { await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); if (sel) await p.evaluate(([s, d]) => { const el = document.querySelector(s); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - d, behavior: 'instant' }); }, [sel, dy]); await p.waitForTimeout(400); return p.screenshot({ path: `${out}/${n}.png` }); };
const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('solara-despertar-2126') || '{}'));
await p.goto(base + '/', { waitUntil: 'networkidle' });
await p.click('#boot-go'); await p.waitForTimeout(900);
R.tile = await p.textContent('#vida-home .vh-cosmos');
await p.click('.tabbar [data-go=verdade]'); await p.waitForTimeout(900);
R.cosmos = await p.evaluate(() => getComputedStyle(document.querySelector('#cosmos')).opacity);
await shot('30-portal-aviso');
R.seguirDisabled = await p.isDisabled('[data-seguir]');
await p.check('[data-aceito]'); await p.click('[data-seguir]');
await p.waitForTimeout(6000); await shot('30-portal-respiracao');
await p.waitForSelector('[data-q]', { timeout: 30000 });
await p.click('[data-q="0"] [data-op="0"]');
await p.click('[data-q="1"] [data-op="1"]'); R.dica = await p.isVisible('[data-q="1"] .vd-dica');
await p.click('[data-q="1"] [data-op="0"]');
await p.click('[data-q="2"] [data-op="1"]');
await shot('30-portal-perguntas');
await p.click('[data-sintonizar]'); await p.waitForSelector('[data-entrar]:not([hidden])', { timeout: 8000 }); await p.waitForTimeout(1200);
await shot('30-portal-sintonizado');
R.portal = !!(await S()).verd?.portal;
await p.click('[data-entrar]'); await p.waitForTimeout(800);
R.nos = await p.locator('.vd-no').count(); R.rec = await p.locator('.vd-no.rec').count();
await shot('30-mapa-transmissoes');
await p.click('[data-est=t1]'); await p.waitForTimeout(2600);
await shot('30-estudo1-transmissao');
await shot('30-estudo1-escala', '.vd-viz canvas', 160);
await p.fill('.vd-calc [data-m]', '1'); await p.selectOption('.vd-calc [data-u]', '1'); // 1 kg
R.e1kg = await p.textContent('.vd-calc [data-out] .big');
await p.selectOption('.vd-calc [data-u]', '0.001');
await shot('30-estudo1-calculo-emc2', '.vd-calc', 20);
R.vazioH = await p.textContent('.vd-calc:nth-of-type(1) ~ .vd-calc [data-out] .big').catch(() => null);
await shot('30-estudo1-calculo-vazio', '[data-sec="5"]', 20);
await shot('30-estudo1-tabela-holografica', '.vd-tab', 20);
await shot('30-estudo1-dupla-fenda', '[data-sec="8"]', 20);
await p.click('[data-det="1"]'); await p.waitForTimeout(1500);
await shot('30-estudo1-transmissao-interpretacao', '.vd-tx', 20);
await p.fill('[data-ref]', 'As paredes do medo de mudar de carreira talvez sejam mais vazias do que parecem.');
await p.click('[data-salvar]'); await p.waitForTimeout(600);
R.diario = await p.evaluate(async () => { const d = await new Promise(r => { const q = indexedDB.open('solara-vida', 1); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = d.transaction('diario').objectStore('diario').getAll(); q.onsuccess = () => r(q.result.filter(e => e.origem === 'verdade:t1').length); }); });
const xp0 = (await S()).xp || 0;
await p.click('[data-concluir]'); await p.waitForTimeout(500);
R.xpEstudo = ((await S()).xp || 0) - xp0;
await p.click('[data-vvolta]'); await p.waitForTimeout(600);
R.t2Lock = await p.locator('.vd-no.lock').count();
// libera a transmissão 2 (patente 1 = 60 XP)
await p.evaluate(() => { const k = 'solara-despertar-2126'; const s = JSON.parse(localStorage.getItem(k)); s.xp = Math.max(s.xp, 80); localStorage.setItem(k, JSON.stringify(s)); });
await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(900);
await p.click('[data-est=t2]'); await p.waitForTimeout(2200);
await shot('30-estudo2-transmissao');
await p.click('[data-pr="1"]'); R.pulsar = await p.textContent('[data-sec="2"] [data-out] .big');
await shot('30-estudo2-giro', '[data-sec="2"]', 20);
await shot('30-estudo2-pendulo', '[data-sec="5"]', 20);
// voz
await p.click('[data-ouvir=vd2-intro]'); await p.waitForTimeout(1500);
// idiomas
for (const l of ['en', 'es']) { await p.click(`.langs [data-lang=${l}]`); await p.waitForTimeout(900); R['h_' + l] = await p.textContent('#h-verdade'); }
await shot('30-estudo2-es');
await p.click('.langs [data-lang=pt]'); await p.waitForTimeout(600);
// offline
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(2500);
await ctx.setOffline(true);
await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1500);
await p.click('.tabbar [data-go=verdade]'); await p.waitForTimeout(1200);
R.offlineMapa = await p.locator('.vd-no').count();
await ctx.setOffline(false);
R.voz = voz; R.errs = errs.filter(e => !/ERR_INTERNET_DISCONNECTED|Failed to load resource: net::ERR/.test(e));
console.log(JSON.stringify(R, null, 1));
await b.close();
