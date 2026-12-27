import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Play, RotateCcw, Gamepad2 } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';
import { playBeep } from '../../lib/sfx';

const ROWS = 7;
const COLS = 28; // compact 28-week arcade arena

export default function SlideArcade({ data }) {
  const { activeTheme, sfxEnabled } = useTheme();
  const canvasRef = useRef(null);
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'over' | 'win'
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    try {
      return parseInt(localStorage.getItem('gw_snake_hi') || '0', 10);
    } catch {
      return 0;
    }
  });

  // Build initial food map from user's real contribution calendar
  const seedCells = useMemo(() => {
    const days = (data.calendar || []).slice(-COLS * ROWS);
    const map = new Map();
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        const d = days[x * ROWS + y];
        if (d && d.count > 0) map.set(`${x},${y}`, Math.min(4, d.count));
      }
    }
    if (map.size < 8) {
      // Ensure fun playable arena even for empty accounts
      [[6, 2], [10, 4], [14, 1], [18, 5], [22, 3], [8, 5], [16, 2], [24, 1]].forEach(([x, y]) =>
        map.set(`${x},${y}`, 2)
      );
    }
    return map;
  }, [data.calendar]);

  const stateRef = useRef({
    snake: [{ x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: new Map(seedCells),
    score: 0,
  });

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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
    const cellSize = Math.floor(Math.min((W - 16) / COLS, (H - 16) / ROWS));
    const offsetX = Math.floor((W - cellSize * COLS) / 2);
    const offsetY = Math.floor((H - cellSize * ROWS) / 2);

    ctx.clearRect(0, 0, W, H);

    const { snake, food } = stateRef.current;

    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        const px = offsetX + x * cellSize;
        const py = offsetY + y * cellSize;
        const key = `${x},${y}`;
        const f = food.get(key);
        ctx.fillStyle = activeTheme.bg;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
        ctx.globalAlpha = 1;
        if (f) {
          ctx.globalAlpha = 0.38 + f * 0.15;
          ctx.fillStyle = activeTheme.main;
          ctx.fillRect(px + 3, py + 3, cellSize - 6, cellSize - 6);
          ctx.globalAlpha = 1;
        }
      }
    }

    snake.forEach((seg, idx) => {
      const px = offsetX + seg.x * cellSize;
      const py = offsetY + seg.y * cellSize;
      ctx.fillStyle = idx === 0 ? activeTheme.caret : activeTheme.text;
      ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
    });
  }, [activeTheme]);

  const startGame = useCallback(() => {
    stateRef.current = {
      snake: [{ x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: new Map(seedCells),
      score: 0,
    };
    setScore(0);
    setStatus('playing');
    if (sfxEnabled) playBeep(520, 0.06, 'triangle', 0.04);
  }, [seedCells, sfxEnabled]);

  useEffect(() => {
    draw();
  }, [draw, status]);

  useEffect(() => {
    if (status !== 'playing') return;

    const onKey = (e) => {
      const k = e.key.toLowerCase();
      const { dir } = stateRef.current;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        e.stopPropagation();
      }
      if ((k === 'arrowup' || k === 'w') && dir.y !== 1) stateRef.current.nextDir = { x: 0, y: -1 };
      else if ((k === 'arrowdown' || k === 's') && dir.y !== -1) stateRef.current.nextDir = { x: 0, y: 1 };
      else if ((k === 'arrowleft' || k === 'a') && dir.x !== 1) stateRef.current.nextDir = { x: -1, y: 0 };
      else if ((k === 'arrowright' || k === 'd') && dir.x !== -1) stateRef.current.nextDir = { x: 1, y: 0 };
    };

    window.addEventListener('keydown', onKey, true);
    const id = setInterval(() => {
      const st = stateRef.current;
      st.dir = st.nextDir;
      const head = {
        x: (st.snake[0].x + st.dir.x + COLS) % COLS,
        y: (st.snake[0].y + st.dir.y + ROWS) % ROWS,
      };

      if (st.snake.some((s) => s.x === head.x && s.y === head.y)) {
        setStatus('over');
        if (sfxEnabled) playBeep(160, 0.18, 'sawtooth', 0.04);
        return;
      }

      st.snake.unshift(head);
      const key = `${head.x},${head.y}`;
      if (st.food.has(key)) {
        const pts = st.food.get(key) * 10;
        st.food.delete(key);
        st.score += pts;
        setScore(st.score);
        if (st.score > highScore) {
          setHighScore(st.score);
          try {
            localStorage.setItem('gw_snake_hi', String(st.score));
          } catch {
            // ignore
          }
        }
        if (sfxEnabled) playBeep(740, 0.04, 'square', 0.025);
        if (st.food.size === 0) setStatus('win');
      } else {
        st.snake.pop();
      }
      draw();
    }, 115);

    return () => {
      window.removeEventListener('keydown', onKey, true);
      clearInterval(id);
    };
  }, [status, draw, highScore, sfxEnabled]);

  const steer = (nx, ny) => {
    const { dir } = stateRef.current;
    if (nx !== 0 && dir.x !== -nx) stateRef.current.nextDir = { x: nx, y: 0 };
    if (ny !== 0 && dir.y !== -ny) stateRef.current.nextDir = { x: 0, y: ny };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        arcade // commit snake
      </p>
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        Eat Your <span style={{ color: 'var(--main-color)' }}>Contributions</span>
      </h2>

      <div className="flex items-center gap-6 text-xs">
        <span>
          score: <strong style={{ color: 'var(--main-color)' }}>{score}</strong>
        </span>
        <span>
          best: <strong style={{ color: 'var(--caret-color)' }}>{highScore}</strong>
        </span>
        <span style={{ color: 'var(--sub-color)' }}>WASD / Arrows</span>
      </div>

      <div className="relative w-full retro-panel rounded-2xl overflow-hidden p-3" style={{ maxWidth: '720px' }}>
        <canvas ref={canvasRef} className="w-full block rounded-xl" style={{ height: '215px' }} />

        {status !== 'playing' && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 backdrop-blur-sm"
            style={{ backgroundColor: 'rgba(0,0,0,0.38)' }}
          >
            <div className="font-pixel text-base sm:text-lg" style={{ color: 'var(--main-color)' }}>
              {status === 'idle' && 'READY PLAYER 1'}
              {status === 'over' && 'GAME OVER'}
              {status === 'win' && 'BOARD CLEARED!'}
            </div>
            <button
              onClick={startGame}
              className="retro-btn-primary px-5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              {status === 'idle' ? <Play className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
              {status === 'idle' ? 'start game' : 'play again'}
            </button>
          </div>
        )}
      </div>

      {/* Touch / Click D-Pad for mobile */}
      <div className="flex items-center gap-2 sm:hidden">
        <button onClick={() => steer(-1, 0)} className="retro-btn px-3 py-2 rounded text-xs">←</button>
        <button onClick={() => steer(0, -1)} className="retro-btn px-3 py-2 rounded text-xs">↑</button>
        <button onClick={() => steer(0, 1)} className="retro-btn px-3 py-2 rounded text-xs">↓</button>
        <button onClick={() => steer(1, 0)} className="retro-btn px-3 py-2 rounded text-xs">→</button>
      </div>

      <p className="text-[10px] flex items-center gap-1.5" style={{ color: 'var(--sub-color)' }}>
        <Gamepad2 className="w-3.5 h-3.5" /> wrapping walls enabled — eat your own green squares from the last 28 weeks
      </p>
    </motion.div>
  );
}
