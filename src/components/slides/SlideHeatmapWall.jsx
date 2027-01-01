import React, { useEffect, useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Download, Check, Loader2, Monitor, Smartphone } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

const ALL_YEARS_CACHE = new Map();
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const INTENSITY_STOPS = [
  { level: 0, label: '0' },
  { level: 1, label: 'low' },
  { level: 2, label: 'mid' },
  { level: 3, label: 'high' },
  { level: 4, label: 'peak' },
];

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
  const startPad = start.getUTCDay();
  const cells = [];

  for (let i = 0; i < startPad; i++) cells.push(null);

  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const entry = dayMap.get(iso);
    cells.push({
      date: iso,
      weekday: d.getUTCDay(),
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
  if (!count || level === 0) return 'color-mix(in srgb, var(--sub-alt-color) 90%, var(--bg-color))';
  if (level === 1) return 'color-mix(in srgb, var(--main-color) 28%, var(--bg-color))';
  if (level === 2) return 'color-mix(in srgb, var(--main-color) 52%, var(--bg-color))';
  if (level === 3) return 'color-mix(in srgb, var(--main-color) 76%, var(--bg-color))';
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
  const [exportFormat, setExportFormat] = useState('wide'); // 'wide' | 'story'
  const [tip, setTip] = useState(null); // { date, weekday, count, x, y }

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
      dayMap.set(c.date, {
        count: cnt,
        level: c.level ?? (cnt === 0 ? 0 : cnt < 3 ? 1 : cnt < 6 ? 2 : cnt < 10 ? 3 : 4),
      });
      yearCounts.set(yr, (yearCounts.get(yr) || 0) + cnt);
      sum += cnt;
      if (cnt > 0) activeDays += 1;
    });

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
      yearBlocks: blocks.reverse(),
      allTimeCommits: sum,
      totalActiveDays: activeDays,
      bestYear: best,
    };
  }, [raw]);

  const handleDownloadPoster = async () => {
    if (!posterRef.current) return;
    setTip(null);
    setExporting(true);
    try {
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2.5,
        cacheBust: true,
        backgroundColor: activeTheme.bg,
      });

      const img = new Image();
      img.src = dataUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      // Compose cleanly into chosen aspect ratio (16:9 wide or 9:16 story)
      const canvas = document.createElement('canvas');
      let targetW;
      let targetH;
      let pad;

      if (exportFormat === 'story') {
        targetW = 1080;
        targetH = 1920;
        pad = 64;
      } else {
        targetW = Math.max(1600, img.width + 120);
        targetH = Math.max(900, Math.round(Math.max(targetW * (9 / 16), img.height + 120)));
        pad = 64;
      }

      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = activeTheme.bg;
      ctx.fillRect(0, 0, targetW, targetH);

      const maxDrawW = targetW - pad * 2;
      const maxDrawH = targetH - pad * 2;
      const scale = Math.min(maxDrawW / img.width, maxDrawH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = (targetW - drawW) / 2;
      const drawY = (targetH - drawH) / 2;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const link = document.createElement('a');
      link.download = `gitwrapped-${data.username}-recap-${exportFormat}.png`;
      link.href = canvas.toDataURL('image/png');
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

  const handleCellEnter = (e, day) => {
    setTip({
      date: day.date,
      weekday: day.weekday,
      count: day.count,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleCellMove = (e, day) => {
    setTip({
      date: day.date,
      weekday: day.weekday,
      count: day.count,
      x: e.clientX,
      y: e.clientY,
    });
  };

  // Viewport-clamped portal tooltip coordinates
  const tipWidth = 170;
  const tipHeight = 52;
  const clampedX = tip ? Math.max(10, Math.min(window.innerWidth - tipWidth - 10, tip.x - tipWidth / 2)) : 0;
  const clampedY = tip ? (tip.y - tipHeight - 14 < 10 ? tip.y + 18 : tip.y - tipHeight - 14) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 text-center"
    >
      {/* Free-flowing borderless poster canvas */}
      <div
        ref={posterRef}
        className="w-full px-0.5 sm:px-6 py-3 sm:py-6 flex flex-col items-center gap-5 sm:gap-6"
      >
        {/* Centered Profile Picture + Username */}
        <div className="flex flex-col items-center gap-2.5">
          {data.avatarUrl && !avatarBroken ? (
            <img
              src={data.avatarUrl}
              alt={data.username}
              onError={() => setAvatarBroken(true)}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover shrink-0"
              style={{ boxShadow: `0 0 0 2px var(--main-color)` }}
            />
          ) : (
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center font-pixel text-xl sm:text-2xl font-bold shrink-0"
              style={{
                backgroundColor: 'var(--sub-alt-color)',
                color: 'var(--main-color)',
                boxShadow: `0 0 0 2px var(--main-color)`,
              }}
            >
              {String(data.username || 'GH').slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="flex flex-col items-center">
            <div className="font-bold text-xl sm:text-2xl tracking-tight leading-tight" style={{ color: 'var(--text-color)' }}>
              @{data.username}
            </div>
            <div className="text-[11px] tracking-[0.2em] uppercase mt-0.5" style={{ color: 'var(--sub-color)' }}>
              {spanText}
            </div>
          </div>
        </div>

        {/* Free-flowing typographic stats row (no boxes/borders) */}
        <div className="flex flex-wrap items-center justify-center gap-x-8 sm:gap-x-12 gap-y-3">
          {[
            { label: 'all-time commits', value: allTimeCommits.toLocaleString(), color: 'var(--main-color)' },
            { label: 'years active', value: String(yearBlocks.length), color: 'var(--text-color)' },
            { label: 'active days', value: totalActiveDays.toLocaleString(), color: 'var(--text-color)' },
            {
              label: 'peak year',
              value: bestYear ? `${bestYear.year} (${bestYear.commits.toLocaleString()})` : '—',
              color: 'var(--caret-color)',
            },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center">
              <span className="text-lg sm:text-2xl font-bold tabular-nums leading-none" style={{ color: stat.color }}>
                {stat.value}
              </span>
              <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] mt-1.5" style={{ color: 'var(--sub-color)' }}>
                {stat.label}
              </span>
            </div>
          ))}
        </div>

        {/* Custom Heatmap Intensity Scale */}
        <div className="flex items-center justify-center gap-2 text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>
          <span>intensity</span>
          <div className="flex items-center gap-1">
            {INTENSITY_STOPS.map((stop) => (
              <div key={stop.level} className="flex flex-col items-center gap-1">
                <span
                  className="w-5 sm:w-6 h-2 rounded-full"
                  style={{ backgroundColor: levelColor(stop.level, stop.level === 0 ? 0 : 1) }}
                />
                <span className="text-[8px] leading-none" style={{ color: stop.level === 4 ? 'var(--main-color)' : 'var(--sub-color)' }}>
                  {stop.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ALL Years Full Heatmaps — open & borderless */}
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--sub-color)' }}>
            <Loader2 className="w-4 h-4 animate-spin" /> loading every year on github...
          </div>
        ) : (
          <div className="w-full flex flex-col gap-5">
            {yearBlocks.map((block) => (
              <div key={block.year} className="flex items-center gap-1.5 sm:gap-3.5 w-full">
                {/* Rotated vertical year label on the left */}
                <span
                  className="font-pixel text-[9px] sm:text-xs font-bold tracking-[0.14em] sm:tracking-[0.18em] shrink-0 select-none leading-none"
                  style={{
                    color: 'var(--main-color)',
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                  }}
                >
                  {block.year}
                </span>

                {/* Heatmap grid zoomed to fit 100% full year on every screen with zero scrolling */}
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div
                    className="w-full pb-0.5"
                    onMouseLeave={() => setTip(null)}
                  >
                    <div
                      className="grid gap-[1.5px] sm:gap-[3px] w-full"
                      style={{
                        gridTemplateColumns: `repeat(${block.weeks.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {block.weeks.map((week, wIdx) => (
                        <div key={wIdx} className="grid grid-rows-7 gap-[1.5px] sm:gap-[3px]">
                          {week.map((day, dIdx) =>
                            day ? (
                              <div
                                key={day.date}
                                onMouseEnter={(e) => handleCellEnter(e, day)}
                                onMouseMove={(e) => handleCellMove(e, day)}
                                className="w-full aspect-square rounded-[1px] sm:rounded-[2.5px] transition-transform duration-100 hover:scale-125 cursor-crosshair"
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
                  <div className="text-[10px] tabular-nums text-right pr-0.5" style={{ color: 'var(--sub-color)' }}>
                    <span className="font-bold" style={{ color: 'var(--text-color)' }}>
                      {block.total.toLocaleString()}
                    </span>{' '}
                    commits
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Signature: every word in a DIFFERENT font, zero divider line */}
        <div className="pt-4 flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1 select-none">
          <span
            className="font-pixel text-sm sm:text-base font-bold tracking-tight"
            style={{ color: 'var(--main-color)' }}
          >
            github
          </span>
          <span
            className="text-xl sm:text-2xl italic font-bold leading-none"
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
        <div className="text-[9px] tracking-[0.22em] uppercase -mt-3 opacity-60" style={{ color: 'var(--sub-color)' }}>
          gitwrapped-retro.mannish01.workers.dev
        </div>
      </div>

      {/* Export Controls: Wide / Story aspect toggle + Download PNG */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          className="inline-flex p-0.5 rounded-lg border gap-0.5"
          style={{ backgroundColor: 'var(--sub-alt-color)', borderColor: 'var(--border-color)' }}
        >
          {[
            { id: 'wide', label: 'wide', Icon: Monitor },
            { id: 'story', label: 'story', Icon: Smartphone },
          ].map(({ id, label, Icon }) => {
            const active = exportFormat === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setExportFormat(id)}
                className="px-2.5 py-1.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--main-color)' : 'transparent',
                  color: active ? 'var(--bg-color)' : 'var(--sub-color)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        <button
          onClick={handleDownloadPoster}
          disabled={exporting || loading}
          className="retro-btn px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {saved ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> : <Download className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />}
          {exporting ? 'exporting...' : saved ? `${exportFormat} png saved` : `download ${exportFormat} png`}
        </button>
      </div>

      {/* Custom Portal-Rendered Pointer Tooltip */}
      {tip &&
        createPortal(
          <div
            className="fixed z-[999] pointer-events-none px-3 py-1.5 rounded-lg border font-mono text-[11px]"
            style={{
              left: `${clampedX}px`,
              top: `${clampedY}px`,
              width: `${tipWidth}px`,
              backgroundColor: 'var(--sub-alt-color)',
              borderColor: 'var(--main-color)',
              color: 'var(--text-color)',
            }}
          >
            <div className="font-bold leading-tight" style={{ color: 'var(--main-color)' }}>
              {tip.count} {tip.count === 1 ? 'commit' : 'commits'}
            </div>
            <div className="text-[10px] leading-tight mt-0.5" style={{ color: 'var(--sub-color)' }}>
              {WEEKDAYS[tip.weekday]} · {tip.date}
            </div>
          </div>,
          document.body
        )}
    </motion.div>
  );
}
