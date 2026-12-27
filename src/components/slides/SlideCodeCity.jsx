import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, RotateCw, Play, Pause, Sparkles } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';
import { playSwitch } from '../../lib/sfx';

function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 226, g: 183, b: 20 };
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 226, g: 183, b: 20 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mixRgb(a, b, t) {
  const c = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * c),
    g: Math.round(a.g + (b.g - a.g) * c),
    b: Math.round(a.b + (b.b - a.b) * c),
  };
}

function rgb({ r, g, b }, a = 1) {
  return a === 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function SlideCodeCity({ data }) {
  const { activeTheme, sfxEnabled } = useTheme();
  const canvasRef = useRef(null);
  const hitTargetsRef = useRef([]);

  const [rotation, setRotation] = useState(0);
  const [animateWave, setAnimateWave] = useState(true);
  const [beacon, setBeacon] = useState(true);
  const [hovered, setHovered] = useState(null);

  const { grid, weeks, maxCount, peakDay, total } = useMemo(() => {
    const days = data.calendar || [];
    const cols = [];
    for (let i = 0; i < days.length; i += 7) cols.push(days.slice(i, i + 7));
    const trimmed = cols.slice(Math.max(0, cols.length - 53));

    let max = 1;
    let peak = null;
    let sum = 0;
    const cells = [];

    trimmed.forEach((week, wIdx) => {
      week.forEach((day, dIdx) => {
        sum += day.count;
        if (day.count > max) max = day.count;
        if (!peak || day.count > peak.count) peak = day;
        cells.push({ w: wIdx, d: dIdx, date: day.date, count: day.count, weekday: day.weekday });
      });
    });

    return { grid: cells, weeks: trimmed.length || 1, maxCount: max, peakDay: peak, total: sum };
  }, [data.calendar]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mainRgb = hexToRgb(activeTheme.main);
    const caretRgb = hexToRgb(activeTheme.caret);
    const bgRgb = hexToRgb(activeTheme.bg);
    const subRgb = hexToRgb(activeTheme.sub);
    const subAltRgb = hexToRgb(activeTheme.subAlt);

    let rafId;
    const startTime = performance.now();

    const draw = (now) => {
      const elapsed = (now - startTime) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const W = rect.width;
      const H = rect.height;
      ctx.clearRect(0, 0, W, H);

      const isRot = rotation % 2 === 1;
      const cols = isRot ? 7 : weeks;
      const rows = isRot ? weeks : 7;
      const span = cols + rows;
      const tileW = Math.min((W * 0.9) / (span * 0.55), 18);
      const tileH = tileW * 0.52;
      const maxTowerH = Math.min(H * 0.5, 145);

      const cx = (cols - 1) / 2;
      const cy = (rows - 1) / 2;
      const originX = W * 0.5;
      const originY = H * 0.69 - (rows - cols) * tileH * 0.11;

      const project = (x, y) => ({
        sx: originX + (x - cx - (y - cy)) * tileW * 0.55,
        sy: originY + (x - cx + (y - cy)) * tileH * 0.55,
      });

      // Baseplate
      const p0 = project(-0.6, -0.6);
      const p1 = project(cols - 0.4, -0.6);
      const p2 = project(cols - 0.4, rows - 0.4);
      const p3 = project(-0.6, rows - 0.4);
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy + 4);
      ctx.lineTo(p1.sx, p1.sy + 4);
      ctx.lineTo(p2.sx, p2.sy + 4);
      ctx.lineTo(p3.sx, p3.sy + 4);
      ctx.closePath();
      ctx.fillStyle = rgb(subAltRgb, 0.92);
      ctx.fill();
      ctx.strokeStyle = rgb(subRgb, 0.45);
      ctx.lineWidth = 1;
      ctx.stroke();

      const mapped = grid.map((cell) => {
        let gx = cell.w;
        let gy = cell.d;
        if (rotation === 1) {
          gx = 6 - cell.d;
          gy = cell.w;
        } else if (rotation === 2) {
          gx = weeks - 1 - cell.w;
          gy = 6 - cell.d;
        } else if (rotation === 3) {
          gx = cell.d;
          gy = weeks - 1 - cell.w;
        }
        return { ...cell, gx, gy, depth: gx + gy };
      });
      mapped.sort((a, b) => a.depth - b.depth || a.gx - b.gx);

      const hits = [];
      mapped.forEach((cell) => {
        const { sx, sy } = project(cell.gx, cell.gy);
        const norm = cell.count > 0 ? Math.pow(cell.count / maxCount, 0.72) : 0;
        const wave = Math.sin(elapsed * 2.2 - cell.w * 0.25 + cell.d * 0.4) * 0.5 + 0.5;
        const baseH = cell.count === 0 ? 2 : 5 + norm * maxTowerH;
        const towerH = animateWave && cell.count > 0 ? baseH + wave * 4 * norm : baseH;
        const isPeak = peakDay && cell.date === peakDay.date && cell.count > 0;
        const isHover = hovered && hovered.date === cell.date;

        const hw = tileW * 0.48;
        const hh = tileH * 0.48;

        let topC;
        let leftC;
        let rightC;
        if (cell.count === 0) {
          topC = mixRgb(bgRgb, subRgb, 0.28);
          leftC = mixRgb(bgRgb, subRgb, 0.16);
          rightC = mixRgb(bgRgb, subRgb, 0.22);
        } else if (isHover || (beacon && isPeak)) {
          topC = mixRgb(caretRgb, { r: 255, g: 255, b: 255 }, 0.25);
          leftC = mixRgb(caretRgb, bgRgb, 0.24);
          rightC = mixRgb(caretRgb, bgRgb, 0.42);
        } else {
          const base = mixRgb(subRgb, mainRgb, 0.25 + norm * 0.75);
          topC = mixRgb(base, { r: 255, g: 255, b: 255 }, 0.18 * norm);
          leftC = mixRgb(base, bgRgb, 0.26);
          rightC = mixRgb(base, bgRgb, 0.46);
        }

        // Top
        ctx.beginPath();
        ctx.moveTo(sx, sy - towerH - hh);
        ctx.lineTo(sx + hw, sy - towerH);
        ctx.lineTo(sx, sy - towerH + hh);
        ctx.lineTo(sx - hw, sy - towerH);
        ctx.closePath();
        ctx.fillStyle = rgb(topC);
        ctx.fill();

        // Left
        ctx.beginPath();
        ctx.moveTo(sx - hw, sy - towerH);
        ctx.lineTo(sx, sy - towerH + hh);
        ctx.lineTo(sx, sy + hh);
        ctx.lineTo(sx - hw, sy);
        ctx.closePath();
        ctx.fillStyle = rgb(leftC);
        ctx.fill();

        // Right
        ctx.beginPath();
        ctx.moveTo(sx + hw, sy - towerH);
        ctx.lineTo(sx, sy - towerH + hh);
        ctx.lineTo(sx, sy + hh);
        ctx.lineTo(sx + hw, sy);
        ctx.closePath();
        ctx.fillStyle = rgb(rightC);
        ctx.fill();

        if (beacon && isPeak) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4);
          ctx.beginPath();
          ctx.moveTo(sx, sy - towerH - hh);
          ctx.lineTo(sx, sy - towerH - hh - 26 - pulse * 9);
          ctx.strokeStyle = rgb(caretRgb, 0.7);
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(sx, sy - towerH - hh - 28 - pulse * 9, 2.5 + pulse * 1.2, 0, Math.PI * 2);
          ctx.fillStyle = rgb(caretRgb, 0.95);
          ctx.fill();
        }

        hits.push({ ...cell, sx, topY: sy - towerH - hh, bottomY: sy + hh, hw: Math.max(hw, 5) });
      });

      hitTargetsRef.current = hits;
      if (animateWave || beacon) rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [grid, weeks, maxCount, peakDay, rotation, animateWave, beacon, hovered, activeTheme]);

  const handleMove = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const targets = hitTargetsRef.current;
    let found = null;
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      if (Math.abs(mx - t.sx) <= t.hw && my >= t.topY - 6 && my <= t.bottomY + 2) {
        found = t;
        break;
      }
    }
    setHovered(found);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-3 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        02 // contribution skyline
      </p>
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        Your Year as a <span style={{ color: 'var(--main-color)' }}>3D Code City</span>
      </h2>
      <p className="text-xs max-w-lg" style={{ color: 'var(--sub-color)' }}>
        each tower is one day of commits. hover any building to inspect, or press <span style={{ color: 'var(--text-color)' }}>[t]</span> to repaint the skyline live.
      </p>

      <div
        className="relative w-full retro-panel rounded-xl overflow-hidden mt-1"
        style={{ height: 'clamp(290px, 47vh, 420px)' }}
      >
        <canvas
          ref={canvasRef}
          onMouseMove={handleMove}
          onMouseLeave={() => setHovered(null)}
          className="w-full h-full block cursor-crosshair"
        />

        {/* HUD left */}
        <div
          className="absolute top-3 left-3 text-left text-[10px] sm:text-xs px-2.5 py-1.5 rounded border pointer-events-none"
          style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)', color: 'var(--sub-color)' }}
        >
          <div>
            total: <span style={{ color: 'var(--text-color)' }}>{total.toLocaleString()}</span> commits
          </div>
          <div>
            angle: <span style={{ color: 'var(--main-color)' }}>{rotation * 90}°</span> iso
          </div>
        </div>

        {/* HUD right */}
        {hovered ? (
          <div
            className="absolute top-3 right-3 text-right text-[10px] sm:text-xs px-2.5 py-1.5 rounded border pointer-events-none"
            style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--main-color)', color: 'var(--text-color)' }}
          >
            <div className="font-bold" style={{ color: 'var(--main-color)' }}>
              {hovered.count} {hovered.count === 1 ? 'commit' : 'commits'}
            </div>
            <div style={{ color: 'var(--sub-color)' }}>
              {WEEKDAYS[hovered.weekday]} · {hovered.date}
            </div>
          </div>
        ) : peakDay ? (
          <div
            className="absolute top-3 right-3 text-right text-[10px] sm:text-xs px-2.5 py-1.5 rounded border pointer-events-none"
            style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)', color: 'var(--sub-color)' }}
          >
            <div>
              peak: <span style={{ color: 'var(--caret-color)' }}>{peakDay.count}</span> commits
            </div>
            <div>{peakDay.date}</div>
          </div>
        ) : null}

        {/* Controls */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          <button
            onClick={() => {
              setRotation((r) => (r + 3) % 4);
              if (sfxEnabled) playSwitch();
            }}
            className="retro-btn px-2.5 py-1 rounded text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> -90°
          </button>
          <button
            onClick={() => {
              setRotation((r) => (r + 1) % 4);
              if (sfxEnabled) playSwitch();
            }}
            className="retro-btn px-2.5 py-1 rounded text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" /> +90°
          </button>
          <button
            onClick={() => setAnimateWave((w) => !w)}
            className="retro-btn px-2.5 py-1 rounded text-[11px] flex items-center gap-1 cursor-pointer"
            style={animateWave ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
          >
            {animateWave ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} wave
          </button>
          <button
            onClick={() => setBeacon((b) => !b)}
            className="retro-btn px-2.5 py-1 rounded text-[11px] flex items-center gap-1 cursor-pointer"
            style={beacon ? { borderColor: 'var(--caret-color)', color: 'var(--caret-color)' } : undefined}
          >
            <Sparkles className="w-3.5 h-3.5" /> beacon
          </button>
        </div>
      </div>
    </motion.div>
  );
}
