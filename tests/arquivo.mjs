// Teste do Arquivo dos Animais de Poder (contador atômico). SÓ contra wrangler dev local (tests/wrangler-teste.jsonc), nunca contra produção.
// Uso: node tests/arquivo.mjs http://127.0.0.1:8830 [N=200]
import { randomUUID } from 'crypto';
const base = process.argv[2] || 'http://127.0.0.1:8830', N = +(process.argv[3] || 200);
if (/workers\.dev|grok\.me/.test(base)) { console.error('Recusado: este teste grava registros e só roda localmente.'); process.exit(2); }
const IDS = (await import('../src/arquetipos-ids.js')).ANIMAIS;
const ok = (c, m) => { if (!c) { console.error('FALHOU:', m); process.exitCode = 1; } else console.log('ok ·', m); };
const post = (b) => fetch(base + '/api/arquetipos/escolher', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
await fetch(base + '/api/arquetipos/admin/zerar', { method: 'POST', headers: { 'x-admin': 'teste-local' } });
const s0 = await (await fetch(base + '/api/arquetipos/stats')).json();
ok(s0.total === 0, 'arquivo começa em 0');
// 1) N pedidos paralelos com tokens diferentes
const toks = Array.from({ length: N }, () => randomUUID());
const t0 = Date.now();
const rs = await Promise.all(toks.map((t, i) => post({ animal: IDS[i % IDS.length], deviceToken: t }).then(r => r.json().then(j => ({ s: r.status, j })))));
console.log(`  ${N} POSTs paralelos em ${Date.now() - t0} ms`);
ok(rs.every(r => r.s === 200 && r.j.novo === true), 'todos 200 e novos');
const nums = rs.map(r => r.j.numero).sort((a, b) => a - b);
ok(new Set(nums).size === N, 'números únicos (sem duplicatas)');
ok(nums[0] === 1 && nums[N - 1] === N && nums.every((n, i) => n === i + 1), `consecutivos 1..${N} sem lacunas`);
// ordem por animal também é consecutiva
const por = {}; rs.forEach(r => (por[r.j.animal] ||= []).push(r.j.ordemAnimal));
ok(Object.values(por).every(a => a.sort((x, y) => x - y).every((n, i) => n === i + 1)), 'ordem dentro de cada animal consecutiva');
// 2) idempotência: reenviar o mesmo token (mesmo em paralelo, até com outro animal) devolve o mesmo número
const alvo = rs[17];
const rep = await Promise.all(Array.from({ length: 20 }, (_, k) => post({ animal: k % 2 ? alvo.j.animal : 'dragao', deviceToken: toks[17] }).then(r => r.json())));
ok(rep.every(j => j.numero === alvo.j.numero && j.novo === false && j.animal === alvo.j.animal), 'retry idempotente: mesmo número, mesmo animal, novo=false (escolha não pode ser trocada)');
// 3) entradas inválidas
const inv = await post({ animal: 'unicornio', deviceToken: randomUUID() });
ok(inv.status === 400 && (await inv.json()).erro === 'animal-invalido', 'animal inválido → 400');
const inv2 = await post({ animal: 'lobo', deviceToken: 'x' });
ok(inv2.status === 400, 'token inválido → 400');
const inv3 = await fetch(base + '/api/arquetipos/escolher', { method: 'POST', body: 'não é json' });
ok(inv3.status === 400, 'corpo inválido → 400');
ok((await fetch(base + '/api/arquetipos/escolher')).status === 405, 'GET em /escolher → 405');
ok((await fetch(base + '/api/arquetipos/admin/zerar', { method: 'POST' })).status === 403, 'zerar sem segredo → 403');
// 4) stats e exportação
const s1 = await (await fetch(base + '/api/arquetipos/stats')).json();
ok(s1.total === N && Object.values(s1.porAnimal).reduce((a, b) => a + b, 0) === N, 'stats: total e soma por animal = ' + N);
ok(s1.recentes[0].numero === N && !('hash' in s1.recentes[0]), 'stats: recentes em ordem e sem hash');
let regs = [], url = '/api/arquetipos/export?limite=64';
while (url) { const j = await (await fetch(base + url)).json(); regs.push(...j.registros); url = j.proximo; }
ok(regs.length === N && regs.every((r, i) => r.numero === i + 1) && regs.every(r => Object.keys(r).join() === 'numero,animal,ordemAnimal,data'), 'export paginado completo: {numero, animal, ordemAnimal, data}');
// 5) próximo número continua a sequência
const nx = await (await post({ animal: 'aguia', deviceToken: randomUUID() })).json();
ok(nx.numero === N + 1, 'próximo registro = ' + (N + 1));
await fetch(base + '/api/arquetipos/admin/zerar', { method: 'POST', headers: { 'x-admin': 'teste-local' } });
console.log(process.exitCode ? 'RESULTADO: FALHAS' : 'RESULTADO: TUDO OK');
