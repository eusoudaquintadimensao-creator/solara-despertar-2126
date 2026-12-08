// E2E (mobile pt-BR) dos Animais de Poder + guia + downloads + offline. Roda contra wrangler dev local (tests/wrangler-teste.jsonc).
// Uso: PWCORE=<playwright-core> node tests/arquetipos.mjs http://127.0.0.1:8830 [saida-screens]
import { createRequire } from 'module';
import fs from 'fs';
import { execFileSync } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PWCORE || 'playwright-core');
const base = process.argv[2] || 'http://127.0.0.1:8830';
const out = process.argv[3] || '/var/tmp/arq-shots';
if (/workers\.dev|grok\.me/.test(base)) { console.error('Recusado: este teste grava registros; rode só localmente.'); process.exit(2); }
fs.mkdirSync(out, { recursive: true }); const dl = '/var/tmp/arq-dl'; fs.mkdirSync(dl, { recursive: true });
await fetch(base + '/api/arquetipos/admin/zerar', { method: 'POST', headers: { 'x-admin': 'teste-local' } });
const errs = [], R = {};
const ok = (c, m) => { console.log((c ? 'ok · ' : 'FALHOU · ') + m); if (!c) process.exitCode = 1; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
async function nova(locale = 'pt-BR', mockShare = false) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale, acceptDownloads: true });
  if (mockShare) await ctx.addInitScript(() => { navigator.canShare = (d) => !!(d && d.files); navigator.share = async (d) => { window.__share = { n: d.files && d.files.length, tipo: d.files && d.files[0].type, tam: d.files && d.files[0].size, nome: d.files && d.files[0].name, text: d.text }; }; });
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error' && !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('response', r => { if (r.status() >= 400 && !r.url().includes('/api/')) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
  return { ctx, p };
}
const limpaToast = (p) => p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
const shot = async (p, n, sel, dy = 70, full = false) => { await limpaToast(p); if (sel) await p.evaluate(([s, d]) => { const el = document.querySelector(s); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - d, behavior: 'instant' }); }, [sel, dy]); await p.waitForTimeout(500); return p.screenshot({ path: `${out}/${n}.png`, fullPage: full }); };
const S = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('solara-despertar-2126') || '{}'));

