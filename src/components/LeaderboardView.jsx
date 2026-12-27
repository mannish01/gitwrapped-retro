import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, ArrowLeft, Loader2, Flame, Zap, RefreshCw } from 'lucide-react';

export default function LeaderboardView({ onBack, onSelectUser }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBoard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/leaderboard');
      const ctype = res.headers.get('content-type') || '';
      if (!res.ok || !ctype.includes('application/json')) {
        throw new Error('Leaderboard endpoint unavailable on this host.');
      }
      const json = await res.json();
      setEntries(Array.isArray(json.entries) ? json.entries : []);
    } catch (err) {
      setError(err.message || 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-3xl mx-auto flex flex-col items-center gap-5 text-center py-4"
    >
      <div className="w-full flex items-center justify-between">
        <button onClick={onBack} className="retro-btn px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5" /> back
        </button>
        <span className="text-[11px] uppercase tracking-[0.25em]" style={{ color: 'var(--main-color)' }}>
          community // top devs
        </span>
        <button onClick={fetchBoard} className="retro-btn p-1.5 rounded-lg cursor-pointer" title="Refresh leaderboard">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <h2 className="font-pixel text-2xl sm:text-4xl" style={{ color: 'var(--text-color)' }}>
        leader<span style={{ color: 'var(--main-color)' }}>board</span>
      </h2>
      <p className="text-xs max-w-md" style={{ color: 'var(--sub-color)' }}>
        opt-in public ranking of developers who submitted their card from card studio.
      </p>

      {loading ? (
        <div className="py-12 flex items-center gap-2 text-xs" style={{ color: 'var(--sub-color)' }}>
          <Loader2 className="w-4 h-4 animate-spin" /> loading rankings...
        </div>
      ) : error ? (
        <div className="retro-panel rounded-xl p-6 text-xs" style={{ color: 'var(--sub-color)' }}>
          {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="retro-panel rounded-xl p-8 space-y-2 max-w-md w-full">
          <Trophy className="w-8 h-8 mx-auto opacity-50" style={{ color: 'var(--main-color)' }} />
          <div className="text-sm font-bold" style={{ color: 'var(--text-color)' }}>
            no entries yet — claim #1!
          </div>
          <p className="text-xs" style={{ color: 'var(--sub-color)' }}>
            unwrap your profile and click <strong>submit rank</strong> on the last slide.
          </p>
        </div>
      ) : (
        <div className="w-full retro-panel rounded-2xl overflow-hidden text-left">
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {entries.map((item, idx) => {
              const rank = idx + 1;
              const isTop3 = rank <= 3;
              return (
                <button
                  key={item.username}
                  onClick={() => onSelectUser?.(item.username)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--bg-color)] transition-colors cursor-pointer"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span
                    className="w-7 text-xs font-pixel shrink-0"
                    style={{ color: isTop3 ? 'var(--main-color)' : 'var(--sub-color)' }}
                  >
                    #{rank}
                  </span>

                  {item.avatarUrl ? (
                    <img
                      src={item.avatarUrl}
                      alt={item.username}
                      className="w-8 h-8 rounded-lg object-cover shrink-0 border"
                      style={{ borderColor: isTop3 ? 'var(--main-color)' : 'var(--border-color)' }}
                    />
                  ) : (
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0 border"
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--main-color)' }}
                    >
                      {item.username.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--text-color)' }}>
                      @{item.username}
                    </div>
                    <div className="text-[10px] flex items-center gap-2" style={{ color: 'var(--sub-color)' }}>
                      <span>{item.tier}</span>
                      <span>·</span>
                      <span>{item.topLang}</span>
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center gap-4 text-[11px] shrink-0" style={{ color: 'var(--sub-color)' }}>
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-3 h-3" style={{ color: 'var(--main-color)' }} /> {item.commits.toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3 h-3" style={{ color: 'var(--caret-color)' }} /> {item.streak}d
                    </span>
                  </div>

                  <div className="text-xs sm:text-sm font-bold tabular-nums shrink-0 pl-2" style={{ color: 'var(--main-color)' }}>
                    {item.powerScore.toLocaleString()}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
