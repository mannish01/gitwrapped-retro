import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

function Counter({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    const duration = 900;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{display.toLocaleString()}</>;
}

export default function SlideOverview({ data }) {
  const s = data.stats || {};
  const label = s.selectedYear ? `year ${s.selectedYear}` : 'last 365 days';

  const metrics = [
    { key: 'commits', val: s.totalCommits || 0, accent: true },
    { key: 'active days', val: s.activeDays || 0 },
    { key: 'longest streak', val: s.longestStreak || 0, suffix: 'd' },
    { key: 'prs sampled', val: data.prAnalytics?.totalSampled || 0 },
    { key: 'total stars', val: data.repoAnalytics?.totalStars || 0 },
    { key: 'followers', val: data.followers || 0 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        01 // {label}
      </p>

      <div className="flex flex-col items-center gap-2">
        {data.avatarUrl && (
          <img
            src={data.avatarUrl}
            alt={data.username}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 object-cover"
            style={{ borderColor: 'var(--main-color)' }}
          />
        )}
        <h2 className="text-2xl sm:text-5xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
          @{data.username}
        </h2>
        {data.bio && (
          <p className="text-xs sm:text-sm max-w-md" style={{ color: 'var(--sub-color)' }}>
            {data.bio}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-2xl">
        {metrics.map((m, i) => (
          <motion.div
            key={m.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="retro-panel rounded-xl p-4"
          >
            <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--sub-color)' }}>
              {m.key}
            </div>
            <div
              className="text-2xl sm:text-3xl font-bold mt-1.5"
              style={{ color: m.accent ? 'var(--main-color)' : 'var(--text-color)' }}
            >
              <Counter value={m.val} />
              {m.suffix || ''}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
