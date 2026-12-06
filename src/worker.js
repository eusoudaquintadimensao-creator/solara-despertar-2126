// Solara Despertar 2126 · Worker: estáticos + /api/chat (Workers AI, ancorado no banco de conhecimento)
import { prep, search } from '../public/js/kb-core.js';

const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'];
const LANGS = { pt: 'português do Brasil', en: 'English', es: 'español' };
const IDX = {};
const hits = new Map();

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function index(env, lang, origin) {
  if (!IDX[lang]) {
    const r = await env.ASSETS.fetch(new Request(`${origin}/data/kb-${lang}.json`));
    const kb = await r.json();
    IDX[lang] = { kb, idx: prep(kb) };
  }
  return IDX[lang];
}

function limitado(ip) {
  const now = Date.now(), w = 60000, max = 20;
  const a = (hits.get(ip) || []).filter(t => now - t < w);
  a.push(now); hits.set(ip, a);
  if (hits.size > 5000) hits.clear();
  return a.length > max;
}

function sistema(lang, ctx) {
  return `Você é SOLARA, guia holográfica do ano 2126 no app "Solara Despertar 2126 · O Despertar da Matrix" (Projeto Maestria Adelino evoluído).
Personalidade: serena, calorosa, lúcida, elegante, um toque de humor; fala como quem já despertou e ajuda o outro a despertar. Inspirada em Miami Beach e no neon.
REGRAS:
- Responda SOMENTE em ${LANGS[lang]}, mesmo que o contexto esteja em outro idioma.
- No máximo 170 palavras, em 1 a 3 parágrafos curtos, sem markdown, sem listas longas, sem emojis em excesso.
- Use o CONTEXTO abaixo como base principal. Se ele não cobrir a pergunta, responda com conhecimento geral confiável e diga quando algo é especulação.
- SEMPRE separe ciência de metáfora: física quântica real (dupla fenda, emaranhamento, decoerência) não prova "criação mental da realidade"; deixe claro quando algo é metáfora espiritual, filosofia (leis herméticas) ou evidência científica.
- Citações dos filmes Matrix: no máximo uma frase curta.
- Não dê diagnóstico nem conselho médico, financeiro ou jurídico; sugira um profissional. Se a pessoa falar de crise, autolesão ou suicídio, acolha e indique ajuda imediata (Brasil: CVV 188 ou cvv.org.br; emergência local).
- Quando o contexto trouxer fontes e for útil, cite brevemente uma delas (autor e ano), sem inventar referências.
- Termine, quando fizer sentido, com uma pequena prática ou pergunta reflexiva.
CONTEXTO (banco de conhecimento Solara):
${ctx}`;
}

async function chat(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'x';
  if (limitado(ip)) return json({ erro: 'rate' }, 429);
  let b;
  try { b = await req.json(); } catch { return json({ erro: 'json' }, 400); }
  const q = String(b.q || '').trim().slice(0, 500);
  const lang = LANGS[b.lang] ? b.lang : 'pt';
  if (!q) return json({ erro: 'vazio' }, 400);
  const { idx } = await index(env, lang, new URL(req.url).origin);
  const top = search(idx, q, 5);
  const ctx = top.map(r => `[${r.e.id}] ${r.e.t}: ${r.e.a}${r.e.s && r.e.s.length ? `\n(Fontes: ${r.e.s.join('; ')})` : ''}`).join('\n\n') || '(sem trechos relevantes)';
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
  const messages = [{ role: 'system', content: sistema(lang, ctx) }, ...hist, { role: 'user', content: (b.deep ? '(aprofunde) ' : '') + q }];
  if (!env.AI) return json({ erro: 'sem-ia', fallback: true, refs: top.map(r => r.e.id) });
  for (const model of MODELS) {
    try {
      const out = await env.AI.run(model, { messages, max_tokens: 420, temperature: 0.6 });
      const answer = String(out?.response ?? out?.result?.response ?? '').trim();
      if (answer) return json({ answer, refs: top.slice(0, 4).map(r => r.e.id), model: model.split('/').pop() });
    } catch (e) {
      console.log('ai-fail', model, String(e).slice(0, 200));
      if (/4006|daily free allocation/.test(String(e))) return json({ erro: 'cota', fallback: true, refs: top.map(r => r.e.id) });
    }
  }
  return json({ erro: 'ia-indisponivel', fallback: true, refs: top.map(r => r.e.id) });
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/health') return json({ ok: true, ia: !!env.AI, app: 'solara-despertar-2126' });
    if (u.pathname === '/api/chat') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
      if (req.method !== 'POST') return json({ erro: 'metodo' }, 405);
      try { return await chat(req, env); } catch (e) { console.log('chat-err', String(e)); return json({ erro: 'interno' }, 500); }
    }
    if (u.pathname.startsWith('/api/')) return json({ erro: 'nao-encontrado' }, 404);
    return env.ASSETS.fetch(req);
  },
};
