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

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 w-full text-left">
        {list.map((a, i) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="retro-panel rounded-xl p-3 flex flex-col gap-1.5"
            style={{
              opacity: a.unlocked ? 1 : 0.48,
              borderColor: a.unlocked ? 'var(--main-color)' : 'var(--border-color)',
            }}
          >
            <div className="flex items-center justify-between">
              {a.unlocked ? (
                <Trophy className="w-4 h-4" style={{ color: 'var(--main-color)' }} />
              ) : (
                <Lock className="w-3.5 h-3.5" style={{ color: 'var(--sub-color)' }} />
              )}
              <span
                className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: 'var(--bg-color)',
                  color: a.unlocked ? 'var(--caret-color)' : 'var(--sub-color)',
                }}
              >
                {a.rarity}
              </span>
            </div>
            <div className="text-xs font-bold" style={{ color: 'var(--text-color)' }}>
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
