import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck, Flame, GitPullRequest, Star, Users } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';
import { launchPixelConfetti } from '../../lib/confetti';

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
  const { activeTheme } = useTheme();
  const s = data.stats || {};
  const label = s.selectedYear ? `year ${s.selectedYear}` : 'last 365 days';
  const topLang = data.languages?.[0]?.name || null;
  const [guess, setGuess] = useState(null);

  const quizOptions = useMemo(() => {
    if (!topLang) return [];
    const pool = ['TypeScript', 'Python', 'JavaScript', 'Rust', 'Go', 'Java', 'C++'];
    const distractors = pool.filter((l) => l !== topLang).slice(0, 3);
    return [topLang, ...distractors].sort((a, b) => a.localeCompare(b));
  }, [topLang]);

  const wins = [
    s.peakDay ? `peak day: ${s.peakDay.count} commits (${s.peakDay.date})` : null,
    data.repoAnalytics?.topRepos?.[0] ? `top repo: ${data.repoAnalytics.topRepos[0].name} (★${data.repoAnalytics.topRepos[0].stars})` : null,
    s.longestStreak ? `best streak: ${s.longestStreak} days` : null,
    data.prAnalytics?.mergeRate ? `pr merge rate: ${data.prAnalytics.mergeRate}%` : null,
    s.busiestMonth ? `busiest month: ${s.busiestMonth}` : null,
  ].filter(Boolean);

  const metrics = [
    { key: 'commits', val: s.totalCommits || 0, accent: true },
    { key: 'active days', val: s.activeDays || 0, max: 365, icon: CalendarCheck, tint: 'var(--main-color)' },
    { key: 'longest streak', val: s.longestStreak || 0, max: 120, suffix: 'd', icon: Flame, tint: 'var(--caret-color)' },
    { key: 'prs sampled', val: data.prAnalytics?.totalSampled || 0, max: 30, icon: GitPullRequest, tint: 'var(--main-color)' },
    { key: 'total stars', val: data.repoAnalytics?.totalStars || 0, max: 500, icon: Star, tint: 'var(--caret-color)' },
    { key: 'followers', val: data.followers || 0, max: 500, icon: Users, tint: 'var(--main-color)' },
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

      <div className="flex flex-col items-center gap-3">
        {data.avatarUrl && (
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="p-[3px] rounded-full"
            style={{
              background: 'linear-gradient(135deg, var(--main-color), var(--caret-color))',
              boxShadow: '0 0 38px -8px color-mix(in srgb, var(--main-color) 65%, transparent)',
            }}
          >
            <img
              src={data.avatarUrl}
              alt={data.username}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover block"
            />
          </motion.div>
        )}
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--text-color)' }}>
          @{data.username}
        </h2>
        {data.bio && (
          <p className="text-xs sm:text-sm max-w-md" style={{ color: 'var(--sub-color)' }}>
            {data.bio}
          </p>
        )}
      </div>

      {/* Oversized Hero Commit Callout */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.08, duration: 0.45 }}
        className="flex flex-col items-center py-1"
      >
        <div
          className="font-pixel text-5xl sm:text-7xl leading-none tracking-tight"
          style={{
            color: 'var(--main-color)',
            textShadow: '0 0 42px color-mix(in srgb, var(--main-color) 55%, transparent)',
          }}
        >
          <Counter value={s.totalCommits || 0} />
        </div>
        <div className="text-[11px] uppercase tracking-[0.35em] mt-2" style={{ color: 'var(--sub-color)' }}>
          contributions shipped
        </div>
      </motion.div>

      {/* Stylized Telemetry Stat Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 w-full max-w-3xl py-2">
        {metrics.slice(1).map((m, i) => {
          const Icon = m.icon;
          const pct = Math.min(100, Math.max(8, Math.round((m.val / (m.max || 100)) * 100)));
          return (
            <motion.div
              key={m.key}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 + i * 0.06 }}
              className="retro-panel rounded-2xl p-3.5 flex flex-col items-start text-left gap-2 group hover:-translate-y-1 transition-all"
            >
              <div className="w-full flex items-center justify-between">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `color-mix(in srgb, ${m.tint} 16%, transparent)` }}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: m.tint }} />
                </div>
                <span className="text-[9px] tabular-nums opacity-60" style={{ color: 'var(--sub-color)' }}>
                  0{i + 1}
                </span>
              </div>
              <div>
                <div
                  className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums leading-none"
                  style={{ color: 'var(--text-color)' }}
                >
                  <Counter value={m.val} />
                  {m.suffix || ''}
                </div>
                <div className="text-[9px] uppercase tracking-[0.16em] mt-1" style={{ color: 'var(--sub-color)' }}>
                  {m.key}
                </div>
              </div>
              {/* Micro glow gauge bar */}
              <div className="w-full h-1 rounded-full overflow-hidden mt-0.5" style={{ backgroundColor: 'color-mix(in srgb, var(--bg-color) 70%, transparent)' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: m.tint,
                    boxShadow: `0 0 8px color-mix(in srgb, ${m.tint} 65%, transparent)`,
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Guess Your Top Language Mini-Quiz */}
      {topLang && (
        <div className="retro-panel rounded-xl px-4 py-3 w-full max-w-2xl">
          <div className="text-[10px] uppercase tracking-widest mb-2" style={{ color: 'var(--sub-color)' }}>
            {guess
              ? guess === topLang
                ? `nailed it! #1 language is ${topLang}`
                : `plot twist — #1 language is ${topLang}`
              : 'quick guess: what is your #1 language?'}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {quizOptions.map((opt) => {
              const isCorrect = guess && opt === topLang;
              const isWrong = guess === opt && opt !== topLang;
              return (
                <button
                  key={opt}
                  onClick={() => {
                    setGuess(opt);
                    if (opt === topLang) {
                      launchPixelConfetti({ colors: [activeTheme.main, activeTheme.caret, activeTheme.text], count: 44 });
                    }
                  }}
                  className="px-3 py-1 rounded text-xs border cursor-pointer"
                  style={{
                    backgroundColor: isCorrect ? 'var(--main-color)' : 'var(--bg-color)',
                    color: isCorrect ? 'var(--bg-color)' : isWrong ? 'var(--error-color)' : 'var(--text-color)',
                    borderColor: isCorrect ? 'var(--main-color)' : isWrong ? 'var(--error-color)' : 'var(--border-color)',
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Retro Recent Wins Ticker */}
      {wins.length > 0 && (
        <div className="w-full max-w-2xl overflow-hidden rounded-lg border py-1.5" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--sub-alt-color)' }}>
          <div className="retro-marquee text-[10px] uppercase tracking-widest whitespace-nowrap flex gap-8" style={{ color: 'var(--sub-color)' }}>
            {[...wins, ...wins].map((item, idx) => (
              <span key={idx}>
                <span style={{ color: 'var(--main-color)' }}>✦</span> {item}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
