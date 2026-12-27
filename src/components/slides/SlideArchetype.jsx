import React, { useState } from 'react';
import { motion } from 'framer-motion';

const TIERS = [
  { name: 'Novice', min: 0 },
  { name: 'Apprentice', min: 150 },
  { name: 'Builder', min: 600 },
  { name: 'Senior', min: 1500 },
  { name: 'Principal', min: 3000 },
  { name: 'Legend', min: 6000 },
  { name: 'Mythic', min: 12000 },
];

export default function SlideArchetype({ data }) {
  const g = data.gamified || {};
  const baseScore = g.powerScore || 0;
  const [extraCommits, setExtraCommits] = useState(0);
  const [extraPRs, setExtraPRs] = useState(0);
  const [extraStreak, setExtraStreak] = useState(0);
  const score = Math.round(baseScore + extraCommits * 1.2 + extraPRs * 10 + extraStreak * 2.5);
  const maxScore = 12000;
  const pct = Math.min(100, Math.round((score / maxScore) * 100));
  const projectedTier = [...TIERS].reverse().find((t) => score >= t.min)?.name || 'Novice';

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 text-center"
    >
      <div
        className="w-full max-w-2xl rounded-[22px] p-[2px]"
        style={{
          background: 'linear-gradient(135deg, var(--main-color), var(--caret-color), transparent 70%)',
          boxShadow: '0 18px 48px -20px color-mix(in srgb, var(--main-color) 55%, transparent)',
        }}
      >
        <div className="retro-panel rounded-[20px] p-7 sm:p-9 w-full">
          <div className="text-[10px] uppercase tracking-[0.26em] mb-2" style={{ color: 'var(--sub-color)' }}>
            class assigned
          </div>
          <h2
            className="font-pixel text-2xl sm:text-4xl tracking-tight"
            style={{
              color: 'var(--main-color)',
              textShadow: '0 0 28px color-mix(in srgb, var(--main-color) 45%, transparent)',
            }}
          >
            {g.archetype || 'The Developer'}
          </h2>
          <div className="mt-4 flex items-center justify-center gap-6 text-sm">
            <div>
              <span style={{ color: 'var(--sub-color)' }}>tier: </span>
              <span className="font-bold" style={{ color: 'var(--caret-color)' }}>{g.tier}</span>
            </div>
            <div>
              <span style={{ color: 'var(--sub-color)' }}>power: </span>
              <span className="font-bold" style={{ color: 'var(--text-color)' }}>{score.toLocaleString()}</span>
            </div>
          </div>

          {/* Tier Progress Bar */}
          <div className="mt-6">
            <div className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'color-mix(in srgb, var(--bg-color) 75%, transparent)' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(4, pct)}%` }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full"
                style={{
                  background: 'linear-gradient(90deg, var(--main-color), var(--caret-color))',
                  boxShadow: '0 0 14px color-mix(in srgb, var(--main-color) 55%, transparent)',
                }}
              />
            </div>
            <div className="grid grid-cols-7 gap-1 mt-2 text-[9px] sm:text-[10px]">
              {TIERS.map((t) => {
                const reached = score >= t.min;
                return (
                  <div
                    key={t.name}
                    className="truncate"
                    style={{ color: reached ? 'var(--main-color)' : 'var(--sub-color)' }}
                  >
                    {t.name}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] max-w-lg" style={{ color: 'var(--sub-color)' }}>
        power = commits×1.2 + prs×4 + merged×6 + stars×5 + streak×2.5
      </p>

      {/* Interactive Goal / Tier Simulator */}
      <div className="retro-panel rounded-xl p-4 w-full max-w-2xl text-left space-y-2.5">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
          <span style={{ color: 'var(--sub-color)' }}>tier goal simulator</span>
          <span style={{ color: 'var(--main-color)' }}>
            projected: {projectedTier} ({score.toLocaleString()})
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
          <label className="space-y-1">
            <div className="flex justify-between">
              <span style={{ color: 'var(--sub-color)' }}>+commits</span>
              <span style={{ color: 'var(--text-color)' }}>+{extraCommits}</span>
            </div>
            <input type="range" min="0" max="1500" step="25" value={extraCommits} onChange={(e) => setExtraCommits(Number(e.target.value))} className="w-full accent-[var(--main-color)] cursor-pointer" />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between">
              <span style={{ color: 'var(--sub-color)' }}>+prs merged</span>
              <span style={{ color: 'var(--text-color)' }}>+{extraPRs}</span>
            </div>
            <input type="range" min="0" max="100" step="2" value={extraPRs} onChange={(e) => setExtraPRs(Number(e.target.value))} className="w-full accent-[var(--main-color)] cursor-pointer" />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between">
              <span style={{ color: 'var(--sub-color)' }}>+streak days</span>
              <span style={{ color: 'var(--text-color)' }}>+{extraStreak}</span>
            </div>
            <input type="range" min="0" max="180" step="5" value={extraStreak} onChange={(e) => setExtraStreak(Number(e.target.value))} className="w-full accent-[var(--main-color)] cursor-pointer" />
          </label>
        </div>
      </div>
    </motion.div>
  );
}
