// Solara Despertar 2126 · Arquivo dos Animais de Poder (Durable Object com SQLite)
// Um único objeto, fortemente consistente, numera as escolhas em sequência atômica: 1, 2, 3, … sem lacunas nem repetições.
// Guarda só: número, animal, ordem dentro do animal, data e o SHA-256 de um token aleatório do aparelho (para idempotência).
// Nenhum nome, e-mail ou IP é armazenado. Números são INTEGER de 64 bits no SQLite (até 9,2 × 10^18);
// em JavaScript são exatos até 9.007.199.254.740.991 (Number.MAX_SAFE_INTEGER) — por isso também enviamos "numeroTexto".
// Design e migração: /dados/arquetipos-registro.md
import { DurableObject } from 'cloudflare:workers';
import { ANIMAIS } from './arquetipos-ids.js';

const SET = new Set(ANIMAIS);
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class ArquivoAnimais extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS registro (
      numero INTEGER PRIMARY KEY,
      animal TEXT NOT NULL,
      ordem_animal INTEGER NOT NULL,
      data TEXT NOT NULL,
      hash TEXT NOT NULL UNIQUE)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS contagem (animal TEXT PRIMARY KEY, n INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
    this.sql.exec(`INSERT OR IGNORE INTO meta (k, v) VALUES ('formato', 'solara-arquivo-animais'), ('versao', '1'), ('criadoEm', ?)`, new Date().toISOString());
    this.cacheStats = null;
  }

  linha(r) { return r && { numero: Number(r.numero), numeroTexto: String(r.numero), animal: r.animal, ordemAnimal: Number(r.ordem_animal), data: r.data }; }

  // POST /escolher {animal, hash}
  escolher(animal, hash, bloqueado) {
    if (!SET.has(animal)) return json({ erro: 'animal-invalido' }, 400);
    if (!/^[0-9a-f]{64}$/.test(hash)) return json({ erro: 'token-invalido' }, 400);
    const ja = this.sql.exec('SELECT * FROM registro WHERE hash = ?', hash).toArray()[0];
    if (ja) return json({ ...this.linha(ja), novo: false, mesmoAnimal: ja.animal === animal });
    if (bloqueado) return json({ erro: 'rate' }, 429);
    // transação síncrona: nenhum outro pedido roda entre a leitura do máximo e a gravação
    const r = this.ctx.storage.transactionSync(() => {
      const numero = Number(this.sql.exec('SELECT COALESCE(MAX(numero), 0) + 1 AS n FROM registro').one().n);
      this.sql.exec('INSERT INTO contagem (animal, n) VALUES (?, 1) ON CONFLICT(animal) DO UPDATE SET n = n + 1', animal);
      const ordem = Number(this.sql.exec('SELECT n FROM contagem WHERE animal = ?', animal).one().n);
      const data = new Date().toISOString().slice(0, 19) + 'Z';
      this.sql.exec('INSERT INTO registro (numero, animal, ordem_animal, data, hash) VALUES (?, ?, ?, ?, ?)', numero, animal, ordem, data, hash);
      return { numero, animal, ordem_animal: ordem, data };
    });
    this.cacheStats = null;
    return json({ ...this.linha(r), novo: true, mesmoAnimal: true });
  }

  stats() {
    if (this.cacheStats) return json(this.cacheStats);
    const total = Number(this.sql.exec('SELECT COALESCE(MAX(numero), 0) AS n FROM registro').one().n);
    const porAnimal = {};
    for (const r of this.sql.exec('SELECT animal, n FROM contagem')) porAnimal[r.animal] = Number(r.n);
    const recentes = this.sql.exec('SELECT numero, animal, ordem_animal, data FROM registro ORDER BY numero DESC LIMIT 24').toArray().map(r => this.linha(r));
    this.cacheStats = { total, totalTexto: String(total), porAnimal, recentes, animais: ANIMAIS.length, atualizado: new Date().toISOString() };
    return json(this.cacheStats);
  }

  // exportação aberta, paginada (para migrar o arquivo para sempre): {numero, animal, ordemAnimal, data}
  exportar(desde, limite) {
    const regs = this.sql.exec('SELECT numero, animal, ordem_animal, data FROM registro WHERE numero > ? ORDER BY numero LIMIT ?', desde, limite).toArray().map(r => this.linha(r)).map(({ numeroTexto, ...x }) => x);
    const total = Number(this.sql.exec('SELECT COALESCE(MAX(numero), 0) AS n FROM registro').one().n);
    const ult = regs.length ? regs[regs.length - 1].numero : desde;
    return json({ formato: 'solara-arquivo-animais', versao: 1, descricao: 'Arquivo público e anônimo dos Animais de Poder · Solara Despertar 2126. Cada registro: número sequencial global, animal, ordem dentro do animal e data UTC. Documentação: /dados/arquetipos-registro.md',
      geradoEm: new Date().toISOString(), total, desde, limite, registros: regs, proximo: ult < total ? `/api/arquetipos/export?desde=${ult}&limite=${limite}` : null });
  }

  zerar() {
    this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM registro'); this.sql.exec('DELETE FROM contagem'); });
    this.cacheStats = null;
    return json({ ok: true, total: 0 });
  }

  async fetch(req) {
    const u = new URL(req.url);
    try {
      if (u.pathname === '/escolher' && req.method === 'POST') { const b = await req.json(); return this.escolher(String(b.animal || ''), String(b.hash || ''), !!b.bloqueado); }
      if (u.pathname === '/stats') return this.stats();
      if (u.pathname === '/export') {
        const desde = Math.max(0, Math.floor(Number(u.searchParams.get('desde')) || 0));
        const limite = Math.min(50000, Math.max(1, Math.floor(Number(u.searchParams.get('limite')) || 10000)));
        return this.exportar(desde, limite);
      }
      if (u.pathname === '/zerar' && req.method === 'POST') return this.zerar();
    } catch (e) { return json({ erro: 'interno', detalhe: String(e).slice(0, 200) }, 500); }
    return json({ erro: 'nao-encontrado' }, 404);
  }
}
