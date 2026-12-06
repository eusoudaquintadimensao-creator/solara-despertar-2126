// Voz da Solara: clipes gravados (Kokoro) com analisador para animar o holograma; fallback speechSynthesis feminina.
const FEM = /(female|feminin|mulher|luciana|francisca|thalita|maria|helena|joana|vitoria|vitória|fernanda|camila|samantha|victoria|zira|aria|jenny|karen|moira|tessa|serena|ava|allison|susan|monica|mónica|paulina|sabina|ximena|elvira|dalia|lucia|lucía|google português|google español|google us english)/i;
const MASC = /(male|daniel|ricardo|jorge|diego|felipe|david|mark|antonio|thomas|fred|alex|guy|raul|pablo|juan|carlos|enrique)/i;
export class Voz {
  constructor() {
    this.a = new Audio(); this.a.preload = 'auto';
    this.muted = false; this.lang = 'pt'; this.onCaption = () => {}; this.synth = false; this.an = null; this.buf = null;
    this.a.addEventListener('ended', () => this.onEnd());
    if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { this.voices = speechSynthesis.getVoices(); };
  }
  unlock() {
    try {
      if (!this.ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ac = new AC();
        const src = this.ac.createMediaElementSource(this.a);
        this.an = this.ac.createAnalyser(); this.an.fftSize = 512; this.buf = new Uint8Array(this.an.fftSize);
        src.connect(this.an); this.an.connect(this.ac.destination);
      }
      if (this.ac.state === 'suspended') this.ac.resume();
    } catch (e) { this.an = null; }
  }
  level() {
    if (this.synth) { const t = performance.now() / 1000; return 0.18 + 0.22 * Math.abs(Math.sin(t * 13) * Math.sin(t * 4.1)); }
    if (!this.an || this.a.paused) return 0;
    this.an.getByteTimeDomainData(this.buf);
    let s = 0; for (let i = 0; i < this.buf.length; i++) { const v = (this.buf[i] - 128) / 128; s += v * v; }
    return Math.min(1, Math.sqrt(s / this.buf.length) * 5.5);
  }
  onEnd() { this.synth = false; this.playing = null; if (this._res) { const r = this._res; this._res = null; r(); } }
  stop() {
    try { this.a.pause(); } catch (e) {}
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    this.onEnd();
  }
  // toca um clipe gravado; se falhar, usa a voz do aparelho
  clip(id, text) {
    this.stop(); this.onCaption(text || '');
    if (this.muted) return Promise.resolve('mudo');
    this.unlock();
    this.playing = id;
    return new Promise(res => {
      this._res = res;
      this.a.src = `/voz/${this.lang}/${id}.mp3`;
      this.a.play().catch(() => { if (text) this.speak(text).then(res); else this.onEnd(); });
    });
  }
  pickVoice() {
    const L = { pt: 'pt', en: 'en', es: 'es' }[this.lang];
    const vs = (this.voices || (window.speechSynthesis ? speechSynthesis.getVoices() : [])).filter(v => v.lang && v.lang.toLowerCase().startsWith(L));
    const pref = { pt: /br/i, en: /us/i, es: /(es|mx|us)/i }[this.lang];
    return vs.find(v => FEM.test(v.name) && pref.test(v.lang)) || vs.find(v => FEM.test(v.name)) || vs.find(v => !MASC.test(v.name)) || vs[0] || null;
  }
  speak(text) {
    this.stop(); this.onCaption(text);
    if (this.muted || !('speechSynthesis' in window)) return Promise.resolve();
    return new Promise(res => {
      const u = new SpeechSynthesisUtterance(text.replace(/[*_#>`]/g, ''));
      u.lang = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[this.lang];
      const v = this.pickVoice(); if (v) u.voice = v;
      u.rate = 1; u.pitch = 1.08;
      u.onend = u.onerror = () => { this.synth = false; res(); };
      this._res = res; this.synth = true;
      speechSynthesis.speak(u);
    });
  }
}
