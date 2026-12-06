// Busca no banco de conhecimento (usada no app e no Worker).
const STOP = new Set('a o e é de da do das dos em no na nos nas um uma uns umas que se para por com como ao aos à às ou mais menos meu minha seu sua isso isto esse essa este esta qual quais quando onde porque por que sobre ser ter eu estou sou posso devo fazer pode muito the of and to in is are a an what how why who which do does it on for with about my me i im am can should you your be get el la los las un una unos unas y es son que como cual cuales por del al lo le se mi tu su sobre ser hay yo estoy puedo debo hacer'.split(' '));
export function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}
export function toks(s) { return norm(s).split(/[\s-]+/).filter(w => w.length > 1 && !STOP.has(w)); }
export function prep(kb) {
  const docs = kb.map(e => ({ e, k: toks((e.k || []).join(' ')), t: toks(e.t), a: toks(e.a) }));
  const df = new Map();
  for (const d of docs) for (const w of new Set([...d.k, ...d.t, ...d.a])) df.set(w, (df.get(w) || 0) + 1);
  return { docs, df, N: docs.length };
}
function hit(list, w) {
  let s = 0;
  for (const x of list) {
    if (x === w) return 1;
    if (w.length >= 4 && x.length >= 4 && (x.startsWith(w) || w.startsWith(x))) { s = Math.max(s, 0.75); continue; }
    if (w.length >= 6 && x.length >= 6) {
      let i = 0; while (i < w.length && i < x.length && w[i] === x[i]) i++;
      if (i >= 5 && i >= 0.7 * Math.min(w.length, x.length)) s = Math.max(s, 0.6);
    }
  }
  return s;
}
function peso(idx, w) {
  let df = idx.df.get(w);
  if (!df) { for (const [k, v] of idx.df) if (k.length >= 4 && w.length >= 4 && (k.startsWith(w) || w.startsWith(k))) { df = Math.max(df || 0, v); } }
  df = df || 1;
  return 0.4 + 0.6 * Math.log(idx.N / df) / Math.log(idx.N);
}
export function search(idx, q, n = 5) {
  const qs = [...new Set(toks(q))];
  if (!qs.length) return [];
  const ws = qs.map(w => peso(idx, w));
  const out = [];
  for (const d of idx.docs) {
    let sc = 0, cov = 0;
    qs.forEach((w, i) => {
      const h = 3 * hit(d.k, w) + 2 * hit(d.t, w) + 1 * hit(d.a, w);
      if (h > 0) { sc += h * ws[i]; cov++; }
    });
    if (sc > 0) out.push({ e: d.e, score: sc, cov: cov / qs.length });
  }
  out.sort((a, b) => b.score - a.score || b.cov - a.cov);
  return out.slice(0, n);
}
