import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Users, Flame, Swords } from 'lucide-react';

const TIERS = [
  { name: 'Novice', min: 0 },
  { name: 'Apprentice', min: 150 },
  { name: 'Builder', min: 600 },
  { name: 'Senior', min: 1500 },
  { name: 'Principal', min: 3000 },
  { name: 'Legend', min: 6000 },
  { name: 'Mythic', min: 12000 },
];

// Fallback pool if the global leaderboard doesn't have enough entries yet
const FALLBACK_DEVS = [
  { username: 'torvalds', avatarUrl: 'https://avatars.githubusercontent.com/u/1024025?v=4', powerScore: 9800, commits: 2800, streak: 95, tier: 'Legend', topLang: 'C' },
  { username: 'yyx990803', avatarUrl: 'https://avatars.githubusercontent.com/u/499550?v=4', powerScore: 6400, commits: 1650, streak: 48, tier: 'Legend', topLang: 'TypeScript' },
  { username: 'antfu', avatarUrl: 'https://avatars.githubusercontent.com/u/11247099?v=4', powerScore: 7900, commits: 2200, streak: 82, tier: 'Legend', topLang: 'TypeScript' },
  { username: 'gaearon', avatarUrl: 'https://avatars.githubusercontent.com/u/810438?v=4', powerScore: 4200, commits: 920, streak: 26, tier: 'Principal', topLang: 'JavaScript' },
  { username: 'sindresorhus', avatarUrl: 'https://avatars.githubusercontent.com/u/170270?v=4', powerScore: 8600, commits: 2400, streak: 120, tier: 'Legend', topLang: 'TypeScript' },
  { username: 'tiangolo', avatarUrl: 'https://avatars.githubusercontent.com/u/1326112?v=4', powerScore: 5100, commits: 1180, streak: 34, tier: 'Principal', topLang: 'Python' },
];

function computeMatch(me, other) {
  const ratio = (a, b) => {
    const hi = Math.max(a || 0, b || 0, 1);
    const lo = Math.min(a || 0, b || 0);
    return lo / hi;
  };
  let pts = 0;
  if (me.topLang && other.topLang && me.topLang.toLowerCase() === other.topLang.toLowerCase()) pts += 30;
  if (me.tier && other.tier && me.tier.toLowerCase() === other.tier.toLowerCase()) pts += 20;
  pts += ratio(me.powerScore, other.powerScore) * 25;
  pts += ratio(me.streak, other.streak) * 15;
  pts += ratio(me.commits, other.commits) * 10;
  return Math.max(5, Math.min(99, Math.round(pts)));
}

