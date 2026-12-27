import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Trophy, ArrowLeft, Loader2, Flame, Zap, RefreshCw, Search, Swords, Crown } from 'lucide-react';

function LbAvatar({ username, avatarUrl, size = 'md', borderColor = 'var(--border-color)' }) {
  const [broken, setBroken] = useState(false);
  const cls = size === 'lg' ? 'w-14 h-14 sm:w-16 sm:h-16 text-base' : size === 'md' ? 'w-11 h-11 sm:w-12 sm:h-12 text-xs' : 'w-8 h-8 text-[10px]';
  if (avatarUrl && !broken) {
    return (
      <img
        src={avatarUrl}
        alt={username}
        onError={() => setBroken(true)}
        className={`${cls} rounded-xl object-cover shrink-0 border-2`}
        style={{ borderColor }}
      />
    );
  }
  return (
    <div
      className={`${cls} rounded-xl flex items-center justify-center font-bold shrink-0 border-2`}
      style={{ borderColor, backgroundColor: 'var(--bg-color)', color: borderColor }}
    >
      {String(username || '?').slice(0, 2).toUpperCase()}
    </div>
  );
}

export default function LeaderboardView({ onBack, onSelectUser, onBattle }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState('all');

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

  // Derive top language pills from live entries
  const languages = useMemo(() => {
    const counts = {};
    entries.forEach((e) => {
      const l = (e.topLang || '').trim();
      if (l) counts[l] = (counts[l] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^@/, '');
    return entries.filter((e) => {
      if (langFilter !== 'all' && (e.topLang || '').toLowerCase() !== langFilter.toLowerCase()) {
        return false;
      }
      if (q && !e.username.toLowerCase().includes(q) && !(e.topLang || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [entries, search, langFilter]);

  const showPodium = filtered.length >= 2 && !search.trim() && langFilter === 'all';
  const top3 = showPodium ? filtered.slice(0, 3) : [];
  const listEntries = showPodium ? filtered.slice(3) : filtered;

  // Arrange podium slots visually: [#2 left, #1 center, #3 right]
  const podiumOrder = [
    top3[1] ? { item: top3[1], rank: 2, height: 'pt-6', border: 'var(--sub-color)', badge: '#2' } : null,
    top3[0] ? { item: top3[0], rank: 1, height: 'pt-2', border: 'var(--main-color)', badge: '#1' } : null,
    top3[2] ? { item: top3[2], rank: 3, height: 'pt-9', border: 'var(--caret-color)', badge: '#3' } : null,
  ].filter(Boolean);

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

      <div>
        <h2 className="font-pixel text-2xl sm:text-4xl" style={{ color: 'var(--text-color)' }}>
          leader<span style={{ color: 'var(--main-color)' }}>board</span>
        </h2>
        <p className="text-xs max-w-md mx-auto mt-1" style={{ color: 'var(--sub-color)' }}>
          auto-updated whenever a real GitHub profile is unwrapped.
        </p>
      </div>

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
            run any GitHub username on home and you&apos;ll appear here automatically.
          </p>
        </div>
      ) : (
        <div className="w-full flex flex-col gap-4">
          {/* Top 3 Podium */}
          {showPodium && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end w-full pt-2">
              {podiumOrder.map(({ item, rank, height, border, badge }) => (
                <div key={item.username} className={`flex flex-col items-center ${height}`}>
                  <button
                    onClick={() => onSelectUser?.(item.username)}
                    className="w-full retro-panel rounded-2xl p-3 sm:p-4 flex flex-col items-center gap-1.5 hover:bg-[var(--bg-color)] transition-colors cursor-pointer"
                    style={{ borderColor: border }}
                  >
                    <div className="flex items-center gap-1 text-[10px] font-pixel" style={{ color: border }}>
                      {rank === 1 && <Crown className="w-3.5 h-3.5" />}
                      {badge}
                    </div>
                    <LbAvatar
                      username={item.username}
                      avatarUrl={item.avatarUrl}
                      size={rank === 1 ? 'lg' : 'md'}
                      borderColor={border}
                    />
                    <div className="text-[11px] sm:text-xs font-bold truncate max-w-full" style={{ color: 'var(--text-color)' }}>
                      @{item.username}
                    </div>
                    <div className="text-[10px] truncate max-w-full" style={{ color: 'var(--sub-color)' }}>
                      {item.topLang}
                    </div>
                    <div className="text-xs sm:text-sm font-bold tabular-nums mt-0.5" style={{ color: border }}>
                      {(item.powerScore || 0).toLocaleString()}
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Search & Language Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border flex-1 min-w-0"
              style={{ backgroundColor: 'var(--sub-alt-color)', borderColor: 'var(--border-color)' }}
            >
              <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--sub-color)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="search @username or language..."
                className="bg-transparent outline-none text-xs w-full"
                style={{ color: 'var(--text-color)' }}
              />
            </div>

            {languages.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full">
                {['all', ...languages].map((lang) => {
                  const active = langFilter === lang;
                  return (
                    <button
                      key={lang}
                      onClick={() => setLangFilter(lang)}
                      className="px-2.5 py-1 rounded-lg text-[10px] uppercase tracking-wider border cursor-pointer whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: active ? 'var(--main-color)' : 'var(--sub-alt-color)',
                        borderColor: active ? 'var(--main-color)' : 'var(--border-color)',
                        color: active ? 'var(--bg-color)' : 'var(--sub-color)',
                      }}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Rankings List */}
          {listEntries.length === 0 && !showPodium ? (
            <div className="retro-panel rounded-xl p-6 text-xs" style={{ color: 'var(--sub-color)' }}>
              no developers match &ldquo;{search || langFilter}&rdquo;.
            </div>
          ) : listEntries.length > 0 ? (
            <div className="w-full retro-panel rounded-2xl overflow-hidden text-left">
              <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {listEntries.map((item) => {
                  const rank = entries.findIndex((e) => e.username === item.username) + 1;
                  const isTop3 = rank <= 3;
                  return (
                    <div
                      key={item.username}
                      className="w-full flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 hover:bg-[var(--bg-color)] transition-colors"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <span
                        className="w-7 text-xs font-pixel shrink-0"
                        style={{ color: isTop3 ? 'var(--main-color)' : 'var(--sub-color)' }}
                      >
                        #{rank}
                      </span>

                      <button
                        onClick={() => onSelectUser?.(item.username)}
                        className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <LbAvatar
                          username={item.username}
                          avatarUrl={item.avatarUrl}
                          size="sm"
                          borderColor={isTop3 ? 'var(--main-color)' : 'var(--border-color)'}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--text-color)' }}>
                            @{item.username}
                          </div>
                          <div className="text-[10px] flex items-center gap-1.5 truncate" style={{ color: 'var(--sub-color)' }}>
                            <span>{item.tier}</span>
                            <span>·</span>
                            <span>{item.topLang}</span>
                          </div>
                        </div>
                      </button>

                      <div className="hidden sm:flex items-center gap-3 text-[11px] shrink-0" style={{ color: 'var(--sub-color)' }}>
                        <span className="inline-flex items-center gap-1">
                          <Zap className="w-3 h-3" style={{ color: 'var(--main-color)' }} /> {(item.commits || 0).toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3 h-3" style={{ color: 'var(--caret-color)' }} /> {item.streak || 0}d
                        </span>
                      </div>

                      <div className="text-xs sm:text-sm font-bold tabular-nums shrink-0 pl-1" style={{ color: 'var(--main-color)' }}>
                        {(item.powerScore || 0).toLocaleString()}
                      </div>

                      {onBattle && (
                        <button
                          onClick={() => onBattle(item.username)}
                          className="retro-btn p-1.5 rounded-lg shrink-0 cursor-pointer"
                          title={`Battle @${item.username}`}
                        >
                          <Swords className="w-3.5 h-3.5" style={{ color: 'var(--caret-color)' }} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </motion.div>
  );
}
