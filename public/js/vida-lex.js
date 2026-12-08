// Léxico emocional local do Diário do Observador (pt/en/es). Radicais normalizados (sem acento); "=" no fim = palavra exata.
// v = valência (-2 muito pesado … +2 muito luminoso). g = artigo (pt o/a, es el/la) para frases como "do medo para a confiança".
export const EMO = [
  { k: 'medo', e: '😨', v: -2, pt: ['medo', 'o'], en: 'fear', es: ['miedo', 'el'],
    w: { pt: 'medo= medos= receio pavor panico assust temo= temer inseguran apavor', en: 'fear afraid scared terrif panic insecur dread', es: 'miedo temor asust panico pavor insegur aterr' } },
  { k: 'ansiedade', e: '😰', v: -1.5, pt: ['ansiedade', 'a'], en: 'anxiety', es: ['ansiedad', 'la'],
    w: { pt: 'ansie ansios preocup nervos aflit estress angust tenso= tensa= sobrecarreg', en: 'anxi worr nervous stress tense overwhelm', es: 'ansie ansios preocup nervios estres angust agobi tenso= tensa=' } },
  { k: 'tristeza', e: '😢', v: -1.5, pt: ['tristeza', 'a'], en: 'sadness', es: ['tristeza', 'la'],
    w: { pt: 'trist chor sozinh solidao saudade desanim vazio= vazia= deprim melancol luto=', en: 'sad= sadness cry cried lonel alone= empty depress grief miss= missing heartbro', es: 'trist llor solo= sola= soledad vacio= vacia= deprim desanim extran luto=' } },
  { k: 'raiva', e: '😠', v: -1.5, pt: ['raiva', 'a'], en: 'anger', es: ['rabia', 'la'],
    w: { pt: 'raiva irrit odio odeio brav furi injustic revolt frustr', en: 'anger angry mad= irritat hate furious rage annoy frustrat resent', es: 'rabia enoj irrit odio furi molest frustr resent' } },
  { k: 'culpa', e: '😔', v: -1, pt: ['culpa', 'a'], en: 'guilt', es: ['culpa', 'la'],
    w: { pt: 'culpa culpad vergonh arrepend remorso', en: 'guilt shame regret asham', es: 'culpa culpab verguenza arrepent remordim' } },
  { k: 'confusao', e: '😵', v: -0.5, pt: ['confusão', 'a'], en: 'confusion', es: ['confusión', 'la'],
    w: { pt: 'confus perdid duvid indecis', en: 'confus lost= doubt unsure uncertain', es: 'confus perdid dud indecis' } },
  { k: 'curiosidade', e: '🤔', v: 1, pt: ['curiosidade', 'a'], en: 'curiosity', es: ['curiosidad', 'la'],
    w: { pt: 'curios pergunt descobr aprend interess investig', en: 'curious wonder learn discover interest explor', es: 'curios pregunt descubr aprend interes investig' } },
  { k: 'calma', e: '😌', v: 1.5, pt: ['calma', 'a'], en: 'calm', es: ['calma', 'la'],
    w: { pt: 'calm paz= tranquil seren relax leve= leveza descans', en: 'calm peace relax seren quiet rested', es: 'calma paz= tranquil seren relaj liger descans' } },
  { k: 'esperanca', e: '🌱', v: 1.5, pt: ['esperança', 'a'], en: 'hope', es: ['esperanza', 'la'],
    w: { pt: 'esperan otimis sonho sonhar possibil', en: 'hope optimis dream possib', es: 'esperan optimis sueno sonar posib' } },
  { k: 'gratidao', e: '🙏', v: 2, pt: ['gratidão', 'a'], en: 'gratitude', es: ['gratitud', 'la'],
    w: { pt: 'gratidao grato= grata= agradec abencoa bencao', en: 'grateful gratitud thank bless apprecia', es: 'gratitud agradec bendic bendec' } },
  { k: 'alegria', e: '😄', v: 2, pt: ['alegria', 'a'], en: 'joy', es: ['alegría', 'la'],
    w: { pt: 'alegr feliz felicid content divert sorri animad rindo', en: 'joy happy happi glad fun= laugh smile excit delight', es: 'alegr feliz felicid content divert sonri emocion riendo' } },
  { k: 'confianca', e: '💪', v: 2, pt: ['confiança', 'a'], en: 'confidence', es: ['confianza', 'la'],
    w: { pt: 'confian confiant coragem corajos forte= seguranca capaz determin conquist orgulh', en: 'confiden trust courag brave strong capable determin proud', es: 'confian valor= valient fuert segur capaz determin orgull logr' } },
  { k: 'amor', e: '💗', v: 2, pt: ['amor', 'o'], en: 'love', es: ['amor', 'el'],
    w: { pt: 'amor amo= carinh abrac compaix ternura conexao conectad', en: 'love loving caring hug compassion tender connect kind', es: 'amor amo= carin abraz compasi ternura conexion conectad' } },
];
const RX = {};
export function detecta(texto, lang, norm) {
  const toks = norm(texto).split(/[\s-]+/).filter(Boolean);
  const out = {};
  for (const em of EMO) {
    const key = em.k + lang;
    if (!RX[key]) RX[key] = em.w[lang].split(' ').map(s => s.endsWith('=') ? { x: s.slice(0, -1) } : { p: s });
    for (const w of toks) for (const r of RX[key]) if (r.x ? w === r.x : w.startsWith(r.p)) { out[em.k] = (out[em.k] || 0) + 1; break; }
  }
  return Object.entries(out).sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
export const EXTRA_STOP = new Set(('pela pelo pelas pelos numa nuns numas dela deles delas neste nesta nesse nessa naquele aquela aquele ainda onde quem sobre entre contra desde sem nao sim seja sido tres quatro cinco hoje ontem amanha dia dias vez vezes coisa coisas tudo nada algo alguem ainda agora entao porque pra pro tambem muito muita muitos muitas pouco depois antes sempre nunca estava estou esta estao foram foi fui ser sendo tive tenho tem tinha fazer feito fiz vou vai vamos sinto senti sentir acho achei bem mal ate mesmo cada outro outra outros nossa nosso minha meus minhas dele dela eles elas voce voces aqui ali isso aquilo quero queria gente ' +
  'into onto from with without about over under three four five than then when where which while today yesterday tomorrow day days time thing things everything nothing something someone still now then because also very much many little after before always never was were been being have has had did done made going feel felt think thought just really even each other others our their them they she her his him here there that this want wanted people would could should will ' +
  'para pero sino desde entre sobre contra hacia segun tres cuatro cinco cuando donde quien hoy ayer manana dia dias vez veces cosa cosas todo nada algo alguien todavia ahora entonces porque tambien mucho mucha muchos muchas poco despues antes siempre nunca estaba estoy esta estan fueron fue fui tengo tiene tenia hice voy vamos siento senti sentir creo bien mal hasta mismo cada otro otra otros nuestra nuestro mis ellos ellas usted aqui alli eso aquello quiero queria gente').split(' '));
