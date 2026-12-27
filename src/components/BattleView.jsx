import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { Swords, Trophy, Loader2, AlertTriangle, ArrowLeft, Download, Check, Link2, Share2 } from 'lucide-react';
import { fetchGitHubWrapped } from '../lib/githubApi';
import { useTheme } from '../lib/ThemeContext';
import { playWarp } from '../lib/sfx';

export default function BattleView({ token, onBack, initialUsers = null }) {
  const { activeTheme, sfxEnabled } = useTheme();
  const posterRef = useRef(null);
  const [user1, setUser1] = useState(initialUsers?.user1 || '');
  const [user2, setUser2] = useState(initialUsers?.user2 || '');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savedPoster, setSavedPoster] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const runBattleWith = async (u1Raw, u2Raw) => {
    const u1 = String(u1Raw || '').trim();
    const u2 = String(u2Raw || '').trim();
    if (!u1 || !u2) {
      setError('Enter two GitHub usernames (or use "demo").');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [a, b] = await Promise.all([
        fetchGitHubWrapped(u1, { token }),
        fetchGitHubWrapped(u2, { token }),
      ]);
      setResult({ a, b });
      if (sfxEnabled) playWarp();
    } catch (err) {
      setError(err.message || 'Battle fetch failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialUsers?.user1 && initialUsers?.user2) {
      setUser1(initialUsers.user1);
      setUser2(initialUsers.user2);
      runBattleWith(initialUsers.user1, initialUsers.user2);
    }
  }, [initialUsers?.user1, initialUsers?.user2]);

  const challengeUrl = result
    ? `https://gitwrapped-retro.mannish01.workers.dev/?battle=${encodeURIComponent(result.a.username)},${encodeURIComponent(result.b.username)}&theme=${encodeURIComponent(activeTheme.id)}`
    : '';

  const copyChallengeLink = async () => {
    if (!challengeUrl) return;
    try {
      await navigator.clipboard.writeText(challengeUrl);
      setCopiedChallenge(true);
      setTimeout(() => setCopiedChallenge(false), 2200);
    } catch {
      // ignore
    }
  };

  const shareChallengeX = () => {
    if (!result) return;
    const text = `⚔️ GitHub 1v1 Code Battle: @${result.a.username} vs @${result.b.username}\n\nWinner: @${winner.username} (${winsA}–${winsB} rounds)\n\nSee the full head-to-head or challenge a friend:\n${challengeUrl}\n\n#GitWrapped #GitHub #Dev`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const downloadPoster = async () => {
    if (!posterRef.current || !result) return;
    setExporting(true);
    try {
      const url = await toPng(posterRef.current, { pixelRatio: 2, cacheBust: true });
      const link = document.createElement('a');
      link.download = `gitwrapped-battle-${result.a.username}-vs-${result.b.username}.png`;
      link.href = url;
      link.click();
      setSavedPoster(true);
      setTimeout(() => setSavedPoster(false), 2000);
    } catch (err) {
      console.error('Poster export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const runBattle = async (e) => {
    e?.preventDefault();
    await runBattleWith(user1, user2);
  };

  const rows = result
    ? [
        { label: 'power score', a: result.a.gamified.powerScore, b: result.b.gamified.powerScore },
        { label: 'commits (365d)', a: result.a.stats.totalCommits, b: result.b.stats.totalCommits },
        { label: 'longest streak', a: result.a.stats.longestStreak, b: result.b.stats.longestStreak, suffix: 'd' },
        { label: 'active days', a: result.a.stats.activeDays, b: result.b.stats.activeDays },
        { label: 'total stars', a: result.a.repoAnalytics.totalStars, b: result.b.repoAnalytics.totalStars },
        { label: 'pr merge rate', a: result.a.prAnalytics.mergeRate, b: result.b.prAnalytics.mergeRate, suffix: '%' },
      ]
    : [];

  let winsA = 0;
  let winsB = 0;
  rows.forEach((r) => {
    if (r.a > r.b) winsA += 1;
    else if (r.b > r.a) winsB += 1;
  });

  const winner = result
    ? winsA > winsB
      ? result.a
      : winsB > winsA
      ? result.b
      : result.a.gamified.powerScore >= result.b.gamified.powerScore
      ? result.a
      : result.b
    : null;

  const yoySeries = useMemo(() => {
    if (!result) return [];
    const map = new Map();
    (result.a.yearOverYear || []).forEach((row) => {
      map.set(row.year, { year: row.year, a: row.commits, b: 0 });
    });
    (result.b.yearOverYear || []).forEach((row) => {
      const existing = map.get(row.year) || { year: row.year, a: 0, b: 0 };
      existing.b = row.commits;
      map.set(row.year, existing);
    });
    return [...map.values()].sort((x, y) => x.year - y.year);
  }, [result]);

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
          arena // 1v1 showdown
        </span>
        <div className="w-16" />
      </div>

      <h2 className="font-pixel text-2xl sm:text-4xl" style={{ color: 'var(--text-color)' }}>
        code <span style={{ color: 'var(--main-color)' }}>battle</span>
      </h2>

      <form onSubmit={runBattle} className="w-full grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-center">
        <input
          type="text"
          value={user1}
          onChange={(e) => setUser1(e.target.value)}
          placeholder="player 1 (e.g. demo)"
          className="retro-panel rounded-lg px-3 py-2.5 text-sm outline-none border focus:border-[var(--main-color)]"
          style={{ backgroundColor: 'var(--sub-alt-color)', color: 'var(--text-color)' }}
        />
        <span className="font-pixel text-xs" style={{ color: 'var(--caret-color)' }}>
          VS
        </span>
        <input
          type="text"
          value={user2}
          onChange={(e) => setUser2(e.target.value)}
          placeholder="player 2 (e.g. torvalds)"
          className="retro-panel rounded-lg px-3 py-2.5 text-sm outline-none border focus:border-[var(--main-color)]"
          style={{ backgroundColor: 'var(--sub-alt-color)', color: 'var(--text-color)' }}
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-3 retro-btn-primary py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer mt-1"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
          {loading ? 'fetching fighters...' : 'start battle'}
        </button>
      </form>

      {error && (
        <div
          className="text-xs flex items-center gap-1.5 px-3 py-2 rounded-lg border"
          style={{ color: 'var(--error-color)', borderColor: 'var(--error-color)', backgroundColor: 'var(--sub-alt-color)' }}
        >
          <AlertTriangle className="w-3.5 h-3.5" /> {error}
        </div>
      )}

      {result && (
        <div className="w-full space-y-3 mt-2">
          <div ref={posterRef} className="w-full space-y-3 p-1 rounded-2xl">
          {/* Winner Banner */}
          <div
            className="retro-panel rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3"
            style={{ borderColor: 'var(--main-color)' }}
          >
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5" style={{ color: 'var(--main-color)' }} />
              <div className="text-left">
                <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--sub-color)' }}>
                  champion
                </div>
                <div className="text-lg font-bold" style={{ color: 'var(--main-color)' }}>
                  @{winner.username}
                </div>
              </div>
            </div>
            <div className="text-xs font-bold" style={{ color: 'var(--text-color)' }}>
              {winsA} — {winsB} rounds
            </div>
          </div>

          {/* Comparison Bars */}
          <div className="retro-panel rounded-xl p-4 space-y-3">
            <div className="flex justify-between text-xs font-bold pb-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
              <span style={{ color: 'var(--main-color)' }}>@{result.a.username}</span>
              <span style={{ color: 'var(--caret-color)' }}>@{result.b.username}</span>
            </div>

            {rows.map((r) => {
              const total = r.a + r.b || 1;
              const pctA = Math.round((r.a / total) * 100);
              const winA = r.a > r.b;
              const winB = r.b > r.a;
              return (
                <div key={r.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span style={{ color: winA ? 'var(--main-color)' : 'var(--sub-color)', fontWeight: winA ? 700 : 400 }}>
                      {r.a.toLocaleString()}
                      {r.suffix || ''}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--sub-color)' }}>
                      {r.label}
                    </span>
                    <span style={{ color: winB ? 'var(--caret-color)' : 'var(--sub-color)', fontWeight: winB ? 700 : 400 }}>
                      {r.b.toLocaleString()}
                      {r.suffix || ''}
                    </span>
                  </div>
                  <div className="h-2 rounded overflow-hidden flex" style={{ backgroundColor: 'var(--bg-color)' }}>
                    <div
                      className="h-full transition-all duration-500"
                      style={{ width: `${pctA}%`, backgroundColor: winA ? 'var(--main-color)' : 'var(--sub-color)' }}
                    />
                    <div
                      className="h-full transition-all duration-500"
                      style={{ width: `${100 - pctA}%`, backgroundColor: winB ? 'var(--caret-color)' : 'var(--border-color)' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Head-to-Head YoY Time Machine Overlay */}
          {yoySeries.length > 0 && (
            <div className="retro-panel rounded-xl p-4">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest mb-2" style={{ color: 'var(--sub-color)' }}>
                <span>year-over-year trajectory</span>
                <span className="flex items-center gap-3">
                  <span style={{ color: 'var(--main-color)' }}>● @{result.a.username}</span>
                  <span style={{ color: 'var(--caret-color)' }}>● @{result.b.username}</span>
                </span>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={yoySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <XAxis
                      dataKey="year"
                      stroke={activeTheme.sub}
                      tick={{ fill: activeTheme.text, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: activeTheme.border }}
                      tickLine={false}
                    />
                    <YAxis
                      stroke={activeTheme.sub}
                      tick={{ fill: activeTheme.sub, fontSize: 10, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: activeTheme.bg,
                        border: `1px solid ${activeTheme.main}`,
                        borderRadius: '8px',
                        fontFamily: 'JetBrains Mono',
                        fontSize: '11px',
                        color: activeTheme.text,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="a"
                      name={`@${result.a.username}`}
                      stroke={activeTheme.main}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: activeTheme.main }}
                    />
                    <Line
                      type="monotone"
                      dataKey="b"
                      name={`@${result.b.username}`}
                      stroke={activeTheme.caret}
                      strokeWidth={2.5}
                      strokeDasharray="4 3"
                      dot={{ r: 3, fill: activeTheme.caret }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              onClick={downloadPoster}
              disabled={exporting}
              className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {savedPoster ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> : <Download className="w-3.5 h-3.5" />}
              {exporting ? 'exporting...' : savedPoster ? 'downloaded poster' : 'download versus png'}
            </button>
            <button
              onClick={copyChallengeLink}
              className="retro-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              title="Copy direct link opening straight into this 1v1 matchup"
            >
              {copiedChallenge ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              {copiedChallenge ? 'challenge link copied!' : 'copy challenge link'}
            </button>
            <button
              onClick={shareChallengeX}
              className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
              title="Post this matchup on X"
            >
              <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
              share on x
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
