// Busca no banco de conhecimento (usada no app e no Worker).
const STOP = new Set('a o e é de da do das dos em no na nos nas um uma uns umas que se para por com como ao aos à às ou mais menos meu minha seu sua isso isto esse essa este esta qual quais quando onde porque por que sobre ser ter the of and to in is are a an what how why who which do does it on for with about my me i you your el la los las un una unos unas y es son qué cómo cuál cuáles por del al lo le se mi tu su sobre ser hay'.split(' '));
export function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}
export function toks(s) { return norm(s).split(/[\s-]+/).filter(w => w.length > 1 && !STOP.has(w)); }
export function prep(kb) {
  return kb.map(e => ({ e, k: toks((e.k || []).join(' ')), t: toks(e.t), a: toks(e.a) }));
}
function hit(list, w) {
  let s = 0;
  for (const x of list) {
    if (x === w) { s = 1; break; }
    if (w.length >= 4 && x.length >= 4 && (x.startsWith(w) || w.startsWith(x))) s = Math.max(s, 0.7);
  }
  return s;
}
export function search(idx, q, n = 5) {
  const qs = [...new Set(toks(q))];
  if (!qs.length) return [];
  const out = [];
  for (const d of idx) {
    let sc = 0, cov = 0;
    for (const w of qs) {
      const h = 3 * hit(d.k, w) + 2 * hit(d.t, w) + 1 * hit(d.a, w);
      if (h > 0) { sc += h; cov++; }
    }
    if (sc > 0) out.push({ e: d.e, score: sc, cov: cov / qs.length });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, n);
}