// ---------- 1. início + frase das eras ----------
let { ctx, p } = await nova();
await p.goto(base + '/', { waitUntil: 'networkidle' });
await p.click('#boot-go'); await p.waitForTimeout(1000);
R.eras = await p.textContent('#v-inicio .eras-t');
ok(/atravessar as eras/.test(R.eras), 'frase das eras na home (pt)');
ok(await p.locator('#vida-home .vh-arq').count() === 1, 'tile Animais de Poder no Santuário');
await shot(p, '40-home-eras', '#v-inicio .hero-cta', 90);
// ---------- 2. grade ----------
await p.click('.tabbar [data-go=animais]'); await p.waitForTimeout(1200);
R.blocos = await p.locator('.aq-bloco').count();
ok(R.blocos === 30, '30 animais na grade');
ok(/Escolha com calma/.test(await p.textContent('.aq-frase')), 'frase "Escolha com calma…"');
ok(await p.locator('.aq-luz, .aq-sombra').count() === 0, 'qualidades/sombras ocultas antes da escolha');
R.visiveis = await p.evaluate(() => [...document.querySelectorAll('.aq-bloco')].filter(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).length);
await shot(p, '40-grade', '.aq-grade', 120);
R.visiveisGrade = await p.evaluate(() => [...document.querySelectorAll('.aq-bloco')].filter(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 60; }).length);
console.log('  blocos visíveis numa tela (rolado até a grade):', R.visiveisGrade);
ok(R.visiveisGrade >= 25, 'quase todos os 30 visíveis ao mesmo tempo no celular');
// ---------- 3. contemplar, desistir, voltar ----------
await p.click('[data-animal=lobo]'); await p.waitForSelector('.aq-modal.on'); await p.waitForTimeout(700);
ok(!(await p.textContent('.aq-modal')).includes('Lealdade profunda'), 'preview mostra só imagem, nome e epíteto');
await shot(p, '40-preview');
await p.click('[data-escolher]'); await p.waitForTimeout(400);
await shot(p, '40-confirmar');
ok(/única e permanente/.test(await p.textContent('.aq-ct')), 'aviso "única e permanente"');
await p.click('[data-depois]'); await p.waitForTimeout(400);
ok(await p.locator('.aq-modal').count() === 0 && !(await S(p)).arq.escolha, '"Ainda não estou pronto" fecha sem escolher');
// ---------- 4. escolher → cerimônia → certificado ----------
const xp0 = (await S(p)).xp || 0;
await p.click('[data-animal=lobo]'); await p.waitForSelector('.aq-modal.on'); await p.click('[data-escolher]'); await p.click('[data-confirmar]');
await p.waitForSelector('.aq-ritual'); await p.waitForTimeout(3300);
await p.screenshot({ path: `${out}/40-revelacao.png` });
await p.waitForSelector('.aq-cert', { timeout: 15000 }); await p.waitForTimeout(800);
const st1 = (await S(p)).arq.escolha;
ok(st1.numero === 1 && st1.animal === 'lobo' && st1.ordemAnimal === 1 && !st1.pendente, 'registrado: nº 1, Lobo, 1º a escolher');
ok(/Escolhedor\(a\) nº\s1\b/.test(await p.textContent('.aq-cnum')), 'certificado "Escolhedor(a) nº 1"');
ok(/o 1º a escolher o Lobo/.test(await p.textContent('.aq-cord')), 'contagem por animal no certificado');
ok(await p.locator('.aq-luz li').count() >= 5 && await p.locator('.aq-sombra li').count() >= 5, 'qualidades e sombras reveladas');
ok(((await S(p)).xp || 0) - xp0 === 30, '+30 XP pela escolha');
await shot(p, '40-certificado', '.aq-cert', 70);
await shot(p, '40-revelacao-qualidades', '.aq-rev', 70);
// ---------- 5. downloads ----------
await shot(p, '40-download', '.aq-dl', 90);
async function baixa(sel) { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click(sel)]); const f = `${dl}/${d.suggestedFilename()}`; await d.saveAs(f); return f; }
const png = await baixa('[data-dl=cert]'); const pb = fs.readFileSync(png);
R.cert = [pb.readUInt32BE(16), pb.readUInt32BE(20)];
ok(R.cert[0] === 1080 && R.cert[1] === 1350, 'certificado PNG 1080×1350 · ' + png.split('/').pop());
fs.copyFileSync(png, `${out}/40-download-certificado.png`);
const wall = await baixa('[data-dl=wall]'); const wb = fs.readFileSync(wall);
ok(wb.readUInt32BE(16) === 1080 && wb.readUInt32BE(20) === 1920, 'papel de parede PNG 1080×1920');
fs.copyFileSync(wall, `${out}/40-download-wallpaper.png`);
const pdf = await baixa('[data-dl=pdf]'); const info = execFileSync('pdfinfo', [pdf]).toString();
R.pdfPags = +info.match(/Pages:\s+(\d+)/)[1];
ok(fs.readFileSync(pdf).subarray(0, 5).toString() === '%PDF-' && R.pdfPags >= 3, `PDF pessoal válido (${R.pdfPags} páginas, ${(fs.statSync(pdf).size / 1e6).toFixed(2)} MB)`);
execFileSync('pdftoppm', ['-png', '-r', '50', '-f', '2', '-l', '2', pdf, `${dl}/pg`]);
const pg = fs.readdirSync(dl).find(f => f.startsWith('pg')); fs.copyFileSync(`${dl}/${pg}`, `${out}/40-download-pdf-pagina2.png`);
const temShare = await p.evaluate(() => !!navigator.share);
ok(await p.locator('[data-dl=share]').count() === (temShare ? 1 : 0), `botão Compartilhar só aparece com Web Share (este navegador: ${temShare ? 'tem' : 'não tem'})`);
// ---------- 6. arquivo público ----------
await p.waitForSelector('.aq-total b'); await p.waitForTimeout(1500);
ok((await p.textContent('.aq-total b')).trim() === '1', 'Arquivo: total 1');
ok(/Nº 1 escolheu o Lobo/.test(await p.textContent('.aq-feed')), 'feed "Nº 1 escolheu o Lobo"');
await shot(p, '40-arquivo', '.aq-arq', 70);
// ---------- 7. permanência ----------
await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
ok(await p.locator('.aq-grade').count() === 0 && await p.locator('.aq-cert').count() === 1, 'após recarregar: sem grade, certificado permanece');
// ---------- 8. exportação JSON contém a escolha ----------
await p.click('.tabbar [data-go=dados]'); await p.waitForTimeout(800);
ok(/atravessar as eras/.test(await p.textContent('#v-dados .eras-t')), 'frase das eras no manifesto "Offline e dados"');
await shot(p, '40-dados-eras', '#v-dados', 70);
const jf = await baixa('[data-exp]'); const J = JSON.parse(fs.readFileSync(jf, 'utf8'));
ok(J.animalDePoder && J.animalDePoder.numero === 1 && J.animalDePoder.animal === 'lobo' && J.progresso.arq.token, 'backup JSON inclui animalDePoder e token');
// ---------- 9. guia ----------
await p.click('.tabbar [data-go=arquetipo]'); await p.waitForTimeout(1200);
R.secoes = await p.locator('.aq-sec').count();
ok(R.secoes >= 9, `guia com ${R.secoes} seções`);
await shot(p, '40-guia');
await shot(p, '40-guia-secoes', '.aq-sec:nth-of-type(2)', 70);
const xp1 = (await S(p)).xp; await p.click('[data-lido]'); await p.waitForTimeout(400);
ok((await S(p)).xp - xp1 === 20 && (await S(p)).arq.guiaLido, '+20 XP pela leitura do guia');
for (const l of ['pt', 'en', 'es']) { const h = await p.getAttribute(`.aq-pdfs a:nth-child(${['pt', 'en', 'es'].indexOf(l) + 1})`, 'href'); const r = await fetch(base + h); ok(r.status === 200 && (r.headers.get('content-type') || '').includes('pdf'), 'PDF do livro ' + l + ' → 200'); }
// ---------- 10. idiomas ----------
await p.click('.top [data-lang=en]'); await p.waitForTimeout(800);
ok(/Archetype/.test(await p.textContent('#h-arquetipo')), 'guia em inglês');
await p.click('.tabbar [data-go=animais]'); await p.waitForTimeout(900);
ok(/Chooser nº\s1/.test(await p.textContent('.aq-cnum')) && /the 1st to choose the Wolf/.test(await p.textContent('.aq-cord')), 'certificado em inglês');
await p.click('.top [data-lang=es]'); await p.waitForTimeout(800);
ok(/Elector\(a\) nº\s1/.test(await p.textContent('.aq-cnum')) && /Animales de Poder/.test(await p.textContent('#h-animais')), 'certificado em espanhol');
await p.click('.top [data-lang=pt]'); await p.waitForTimeout(500);
// ---------- 11. offline: escolher sem internet, registrar ao voltar; downloads offline ----------
({ ctx, p } = await nova('pt-BR', true));
await p.goto(base + '/', { waitUntil: 'networkidle' }); await p.click('#boot-go');
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800);
await p.click('.tabbar [data-go=animais]'); await p.waitForTimeout(1000);
await p.click('[data-animal=aguia]'); await p.waitForSelector('.aq-modal.on'); await p.waitForTimeout(800);
await ctx.setOffline(true);
await p.click('[data-escolher]'); await p.click('[data-confirmar]');
await p.waitForSelector('.aq-cert', { timeout: 15000 }); await p.waitForTimeout(600);
const off = (await S(p)).arq.escolha;
ok(off.pendente === true && !off.numero, 'offline: escolha guardada como pendente');
ok(/PENDENTE/.test(await p.textContent('.aq-cnum')), 'offline: certificado mostra "registrando…"');
await shot(p, '40-offline-pendente', '.aq-cert', 70);
const pngOff = await baixa('[data-dl=cert]'); ok(fs.statSync(pngOff).size > 100000, 'offline: certificado gera e baixa sem internet');
await p.click('.tabbar [data-go=inicio]'); await p.waitForTimeout(500);
await p.click('.tabbar [data-go=arquetipo]'); await p.waitForTimeout(900);
ok(await p.locator('.aq-sec').count() >= 9, 'offline: guia abre do cache');
await p.click('.tabbar [data-go=animais]'); await p.waitForTimeout(600);
await ctx.setOffline(false); await p.waitForTimeout(3500);
const on = (await S(p)).arq.escolha;
ok(on.numero === 2 && !on.pendente && on.animal === 'aguia', 'de volta online: registrado como nº 2');
ok(/nº\s2\b/.test(await p.textContent('.aq-cnum')), 'certificado atualiza para nº 2');
await p.click('[data-dl=share]'); await p.waitForTimeout(2500);
const sh = await p.evaluate(() => window.__share);
ok(sh && sh.n === 1 && sh.tipo === 'image/png' && sh.tam > 100000, 'Web Share (simulado como no celular) recebe o PNG do certificado · ' + (sh && sh.nome));
// ---------- fim ----------
const fin = await (await fetch(base + '/api/arquetipos/stats')).json();
ok(fin.total === 2, 'stats finais: 2 registros (locais)');
console.log('ERROS:', errs.length ? errs : 0);
ok(errs.length === 0, '0 erros de console/página/HTTP');
await b.close();
await fetch(base + '/api/arquetipos/admin/zerar', { method: 'POST', headers: { 'x-admin': 'teste-local' } });
console.log(JSON.stringify(R));
console.log(process.exitCode ? 'RESULTADO: FALHAS' : 'RESULTADO: TUDO OK');
