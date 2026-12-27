import React, { useEffect, useRef } from 'react';
import { useTheme } from '../lib/ThemeContext';

function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 226, g: 183, b: 20 };
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 226, g: 183, b: 20 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

/**
 * Living theme-reactive ambient backdrop for the Wrapped experience.
 * Renders drifting plasma orbs, twinkling pixel stars, and a subtle
 * moving synth-grid horizon tuned to the active Monkeytype theme.
 */
export default function WrappedBackdrop({ slideIndex = 0 }) {
  const { activeTheme } = useTheme();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const main = hexToRgb(activeTheme.main);
    const caret = hexToRgb(activeTheme.caret);
    const sub = hexToRgb(activeTheme.sub);

    const stars = Array.from({ length: 55 }).map(() => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() < 0.7 ? 2 : 3,
      phase: Math.random() * Math.PI * 2,
      speed: 0.00018 + Math.random() * 0.00035,
    }));

    let rafId;
    const start = performance.now();

    const draw = (now) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth;
      const H = window.innerHeight;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Drifting glowing plasma orbs shifting gently with chapter index
      const shift = slideIndex * 0.65;
      const orb1X = W * (0.22 + 0.16 * Math.sin(t * 0.3 + shift));
      const orb1Y = H * (0.26 + 0.14 * Math.cos(t * 0.25 + shift));
      const g1 = ctx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, Math.max(W, H) * 0.38);
      g1.addColorStop(0, `rgba(${main.r},${main.g},${main.b},0.18)`);
      g1.addColorStop(1, `rgba(${main.r},${main.g},${main.b},0)`);
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      const orb2X = W * (0.78 + 0.14 * Math.cos(t * 0.28 + shift * 1.2));
      const orb2Y = H * (0.74 + 0.12 * Math.sin(t * 0.22 + shift));
      const g2 = ctx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, Math.max(W, H) * 0.36);
      g2.addColorStop(0, `rgba(${caret.r},${caret.g},${caret.b},0.16)`);
      g2.addColorStop(1, `rgba(${caret.r},${caret.g},${caret.b},0)`);
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);

      // Subtle retro perspective horizon grid along the bottom 28%
      const horizonY = H * 0.72;
      ctx.strokeStyle = `rgba(${sub.r},${sub.g},${sub.b},0.13)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      // Vertical vanishing lines
      for (let i = -8; i <= 8; i++) {
        ctx.moveTo(W * 0.5 + i * 48, horizonY);
        ctx.lineTo(W * 0.5 + i * 190, H);
      }
      // Horizontal scrolling lines
      const offset = (t * 0.28) % 1;
      for (let j = 0; j < 7; j++) {
        const p = (j + offset) / 7;
        const y = horizonY + Math.pow(p, 2.2) * (H - horizonY);
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();

      // Twinkling pixel starfield
      stars.forEach((s) => {
        s.y -= s.speed;
        if (s.y < 0) {
          s.y = 1;
          s.x = Math.random();
        }
        const alpha = 0.18 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.4 + s.phase));
        ctx.fillStyle = `rgba(${main.r},${main.g},${main.b},${alpha})`;
        ctx.fillRect(Math.round(s.x * W), Math.round(s.y * H), s.size, s.size);
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [activeTheme, slideIndex]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-[-1]"
      aria-hidden="true"
    />
  );
}
