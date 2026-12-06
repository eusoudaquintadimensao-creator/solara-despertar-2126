// Chuva digital da Matrix (canvas 2D, ~30 fps, respeita prefers-reduced-motion)
export function rain(cv) {
  const ctx = cv.getContext('2d');
  const CH = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789ΣΔΦΨΩλπ∞';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, cols, drops, fs, last = 0, run = true;
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
    fs = Math.round(15 * dpr); cols = Math.ceil(W / fs);
    drops = Array.from({ length: cols }, () => Math.random() * -H / fs);
    ctx.fillStyle = '#01080a'; ctx.fillRect(0, 0, W, H);
  }
  size(); addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => { run = !document.hidden; if (run) requestAnimationFrame(loop); });
  function loop(t) {
    if (!run) return;
    requestAnimationFrame(loop);
    if (t - last < (reduce ? 200 : 33)) return; last = t;
    ctx.fillStyle = 'rgba(1,8,10,0.10)'; ctx.fillRect(0, 0, W, H);
    ctx.font = fs + 'px ui-monospace, monospace';
    for (let i = 0; i < cols; i++) {
      const y = drops[i] * fs;
      const r = Math.random();
      ctx.fillStyle = r > 0.985 ? '#ffd27a' : r > 0.95 ? '#c8fff0' : (i % 7 === 0 ? '#5ef7ff' : '#00ff9c');
      ctx.fillText(CH[(Math.random() * CH.length) | 0], i * fs, y);
      if (y > H && Math.random() > 0.975) drops[i] = 0;
      drops[i] += reduce ? 0.3 : 1;
    }
  }
  requestAnimationFrame(loop);
}
