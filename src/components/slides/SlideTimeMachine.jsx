import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { History, TrendingUp, TrendingDown, Minus, GitCompareArrows, Crown, Layers } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';
import { playWarp } from '../../lib/sfx';

export default function SlideTimeMachine({ data, onWarpYear }) {
  const { activeTheme, sfxEnabled } = useTheme();
  const rows = data.yearOverYear || [];
  const activeYear = data.stats?.selectedYear;
  const [diffA, setDiffA] = useState(rows.length >= 2 ? rows[rows.length - 2]?.year : rows[0]?.year);
  const [diffB, setDiffB] = useState(rows[rows.length - 1]?.year);
  const rowA = rows.find((r) => r.year === Number(diffA));
  const rowB = rows.find((r) => r.year === Number(diffB));
  const commitDelta = rowA && rowB ? rowB.commits - rowA.commits : 0;

  const peakYear = rows.reduce(
    (best, row) => (!best || row.commits > best.commits ? row : best),
    null
  );

  const last = rows[rows.length - 1];
  const prev = rows.length >= 2 ? rows[rows.length - 2] : null;
  const yoyPct =
    last && prev && prev.commits > 0
      ? Math.round(((last.commits - prev.commits) / prev.commits) * 100)
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        Year-over-Year <span style={{ color: 'var(--main-color)' }}>Evolution</span>
      </h2>

      {/* Glowing Telemetry Highlight Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 w-full max-w-2xl">
        <div className="retro-panel rounded-2xl p-4 text-left flex flex-col gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, var(--main-color) 16%, transparent)' }}>
            <Crown className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold leading-none" style={{ color: 'var(--main-color)' }}>
            {peakYear ? peakYear.year : '—'}
          </div>
          <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>
            peak · {peakYear ? `${peakYear.commits.toLocaleString()}` : '0'}
          </div>
        </div>

        <div className="retro-panel rounded-2xl p-4 text-left flex flex-col gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{
              backgroundColor:
                yoyPct !== null && yoyPct < 0
                  ? 'color-mix(in srgb, var(--error-color) 16%, transparent)'
                  : 'color-mix(in srgb, var(--caret-color) 16%, transparent)',
            }}
          >
            {yoyPct === null ? (
              <Minus className="w-3.5 h-3.5" style={{ color: 'var(--sub-color)' }} />
            ) : yoyPct >= 0 ? (
              <TrendingUp className="w-3.5 h-3.5" style={{ color: 'var(--caret-color)' }} />
            ) : (
              <TrendingDown className="w-3.5 h-3.5" style={{ color: 'var(--error-color)' }} />
            )}
          </div>
          <div
            className="text-2xl sm:text-3xl font-extrabold leading-none"
            style={{
              color:
                yoyPct === null
                  ? 'var(--sub-color)'
                  : yoyPct >= 0
                  ? 'var(--caret-color)'
                  : 'var(--error-color)',
            }}
          >
            {yoyPct === null ? 'n/a' : `${yoyPct > 0 ? '+' : ''}${yoyPct}%`}
          </div>
          <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>
            yoy · {prev && last ? `${prev.year}→${last.year}` : '2+ yrs'}
          </div>
        </div>

        <div className="retro-panel rounded-2xl p-4 text-left flex flex-col gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, var(--main-color) 16%, transparent)' }}>
            <Layers className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold leading-none" style={{ color: 'var(--text-color)' }}>
            {rows.length}
          </div>
          <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>
            active eras
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="retro-panel rounded-xl p-4 w-full">
        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <XAxis
                dataKey="year"
                stroke={activeTheme.sub}
                tick={{ fill: activeTheme.text, fontSize: 12, fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: activeTheme.border }}
                tickLine={false}
              />
              <YAxis
                stroke={activeTheme.sub}
                tick={{ fill: activeTheme.sub, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(128,128,128,0.1)' }}
                contentStyle={{
                  backgroundColor: activeTheme.bg,
                  border: `1px solid ${activeTheme.main}`,
                  borderRadius: '8px',
                  fontFamily: 'JetBrains Mono',
                  fontSize: '12px',
                  color: activeTheme.text,
                }}
              />
              <Bar dataKey="commits" radius={[6, 6, 0, 0]}>
                {rows.map((entry) => {
                  const isSelected = activeYear === entry.year || (!activeYear && entry === last);
                  return (
                    <Cell
                      key={entry.year}
                      fill={isSelected ? activeTheme.main : activeTheme.sub}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        if (sfxEnabled) playWarp();
                        onWarpYear?.(entry.year);
                      }}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Warp Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-[11px] flex items-center gap-1 mr-1" style={{ color: 'var(--sub-color)' }}>
          <History className="w-3.5 h-3.5" /> warp to:
        </span>
        {rows.map((row) => {
          const isCurrent = activeYear === row.year;
          return (
            <button
              key={row.year}
              onClick={() => {
                if (sfxEnabled) playWarp();
                onWarpYear?.(row.year);
              }}
              className="px-3 py-1 rounded text-xs font-bold border cursor-pointer"
              style={{
                backgroundColor: isCurrent ? 'var(--main-color)' : 'var(--sub-alt-color)',
                borderColor: isCurrent ? 'var(--main-color)' : 'var(--border-color)',
                color: isCurrent ? 'var(--bg-color)' : 'var(--text-color)',
              }}
            >
              {row.year}
            </button>
          );
        })}
        <button
          onClick={() => {
            if (sfxEnabled) playWarp();
            onWarpYear?.(null);
          }}
          className="px-3 py-1 rounded text-xs font-bold border cursor-pointer"
          style={{
            backgroundColor: !activeYear ? 'var(--main-color)' : 'var(--sub-alt-color)',
            borderColor: !activeYear ? 'var(--main-color)' : 'var(--border-color)',
            color: !activeYear ? 'var(--bg-color)' : 'var(--text-color)',
          }}
        >
          365d
        </button>
      </div>

      {/* Git-Diff Year Comparison */}
      {rows.length >= 2 && rowA && rowB && (
        <div className="retro-panel rounded-xl p-3.5 w-full max-w-2xl text-xs font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest" style={{ color: 'var(--sub-color)' }}>
              <GitCompareArrows className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> git diff
            </span>
            <div className="flex items-center gap-2">
              <select
                value={diffA}
                onChange={(e) => setDiffA(Number(e.target.value))}
                className="px-2 py-0.5 rounded border text-[11px] outline-none"
                style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)', color: 'var(--text-color)' }}
              >
                {rows.map((r) => (
                  <option key={r.year} value={r.year}>{r.year}</option>
                ))}
              </select>
              <span style={{ color: 'var(--sub-color)' }}>..</span>
              <select
                value={diffB}
                onChange={(e) => setDiffB(Number(e.target.value))}
                className="px-2 py-0.5 rounded border text-[11px] outline-none"
                style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)', color: 'var(--text-color)' }}
              >
                {rows.map((r) => (
                  <option key={r.year} value={r.year}>{r.year}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-[11px]" style={{ borderColor: 'var(--border-color)' }}>
            <span style={{ color: 'var(--error-color)' }}>- {rowA.year}: {rowA.commits.toLocaleString()} commits</span>
            <span style={{ color: 'var(--main-color)' }}>+ {rowB.year}: {rowB.commits.toLocaleString()} commits</span>
            <span
              className="font-bold"
              style={{ color: commitDelta >= 0 ? 'var(--main-color)' : 'var(--error-color)' }}
            >
              {commitDelta >= 0 ? '+' : ''}{commitDelta.toLocaleString()} net
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
