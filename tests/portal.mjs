import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PWCORE);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('https://rede-de-app.conhecimento-solar.workers.dev/', { waitUntil: 'networkidle' });
await p.waitForSelector('#todos-nossos-apps .todos-card', { timeout: 20000 });
const r = await p.evaluate(() => ({
  todos: document.querySelectorAll('#todos-nossos-apps .todos-card').length,
  oficiais: document.querySelectorAll('a.portal-card').length,
  novo: [...document.querySelectorAll('#todos-nossos-apps .todos-card')].filter(a => a.href.includes('solara-despertar-2126')).map(a => a.innerText.replace(/\s+/g, ' ')),
  soma: document.querySelector('#todos-nossos-apps .vale-soma')?.textContent,
}));
const card = p.locator('#todos-nossos-apps .todos-card', { hasText: 'Solara Despertar 2126' });
await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
await p.screenshot({ path: '/workspace/matrix-app-assets/screens/portal-solar-card.png' });
console.log(JSON.stringify(r), 'pageerrors', JSON.stringify(errs));
await b.close();