export default function SlideArchetype({ data, onBattle }) {
  const g = data.gamified || {};
  const s = data.stats || {};
  const score = g.powerScore || 0;
  const maxScore = 12000;
  const pct = Math.min(100, Math.round((score / maxScore) * 100));
  const topLang = data.languages?.[0]?.name || 'Code';

  const [candidates, setCandidates] = useState([]);
  const [sourceLabel, setSourceLabel] = useState('global leaderboard');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/leaderboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        const entries = Array.isArray(json?.entries) ? json.entries : [];
        const others = entries.filter(
          (e) => e?.username && e.username.toLowerCase() !== String(data.username || '').toLowerCase()
        );
        if (others.length >= 2) {
          setCandidates(others);
          setSourceLabel('global leaderboard');
        } else {
          setCandidates(
            FALLBACK_DEVS.filter(
              (e) => e.username.toLowerCase() !== String(data.username || '').toLowerCase()
            )
          );
          setSourceLabel('curated legends');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setCandidates(
          FALLBACK_DEVS.filter(
            (e) => e.username.toLowerCase() !== String(data.username || '').toLowerCase()
          )
        );
        setSourceLabel('curated legends');
      });
    return () => {
      cancelled = true;
    };
  }, [data.username]);

  const { twin, rival } = useMemo(() => {
    if (!candidates.length) return { twin: null, rival: null };
    const me = {
      powerScore: score,
      commits: s.totalCommits || 0,
      streak: s.longestStreak || 0,
      tier: g.tier || 'Builder',
      topLang,
    };
    const scored = candidates
      .map((c) => ({ ...c, match: computeMatch(me, c) }))
      .sort((a, b) => b.match - a.match);

    const best = scored[0];
    const opposite = scored.length > 1 ? scored[scored.length - 1] : null;
    return { twin: best, rival: opposite };
  }, [candidates, score, s.totalCommits, s.longestStreak, g.tier, topLang]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 text-center"
    >
      <div className="retro-panel rounded-2xl p-6 sm:p-8 w-full max-w-2xl" style={{ borderColor: 'var(--main-color)' }}>
        <div className="text-[10px] uppercase tracking-[0.26em] mb-2" style={{ color: 'var(--sub-color)' }}>
          class assigned
        </div>
        <h2
          className="font-pixel text-2xl sm:text-4xl tracking-tight"
          style={{ color: 'var(--main-color)' }}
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
        <div className="mt-5">
          <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-color)' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, pct)}%` }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full"
              style={{ backgroundColor: 'var(--main-color)' }}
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

      {/* Dev Twin & Polar Rival Matchmaker */}
      {(twin || rival) && (
        <div className="w-full max-w-2xl">
          <div className="flex items-center justify-between px-1 mb-2 text-[10px] uppercase tracking-[0.2em]" style={{ color: 'var(--sub-color)' }}>
            <span>coding dna matchmaker</span>
            <span>via {sourceLabel}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            {twin && (
              <div
                className="retro-panel rounded-xl p-4 flex items-center gap-3"
                style={{ borderColor: 'var(--main-color)' }}
              >
                {twin.avatarUrl ? (
                  <img
                    src={twin.avatarUrl}
                    alt={twin.username}
                    className="w-11 h-11 rounded-full shrink-0 border"
                    style={{ borderColor: 'var(--main-color)' }}
                  />
                ) : (
                  <div
                    className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center font-bold text-sm"
                    style={{ backgroundColor: 'var(--bg-color)', color: 'var(--main-color)' }}
                  >
                    {twin.username.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider" style={{ color: 'var(--main-color)' }}>
                    <Users className="w-3 h-3" /> dev twin · {twin.match}% match
                  </div>
                  <div className="font-bold text-sm truncate" style={{ color: 'var(--text-color)' }}>
                    @{twin.username}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--sub-color)' }}>
                    {twin.topLang || 'Code'} · {twin.tier || 'Builder'} · {(twin.powerScore || 0).toLocaleString()} pts
                  </div>
                </div>
                {onBattle && (
                  <button
                    onClick={() => onBattle(twin.username)}
                    className="retro-btn px-2.5 py-1.5 rounded-lg text-[10px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    title={`Battle @${twin.username}`}
                  >
                    <Swords className="w-3 h-3" style={{ color: 'var(--main-color)' }} />
                    battle
                  </button>
                )}
              </div>
            )}

            {rival && (
              <div
                className="retro-panel rounded-xl p-4 flex items-center gap-3"
                style={{ borderColor: 'var(--caret-color)' }}
              >
                {rival.avatarUrl ? (
                  <img
                    src={rival.avatarUrl}
                    alt={rival.username}
                    className="w-11 h-11 rounded-full shrink-0 border"
                    style={{ borderColor: 'var(--caret-color)' }}
                  />
                ) : (
                  <div
                    className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center font-bold text-sm"
                    style={{ backgroundColor: 'var(--bg-color)', color: 'var(--caret-color)' }}
                  >
                    {rival.username.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider" style={{ color: 'var(--caret-color)' }}>
                    <Flame className="w-3 h-3" /> polar rival · {rival.match}% match
                  </div>
                  <div className="font-bold text-sm truncate" style={{ color: 'var(--text-color)' }}>
                    @{rival.username}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--sub-color)' }}>
                    {rival.topLang || 'Code'} · {rival.tier || 'Builder'} · {(rival.powerScore || 0).toLocaleString()} pts
                  </div>
                </div>
                {onBattle && (
                  <button
                    onClick={() => onBattle(rival.username)}
                    className="retro-btn px-2.5 py-1.5 rounded-lg text-[10px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    title={`Battle @${rival.username}`}
                  >
                    <Swords className="w-3 h-3" style={{ color: 'var(--caret-color)' }} />
                    battle
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <p className="text-[11px] max-w-lg" style={{ color: 'var(--sub-color)' }}>
        power = commits×1.2 + prs×4 + merged×6 + stars×5 + streak×2.5
      </p>
    </motion.div>
  );
}
