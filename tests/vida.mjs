// Teste dos módulos Vida (rituais, diário, cápsula, biblioteca, offline/dados).
// Uso: PWCORE=<playwright-core> node tests/vida.mjs <baseURL> [saida-screens]
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PWCORE || 'playwright-core');
const base = process.argv[2] || 'http://127.0.0.1:8799';
const out = process.argv[3] || '/var/tmp/vida-shots';
fs.mkdirSync(out, { recursive: true });
const errs = [];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: 'pt-BR', acceptDownloads: true, permissions: ['microphone', 'notifications'] });
const p = await ctx.newPage();
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('response', r => { if (r.status() >= 400 && !r.url().includes('/api/')) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
p.on('dialog', d => d.accept());
const R = {};
const shot = async (n, sel, dy = 70) => { await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); if (sel) await p.evaluate(([s, d]) => { const el = document.querySelector(s); if (el) { scrollTo({ top: el.getBoundingClientRect().top + scrollY - d, behavior: 'instant' }); } }, [sel, dy]); await p.waitForTimeout(250); return p.screenshot({ path: `${out}/${n}.png` }); };
await p.goto(base + '/', { waitUntil: 'networkidle' });
await p.click('#boot-go'); await p.waitForTimeout(1200);
await p.evaluate(() => document.querySelector('#b-som').click()); // silencia para testar o modo sem áudio
R.tiles = await p.locator('#vida-home .vh').count();
R.tabs = await p.locator('.tabbar button').count();
// --- ritual ---
await p.click('.tabbar [data-go=ritual]'); await p.waitForTimeout(500);
R.ritualFrase = (await p.textContent('#ritual .rit-frase')).slice(0, 50);
await p.click('#ritual [data-start]'); await p.waitForTimeout(5200);
R.orbLabel = await p.textContent('[data-fase]');
await p.evaluate(() => { const o = document.querySelector('[data-orb]'); });
await shot('21-ritual-respiracao');
await p.click('[data-pular]'); await p.waitForTimeout(300);
await p.click('[data-f2ok]'); await p.fill('[data-resp]', 'Hoje percebi que reajo com medo quando recebo críticas, mas respirei e senti mais confiança.');
const xp0 = await p.evaluate(() => JSON.parse(localStorage.getItem('solara-despertar-2126')).xp);
await p.click('[data-fim]'); await p.waitForTimeout(800);
R.ritualFim = await p.textContent('.rit-chama');
R.xpRitual = (await p.evaluate(() => JSON.parse(localStorage.getItem('solara-despertar-2126')).xp)) - xp0;
// --- diário: semeia 30 dias de registros (só no teste) ---
await p.evaluate(async () => {
  const d = await new Promise(r => { const q = indexedDB.open('solara-vida', 1); q.onsuccess = () => r(q.result); });
  const t = d.transaction('diario', 'readwrite'), s = t.objectStore('diario');
  const seq = [['medo', 'ansiedade'], ['ansiedade'], ['medo'], ['tristeza'], ['confusao'], ['ansiedade', 'curiosidade'], ['curiosidade'], ['esperanca'], ['calma'], ['gratidao'], ['calma', 'confianca'], ['confianca'], ['alegria', 'gratidao'], ['confianca', 'amor']];
  const txt = ['Medo de falar na reunião do trabalho, coração acelerado.', 'Preocupado com dinheiro e com o trabalho.', 'Sonhei que estava num corredor verde infinito.', 'Saudade da família hoje.', 'Não sei que caminho seguir no trabalho.', 'Li sobre neuroplasticidade e fiquei curioso.', 'Vi o número 11:11 três vezes. Sincronicidade?', 'Comecei a acreditar que posso mudar de carreira.', 'Respiração da manhã me deixou em paz.', 'Grato pela família e pelo café com minha mãe.', 'Falei na reunião do trabalho com calma.', 'Me senti forte e capaz no trabalho.', 'Rindo com amigos, grato pela vida.', 'Abracei meu pai. Confiança e amor.'];
  const tipos = ['pensamento', 'pensamento', 'sonho', 'pensamento', 'pensamento', 'insight', 'sincronicidade', 'insight', 'pensamento', 'gratidao', 'pensamento', 'insight', 'gratidao', 'pensamento'];
  for (let i = 0; i < 28; i++) { const j = Math.floor(i / 2); const dt = new Date(Date.now() - (28 - i) * 864e5 - 3600e3); s.put({ id: 'seed' + i, criado: dt.toISOString(), tipo: tipos[j], texto: txt[j], emocoes: seq[j], auto: [], consciencia: Math.min(10, 3 + Math.round(i / 4)), lang: 'pt', origem: null }); }
  await new Promise(r => t.oncomplete = r);
});
await p.click('.tabbar [data-go=diario]'); await p.waitForTimeout(600);
await p.fill('[data-txt]', 'Notei um pensamento repetido sobre o futuro e deixei passar como nuvem.');
await p.click('[data-emo=calma]'); await p.click('[data-emo=curiosidade]');
await p.click('[data-form] button[type=submit]'); await p.waitForTimeout(700);
R.entradas = await p.locator('.entrada').count();
R.mudanca = await p.textContent('.mudanca').catch(() => null);
R.reflSemana = (await p.textContent('[data-rs]')).slice(0, 140);
await p.click('[data-ia]'); await p.waitForTimeout(1500);
R.reflIA = (await p.textContent('[data-iaout]')).slice(0, 60);
await shot('22-diario-padroes', '[data-pad]');
// --- cápsula ---
await p.click('.tabbar [data-go=capsula]'); await p.waitForTimeout(500);
await p.selectOption('[data-para]', 'netos');
await p.fill('[data-tit]', 'Para os meus netos, em 2051');
await p.fill('[data-msg]', 'Se vocês estão lendo isto, saibam que despertar é uma escolha diária.');
await p.click('[data-grav]'); await p.waitForTimeout(1600); await p.click('[data-grav]'); await p.waitForTimeout(600);
R.gravacao = await p.textContent('[data-gst]');
await p.click('button[data-anos="25"]');
await p.click('[data-cform] button[type=submit]'); await p.waitForTimeout(900);
R.capsSeladas = await p.locator('.capsula.selada').count();
R.contagem = await p.textContent('.cont');
await shot('23-capsula-selada', '.capsula', 230);
const [dlc] = await Promise.all([p.waitForEvent('download'), p.click('[data-cexp]')]);
const capj = JSON.parse(fs.readFileSync(await dlc.path(), 'utf8'));
R.capExport = { formato: capj.formato, audio: !!(capj.capsula.audio && capj.capsula.audio.base64.length > 100) };
// --- biblioteca ---
await p.click('.tabbar [data-go=biblioteca]'); await p.waitForTimeout(500);
R.licoes = await p.locator('.bib-lista li').count();
R.trancadas = await p.locator('.no.trancada').count();
R.prox = (await p.textContent('.prox-t')).slice(0, 80);
await shot('24-biblioteca');
await p.click('.bib-lista [data-lic="b1-1"]'); await p.waitForTimeout(400);
R.licaoT = await p.textContent('.licao .cap-t');
await p.click('[data-lok]'); await p.waitForTimeout(300);
// --- dados / offline ---
await p.click('.tabbar [data-go=dados]'); await p.waitForTimeout(1500);
R.offStatus = await p.textContent('#dados .status');
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exp]')]);
const j = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
R.export = { formato: j.formato, versao: j.versao, diario: j.diario.length, capsulas: j.capsulas.length, xp: j.progresso.xp, lidas: j.progresso.lib.lidas };
const [dh] = await Promise.all([p.waitForEvent('download'), p.click('[data-exphtml]')]);
R.html = fs.readFileSync(await dh.path(), 'utf8').length;
const [dm] = await Promise.all([p.waitForEvent('download'), p.click('[data-expmd]')]);
R.md = fs.readFileSync(await dm.path(), 'utf8').split('\n')[0];
await shot('25-dados-offline', '#h-dados', 80);
// import em contexto novo
const p2 = await ctx.browser().newContext().then(c => c.newPage());
await p2.goto(base + '/#dados', { waitUntil: 'networkidle' }); await p2.evaluate(() => document.querySelector('#boot') && document.querySelector('#boot-mute').click()); await p2.waitForTimeout(800);
fs.writeFileSync('/var/tmp/vida-backup.json', JSON.stringify(j));
await p2.setInputFiles('[data-imp]', '/var/tmp/vida-backup.json'); await p2.waitForTimeout(1200);
R.importXP = await p2.evaluate(() => JSON.parse(localStorage.getItem('solara-despertar-2126')).xp);
R.importDiario = await p2.evaluate(async () => { const d = await new Promise(r => { const q = indexedDB.open('solara-vida', 1); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = d.transaction('diario').objectStore('diario').count(); q.onsuccess = () => r(q.result); }); });
// --- idiomas ---
for (const l of ['en', 'es']) { await p.click(`.langs [data-lang=${l}]`); await p.click('.tabbar [data-go=ritual]'); await p.waitForTimeout(400); R['ritual_' + l] = (await p.textContent('#h-ritual')) + ' | ' + (await p.textContent('#ritual .rit-frase')).slice(0, 40); await p.click('.tabbar [data-go=biblioteca]'); await p.waitForTimeout(300); R['bib_' + l] = (await p.textContent('.prox-t')).slice(0, 50); }
await p.click('.langs [data-lang=pt]');
// --- home ---
await p.click('.tabbar [data-go=inicio]'); await p.waitForTimeout(800);
await shot('20-santuario-inicio', '#vida-home', 150);
R.homeTiles = await p.$$eval('#vida-home .vh small', a => a.map(x => x.textContent));
// --- offline: recarrega sem rede ---
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
await ctx.setOffline(true);
await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
await p.click('.tabbar [data-go=biblioteca]').catch(() => {}); await p.waitForTimeout(600);
R.offlineBib = await p.locator('.bib-lista li').count();
await p.click('.tabbar [data-go=diario]').catch(() => {}); await p.waitForTimeout(600);
R.offlineDiario = await p.locator('.entrada').count();
await ctx.setOffline(false);
console.log(JSON.stringify(R, null, 1));
const reais = errs.filter(e => !/ERR_INTERNET_DISCONNECTED|net::ERR_FAILED|Failed to fetch|api\/|status of (404|501)/.test(e));
console.log('ERROS', reais.length, reais.slice(0, 20));
await b.close();
