import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, Lock } from 'lucide-react';

export default function SlideAchievements({ data }) {
  const list = data.gamified?.achievements || [];
  const unlockedCount = list.filter((a) => a.unlocked).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        07 // achievements
      </p>
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        <span style={{ color: 'var(--main-color)' }}>{unlockedCount}</span> / {list.length} Unlocked
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 w-full text-left">
        {list.map((a, i) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="retro-panel rounded-2xl p-4 flex flex-col gap-2 transition-transform hover:-translate-y-0.5"
            style={{
              opacity: a.unlocked ? 1 : 0.4,
              borderColor: a.unlocked ? 'color-mix(in srgb, var(--main-color) 65%, transparent)' : 'color-mix(in srgb, var(--border-color) 55%, transparent)',
              boxShadow: a.unlocked ? '0 10px 28px -16px color-mix(in srgb, var(--main-color) 45%, transparent)' : 'none',
            }}
          >
            <div className="flex items-center justify-between">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: a.unlocked ? 'color-mix(in srgb, var(--main-color) 16%, transparent)' : 'color-mix(in srgb, var(--bg-color) 60%, transparent)',
                }}
              >
                {a.unlocked ? (
                  <Trophy className="w-4 h-4" style={{ color: 'var(--main-color)' }} />
                ) : (
                  <Lock className="w-3.5 h-3.5" style={{ color: 'var(--sub-color)' }} />
                )}
              </div>
              <span
                className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-color) 65%, transparent)',
                  color: a.unlocked ? 'var(--caret-color)' : 'var(--sub-color)',
                }}
              >
                {a.rarity}
              </span>
            </div>
            <div className="text-xs font-bold mt-0.5" style={{ color: 'var(--text-color)' }}>
              {a.title}
            </div>
            <div className="text-[10px] leading-snug" style={{ color: 'var(--sub-color)' }}>
              {a.desc}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
