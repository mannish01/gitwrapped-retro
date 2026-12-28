import React, { useEffect, useState, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Download, Check, Loader2 } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

const ALL_YEARS_CACHE = new Map();

function buildDemoAllYears() {
  const currentYear = new Date().getUTCFullYear();
  const years = [currentYear - 3, currentYear - 2, currentYear - 1, currentYear];
  const contributions = [];
  const total = {};

  years.forEach((yr) => {
    let yrSum = 0;
    const start = new Date(Date.UTC(yr, 0, 1));
    const end = yr === currentYear ? new Date() : new Date(Date.UTC(yr, 11, 31));
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const iso = d.toISOString().slice(0, 10);
      const isWknd = d.getUTCDay() === 0 || d.getUTCDay() === 6;
      const wave = Math.sin(d.getUTCDate() * 0.45 + yr * 11) + Math.cos(d.getUTCMonth() * 0.72 + yr);
      const count = Math.max(0, Math.round((wave + 1.25) * (isWknd ? 2 : 4.2)));
      yrSum += count;
      contributions.push({
        date: iso,
        count,
        level: count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4,
      });
    }
    total[String(yr)] = yrSum;
  });

  return { contributions, total };
}

function buildYearWeeks(year, dayMap) {
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31));
  const startPad = start.getUTCDay(); // 0 = Sun
  const cells = [];

  for (let i = 0; i < startPad; i++) cells.push(null);

  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const entry = dayMap.get(iso);
    cells.push({
      date: iso,
      count: entry?.count || 0,
      level: entry?.level ?? 0,
    });
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    const col = cells.slice(i, i + 7);
    while (col.length < 7) col.push(null);
    weeks.push(col);
  }
  return weeks;
}

function levelColor(level, count) {
  if (!count || level === 0) return 'var(--bg-color)';
  if (level === 1) return 'color-mix(in srgb, var(--main-color) 30%, var(--bg-color))';
  if (level === 2) return 'color-mix(in srgb, var(--main-color) 55%, var(--bg-color))';
  if (level === 3) return 'color-mix(in srgb, var(--main-color) 78%, var(--bg-color))';
  return 'var(--main-color)';
}

