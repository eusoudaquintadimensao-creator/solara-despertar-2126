// Holograma da Solara: tingimento holográfico, linhas de varredura, falhas, brilho volumétrico e boca/pulso ao falar.
export class Holo {
  constructor(cv, src, wrap) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.W = cv.width; this.H = cv.height;
    this.wrap = wrap; this.levelFn = () => 0; this.lv = 0; this.ready = false; this.glitch = 0;
    this.mouth = { x: 0.462 * this.W, y: 0.612 * this.H };
    this.parts = Array.from({ length: 40 }, () => this.np(true));
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { this.build(img); this.ready = true; };
    img.src = src;
    this.tilt();
    requestAnimationFrame(t => this.loop(t));
  }
  np(any) { return { x: Math.random() * this.W, y: any ? Math.random() * this.H : this.H + 4, v: 0.3 + Math.random() * 0.9, s: Math.random() * 1.6 + 0.4 }; }
  build(img) {
    const { W, H } = this;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data;
    for (let i = 0, n = 0; i < p.length; i += 4, n++) {
      const px = n % W, py = (n / W) | 0;
      const r = p[i], g = p[i + 1], b = p[i + 2];
      const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
      // paleta holográfica ciano→dourado, mantendo parte da cor real (realismo Solara)
      let hr, hg, hb;
      if (l < 0.5) { const k = l / 0.5; hr = 10 * (1 - k) + 70 * k; hg = 40 * (1 - k) + 225 * k; hb = 55 * (1 - k) + 235 * k; }
      else { const k = (l - 0.5) / 0.5; hr = 70 * (1 - k) + 255 * k; hg = 225 * (1 - k) + 238 * k; hb = 235 * (1 - k) + 205 * k; }
      p[i] = hr * 0.62 + r * 0.38; p[i + 1] = hg * 0.62 + g * 0.38; p[i + 2] = hb * 0.62 + b * 0.38;
      // máscara: elipse suave + desvanecer embaixo
      const ex = (px - W * 0.5) / (W * 0.52), ey = (py - H * 0.47) / (H * 0.56);
      const e = Math.max(0, 1 - Math.pow(Math.max(0, Math.sqrt(ex * ex + ey * ey) - 0.55) / 0.45, 1.4));
      const fb = py > H * 0.78 ? Math.max(0, 1 - (py - H * 0.78) / (H * 0.22)) : 1;
      p[i + 3] = 255 * Math.min(1, e * fb * (0.35 + l * 0.95));
    }
    x.putImageData(d, 0, 0);
    this.tint = c;
    const s = document.createElement('canvas'); s.width = W / 10 | 0; s.height = H / 10 | 0;
    s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
    this.glow = s;
  }
  tilt() {
    const el = this.wrap && this.wrap.querySelector('.holo-tilt'); if (!el) return;
    let tx = 0, ty = 0;
    const set = () => { el.style.transform = `rotateY(${tx * 10}deg) rotateX(${-ty * 8}deg)`; };
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; set(); }, { passive: true });
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; tx = Math.max(-1, Math.min(1, e.gamma / 45)) * 0.5; ty = Math.max(-1, Math.min(1, (e.beta - 45) / 45)) * 0.5; set(); }, { passive: true });
  }
  loop(t) {
    requestAnimationFrame(tt => this.loop(tt));
    if (document.hidden) return;
    const { ctx, W, H } = this;
    const target = Math.min(1, this.levelFn() || 0);
    this.lv += (target - this.lv) * (target > this.lv ? 0.5 : 0.15);
    const lv = this.lv, s = t / 1000;
    if (this.wrap) this.wrap.classList.toggle('talk', lv > 0.04);
    if (Math.random() < 0.006) this.glitch = 1;
    this.glitch *= 0.9;
    ctx.clearRect(0, 0, W, H);
    if (!this.ready) return;
    const flick = 0.86 + 0.1 * Math.sin(s * 23) * Math.sin(s * 7.3) + (Math.random() < 0.02 ? -0.25 : 0);
    // brilho volumétrico
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35 + lv * 0.45;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.glow, -12, -12, W + 24, H + 24);
    // rosto em faixas com ondulação
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.max(0.55, flick);
    const band = 5, amp = 0.7 + this.glitch * 14;
    for (let y = 0; y < H; y += band) {
      let dx = Math.sin(y * 0.045 + s * 2.6) * amp;
      if (this.glitch > 0.3 && Math.random() < 0.08) dx += (Math.random() - 0.5) * 30 * this.glitch;
      ctx.drawImage(this.tint, 0, y, W, band, dx, y, W, band);
    }
    // fala: mandíbula levemente aberta + brilho nos lábios
    if (lv > 0.02) {
      const m = this.mouth, h = 46, k = 1 + lv * 0.09;
      ctx.globalAlpha = 0.95;
      ctx.drawImage(this.tint, m.x - 70, m.y - 4, 140, h, m.x - 70, m.y - 4, 140, h * k);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(m.x, m.y + 6, 2, m.x, m.y + 6, 34 + lv * 20);
      g.addColorStop(0, `rgba(255,214,170,${0.18 + lv * 0.35})`); g.addColorStop(1, 'rgba(255,214,170,0)');
      ctx.fillStyle = g; ctx.globalAlpha = 1; ctx.fillRect(m.x - 70, m.y - 50, 140, 110);
      ctx.globalCompositeOperation = 'source-over';
    }
    // linhas de varredura + faixa de varredura
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,10,14,0.28)';
    for (let y = (s * 20 | 0) % 3; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    const sy = (s * 70) % (H + 80) - 40;
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createLinearGradient(0, sy - 30, 0, sy + 30);
    sg.addColorStop(0, 'rgba(94,247,255,0)'); sg.addColorStop(0.5, `rgba(94,247,255,${0.12 + lv * 0.15})`); sg.addColorStop(1, 'rgba(94,247,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, sy - 30, W, 60);
    // partículas subindo
    for (const p of this.parts) {
      p.y -= p.v * (1 + lv * 2); if (p.y < -4) Object.assign(p, this.np(false));
      ctx.fillStyle = Math.random() < 0.1 ? 'rgba(255,214,122,.8)' : 'rgba(94,247,255,.55)';
      ctx.fillRect(p.x, p.y, p.s, p.s * 2.4);
    }
    // anel de voz
    if (lv > 0.03) {
      ctx.strokeStyle = `rgba(0,255,156,${0.25 + lv * 0.5})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(W / 2, H * 0.94, W * (0.28 + lv * 0.12), H * 0.03 + lv * 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}
