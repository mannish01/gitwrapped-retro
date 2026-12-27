/**
 * Upgraded zero-dependency theme-tinted celebratory confetti burst.
 * Fires twin angled cannons + center pop with rotating rects & diamonds.
 */
export function launchPixelConfetti({ colors = ['#e2b714', '#d1d0c5', '#ffd166'], count = 72 } = {}) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '999';
  document.body.appendChild(canvas);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const origins = [
    { x: W * 0.25, y: H * 0.65, baseAngle: -Math.PI * 0.35 },
    { x: W * 0.75, y: H * 0.65, baseAngle: -Math.PI * 0.65 },
    { x: W * 0.5, y: H * 0.45, baseAngle: -Math.PI * 0.5 },
  ];

  const particles = Array.from({ length: count }).map((_, i) => {
    const o = origins[i % origins.length];
    const spread = 0.85;
    const angle = o.baseAngle + (Math.random() - 0.5) * spread;
    const speed = 5 + Math.random() * 10;
    const shape = Math.random() < 0.35 ? 'diamond' : 'rect';
    return {
      x: o.x,
      y: o.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.5,
      w: 5 + Math.random() * 7,
      h: shape === 'rect' ? 4 + Math.random() * 10 : 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.28,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape,
      life: 1,
      decay: 0.0085 + Math.random() * 0.008,
    };
  });

  const tick = () => {
    ctx.clearRect(0, 0, W, H);
    let alive = false;
    particles.forEach((p) => {
      if (p.life <= 0) return;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.vy += 0.26;
      p.rot += p.vRot;
      p.life -= p.decay;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -p.h / 2);
        ctx.lineTo(p.w / 2, 0);
        ctx.lineTo(0, p.h / 2);
        ctx.lineTo(-p.w / 2, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    if (alive) requestAnimationFrame(tick);
    else canvas.remove();
  };
  requestAnimationFrame(tick);
}