export default function SlideHeatmapWall({ data }) {
  const { activeTheme } = useTheme();
  const posterRef = useRef(null);
  const [raw, setRaw] = useState(null);
  const [loading, setLoading] = useState(true);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setAvatarBroken(false);

    if (data.isDemo) {
      setRaw(buildDemoAllYears());
      setLoading(false);
      return;
    }

    const key = String(data.username || '').toLowerCase();
    if (ALL_YEARS_CACHE.has(key)) {
      setRaw(ALL_YEARS_CACHE.get(key));
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(data.username)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        if (json && Array.isArray(json.contributions)) {
          ALL_YEARS_CACHE.set(key, json);
          setRaw(json);
        } else {
          // Fallback to current wrapped calendar if API fails
          setRaw({
            contributions: data.calendar || [],
            total: { [String(data.stats?.selectedYear || new Date().getUTCFullYear())]: data.stats?.totalCommits || 0 },
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setRaw({
          contributions: data.calendar || [],
          total: { [String(data.stats?.selectedYear || new Date().getUTCFullYear())]: data.stats?.totalCommits || 0 },
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [data.username, data.isDemo, data.calendar, data.stats?.selectedYear, data.stats?.totalCommits]);

  const { yearBlocks, allTimeCommits, totalActiveDays, bestYear } = useMemo(() => {
    const contributions = raw?.contributions || [];
    const dayMap = new Map();
    const yearSet = new Set();
    const yearCounts = new Map();
    let activeDays = 0;
    let sum = 0;

    contributions.forEach((c) => {
      if (!c?.date) return;
      const yr = Number(c.date.slice(0, 4));
      if (!Number.isFinite(yr)) return;
      yearSet.add(yr);
      const cnt = Number(c.count) || 0;
      dayMap.set(c.date, { count: cnt, level: c.level ?? (cnt === 0 ? 0 : cnt < 3 ? 1 : cnt < 6 ? 2 : cnt < 10 ? 3 : 4) });
      yearCounts.set(yr, (yearCounts.get(yr) || 0) + cnt);
      sum += cnt;
      if (cnt > 0) activeDays += 1;
    });

    // Show every year that has activity or is within user's GitHub span
    const sortedYears = Array.from(yearSet).sort((a, b) => a - b);
    const firstActiveIdx = sortedYears.findIndex((y) => (yearCounts.get(y) || 0) > 0);
    const activeSpan = firstActiveIdx >= 0 ? sortedYears.slice(firstActiveIdx) : sortedYears;

    let best = null;
    const blocks = activeSpan.map((yr) => {
      const yrTotal = raw?.total?.[String(yr)] ?? yearCounts.get(yr) ?? 0;
      if (!best || yrTotal > best.commits) best = { year: yr, commits: yrTotal };
      return {
        year: yr,
        total: yrTotal,
        weeks: buildYearWeeks(yr, dayMap),
      };
    });

    return {
      yearBlocks: blocks.reverse(), // newest year on top
      allTimeCommits: sum,
      totalActiveDays: activeDays,
      bestYear: best,
    };
  }, [raw]);

  const handleDownloadPoster = async () => {
    if (!posterRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: activeTheme.bg,
      });
      const link = document.createElement('a');
      link.download = `gitwrapped-${data.username}-all-years-heatmap.png`;
      link.href = dataUrl;
      link.click();
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      console.error('Heatmap poster export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const spanText =
    yearBlocks.length > 0
      ? `${yearBlocks[yearBlocks.length - 1].year} — ${yearBlocks[0].year}`
      : 'all time';

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      {/* Full exportable All-Years Heatmap Poster */}
      <div
        ref={posterRef}
        className="w-full retro-panel rounded-2xl p-5 sm:p-7 flex flex-col gap-5 text-left"
        style={{ borderColor: 'var(--border-color)' }}
      >
        {/* Header: Profile Picture + Username */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-3.5">
            {data.avatarUrl && !avatarBroken ? (
              <img
                src={data.avatarUrl}
                alt={data.username}
                onError={() => setAvatarBroken(true)}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border-2 shrink-0"
                style={{ borderColor: 'var(--main-color)' }}
              />
            ) : (
              <div
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center font-pixel text-base sm:text-lg font-bold border-2 shrink-0"
                style={{
                  borderColor: 'var(--main-color)',
                  backgroundColor: 'var(--bg-color)',
                  color: 'var(--main-color)',
                }}
              >
                {String(data.username || 'GH').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-bold text-lg sm:text-2xl leading-tight truncate" style={{ color: 'var(--text-color)' }}>
                @{data.username}
              </div>
              <div className="text-[11px] uppercase tracking-[0.2em] mt-0.5" style={{ color: 'var(--sub-color)' }}>
                full contribution archive · {spanText}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] self-start sm:self-center" style={{ color: 'var(--sub-color)' }}>
            <span>less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="w-2.5 h-2.5 rounded-[2px] border"
                style={{
                  backgroundColor: levelColor(lvl, lvl === 0 ? 0 : 1),
                  borderColor: 'var(--border-color)',
                }}
              />
            ))}
            <span>more</span>
          </div>
        </div>

        {/* Basic Overall Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'all-time commits', value: allTimeCommits.toLocaleString(), accent: 'var(--main-color)' },
            { label: 'years on github', value: String(yearBlocks.length), accent: 'var(--text-color)' },
            { label: 'active days', value: totalActiveDays.toLocaleString(), accent: 'var(--text-color)' },
            {
              label: 'best year',
              value: bestYear ? `${bestYear.year} · ${bestYear.commits.toLocaleString()}` : '—',
              accent: 'var(--caret-color)',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl px-3 py-2.5 border"
              style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)' }}
            >
              <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>
                {stat.label}
              </div>
              <div className="text-sm sm:text-base font-bold tabular-nums mt-0.5 truncate" style={{ color: stat.accent }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* ALL Years Full Heatmaps */}
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--sub-color)' }}>
            <Loader2 className="w-4 h-4 animate-spin" /> loading every year on github...
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {yearBlocks.map((block) => (
              <div key={block.year} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs px-0.5">
                  <span className="font-pixel text-xs sm:text-sm" style={{ color: 'var(--main-color)' }}>
                    {block.year}
                  </span>
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--sub-color)' }}>
                    <span className="font-bold" style={{ color: 'var(--text-color)' }}>
                      {block.total.toLocaleString()}
                    </span>{' '}
                    commits
                  </span>
                </div>

                {/* Scrollable only on tiny mobile screens; fits 100% full width on desktop */}
                <div data-no-swipe="true" className="w-full overflow-x-auto pb-1">
                  <div
                    className="grid gap-[3px] min-w-[540px] sm:min-w-0 w-full"
                    style={{
                      gridTemplateColumns: `repeat(${block.weeks.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {block.weeks.map((week, wIdx) => (
                      <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                        {week.map((day, dIdx) =>
                          day ? (
                            <div
                              key={day.date}
                              title={`${day.date}: ${day.count} ${day.count === 1 ? 'commit' : 'commits'}`}
                              className="w-full aspect-square rounded-[2px]"
                              style={{
                                backgroundColor: levelColor(day.level, day.count),
                              }}
                            />
                          ) : (
                            <div key={`pad-${wIdx}-${dIdx}`} className="w-full aspect-square opacity-0" />
                          )
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Signature line: every word in a DIFFERENT font */}
        <div
          className="pt-4 border-t flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1 select-none"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <span
            className="font-pixel text-sm sm:text-base font-bold tracking-tight"
            style={{ color: 'var(--main-color)' }}
          >
            github
          </span>
          <span
            className="text-lg sm:text-2xl italic font-bold leading-none"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              color: 'var(--text-color)',
            }}
          >
            recap
          </span>
          <span
            className="text-[11px] sm:text-xs uppercase tracking-[0.26em]"
            style={{
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              color: 'var(--sub-color)',
            }}
          >
            by
          </span>
          <span
            className="text-2xl sm:text-3xl font-bold leading-none"
            style={{
              fontFamily: "'Caveat', cursive",
              color: 'var(--caret-color)',
            }}
          >
            manish
          </span>
        </div>
      </div>

      {/* Download Poster CTA */}
      <button
        onClick={handleDownloadPoster}
        disabled={exporting || loading}
        className="retro-btn px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
      >
        {saved ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> : <Download className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />}
        {exporting ? 'exporting...' : saved ? 'poster saved' : 'download full heatmap png'}
      </button>
    </motion.div>
  );
}
