import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Download, Palette, Check, CreditCard, Receipt, Shield, FileCode2 } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

function buildReadmeSvg({ username, year, commits, streak, topLang, archetype, tier, powerScore, theme }) {
  const esc = (str) => String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="165" viewBox="0 0 495 165">
  <rect width="495" height="165" rx="12" fill="${theme.bg}" stroke="${theme.main}" stroke-width="2"/>
  <rect x="14" y="14" width="467" height="137" rx="8" fill="${theme.subAlt}" stroke="${theme.border}" stroke-width="1"/>
  <text x="28" y="40" fill="${theme.main}" font-family="ui-monospace, Menlo, monospace" font-size="14" font-weight="700">@${esc(username)} // gitwrapped</text>
  <text x="467" y="40" text-anchor="end" fill="${theme.sub}" font-family="ui-monospace, Menlo, monospace" font-size="11">${esc(year)}</text>
  <text x="28" y="60" fill="${theme.text}" font-family="ui-monospace, Menlo, monospace" font-size="11">${esc(archetype)} · ${esc(tier)} · ${esc(topLang)}</text>
  <line x1="28" y1="72" x2="467" y2="72" stroke="${theme.border}" stroke-width="1"/>
  <text x="28" y="96" fill="${theme.sub}" font-family="ui-monospace, Menlo, monospace" font-size="10">COMMITS</text>
  <text x="28" y="118" fill="${theme.main}" font-family="ui-monospace, Menlo, monospace" font-size="20" font-weight="700">${esc(commits)}</text>
  <text x="160" y="96" fill="${theme.sub}" font-family="ui-monospace, Menlo, monospace" font-size="10">MAX STREAK</text>
  <text x="160" y="118" fill="${theme.text}" font-family="ui-monospace, Menlo, monospace" font-size="20" font-weight="700">${esc(streak)}d</text>
  <text x="315" y="96" fill="${theme.sub}" font-family="ui-monospace, Menlo, monospace" font-size="10">POWER SCORE</text>
  <text x="315" y="118" fill="${theme.caret}" font-family="ui-monospace, Menlo, monospace" font-size="20" font-weight="700">${esc(powerScore)}</text>
  <text x="28" y="140" fill="${theme.sub}" font-family="ui-monospace, Menlo, monospace" font-size="9">theme: ${esc(theme.name)} · gitwrapped-retro</text>
</svg>`;
}

const STYLES = [
  { id: 'identity', label: 'identity', icon: CreditCard },
  { id: 'receipt', label: 'receipt', icon: Receipt },
  { id: 'trading', label: 'trading card', icon: Shield },
];

export default function SlideCardExport({ data }) {
  const cardRef = useRef(null);
  const { activeTheme, openPicker } = useTheme();
  const [style, setStyle] = useState('identity');
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);

  const s = data.stats || {};
  const g = data.gamified || {};
  const pr = data.prAnalytics || {};
  const repo = data.repoAnalytics || {};
  const topLang = data.languages?.[0]?.name || 'Polyglot';
  const topRepos = (repo.topRepos || []).slice(0, 3);
  const unlockedCount = (g.achievements || []).filter((a) => a.unlocked).length;

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const link = document.createElement('a');
      link.download = `gitwrapped-${data.username}-${style}-${activeTheme.id}.png`;
      link.href = dataUrl;
      link.click();
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSvg = () => {
    const svg = buildReadmeSvg({
      username: data.username,
      year: s.selectedYear || '365d',
      commits: (s.totalCommits || 0).toLocaleString(),
      streak: s.longestStreak || 0,
      topLang,
      archetype: g.archetype || 'The Developer',
      tier: g.tier || 'Builder',
      powerScore: (g.powerScore || 0).toLocaleString(),
      theme: activeTheme,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `gitwrapped-${data.username}-${activeTheme.id}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        card studio // 3 export styles
      </p>

      {/* Style Switcher */}
      <div
        className="inline-flex p-1 rounded-lg border gap-1"
        style={{ backgroundColor: 'var(--sub-alt-color)', borderColor: 'var(--border-color)' }}
      >
        {STYLES.map((item) => {
          const Icon = item.icon;
          const active = style === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setStyle(item.id)}
              className="px-3.5 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--main-color)' : 'transparent',
                color: active ? 'var(--bg-color)' : 'var(--sub-color)',
              }}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* Render Selected Card Style */}
      <div ref={cardRef} className="inline-block max-w-full">
        {style === 'identity' && (
          <div
            className="w-[340px] sm:w-[400px] rounded-2xl p-6 text-left font-mono border-2 shadow-2xl"
            style={{
              backgroundColor: activeTheme.subAlt,
              borderColor: activeTheme.main,
              color: activeTheme.text,
            }}
          >
            <div className="flex items-center justify-between text-[10px] uppercase tracking-widest mb-4" style={{ color: activeTheme.sub }}>
              <span>gitwrapped // retro</span>
              <span style={{ color: activeTheme.main }}>{s.selectedYear || '365d'}</span>
            </div>

            <div className="flex items-center gap-3.5 mb-5">
              {data.avatarUrl ? (
                <img
                  src={data.avatarUrl}
                  alt={data.username}
                  className="w-14 h-14 rounded-xl border-2 object-cover"
                  style={{ borderColor: activeTheme.main }}
                  crossOrigin="anonymous"
                />
              ) : (
                <div
                  className="w-14 h-14 rounded-xl border-2 flex items-center justify-center font-pixel text-lg"
                  style={{ borderColor: activeTheme.main, color: activeTheme.main, backgroundColor: activeTheme.bg }}
                >
                  {data.username.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xl font-bold truncate" style={{ color: activeTheme.text }}>
                  @{data.username}
                </div>
                <div className="text-xs font-bold" style={{ color: activeTheme.main }}>
                  {g.archetype} · {g.tier}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mb-5">
              {[
                { label: 'commits', value: (s.totalCommits || 0).toLocaleString() },
                { label: 'longest streak', value: `${s.longestStreak || 0}d` },
                { label: 'top language', value: topLang },
                { label: 'pr merge rate', value: `${pr.mergeRate ?? 0}%` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg p-3 border"
                  style={{ backgroundColor: activeTheme.bg, borderColor: activeTheme.border }}
                >
                  <div className="text-[9px] uppercase tracking-wider" style={{ color: activeTheme.sub }}>
                    {stat.label}
                  </div>
                  <div className="text-lg font-bold mt-0.5 truncate" style={{ color: activeTheme.text }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[10px] pt-3 border-t" style={{ borderColor: activeTheme.border, color: activeTheme.sub }}>
              <span>power: <strong style={{ color: activeTheme.main }}>{(g.powerScore || 0).toLocaleString()}</strong></span>
              <span>theme: {activeTheme.name}</span>
            </div>
          </div>
        )}

        {style === 'receipt' && (
          <div
            className="w-[310px] sm:w-[350px] p-5 text-left font-mono border-2 shadow-2xl"
            style={{
              backgroundColor: activeTheme.bg,
              borderColor: activeTheme.main,
              color: activeTheme.text,
              borderStyle: 'dashed',
            }}
          >
            <div className="text-center border-b pb-3 mb-3" style={{ borderColor: activeTheme.sub, borderStyle: 'dashed' }}>
              <div className="font-pixel text-sm" style={{ color: activeTheme.main }}>GITWRAPPED</div>
              <div className="text-[10px] mt-0.5" style={{ color: activeTheme.sub }}>
                ORDER #{String((g.powerScore || 1000) % 9999).padStart(4, '0')} · {s.selectedYear || '365D'}
              </div>
              <div className="text-xs font-bold mt-1">@{data.username}</div>
            </div>

            <div className="space-y-1.5 text-[11px] border-b pb-3 mb-3" style={{ borderColor: activeTheme.sub, borderStyle: 'dashed' }}>
              {[
                ['COMMITS', (s.totalCommits || 0).toLocaleString()],
                ['ACTIVE DAYS', `${s.activeDays || 0}`],
                ['MAX STREAK', `${s.longestStreak || 0} DAYS`],
                ['PEAK DAY', `${s.maxDaily || 0} COMMITS`],
                ['PRS MERGED', `${pr.mergedCount || 0}/${pr.totalSampled || 0}`],
                ['TOTAL STARS', (repo.totalStars || 0).toLocaleString()],
                ['TOP LANG', topLang.toUpperCase()],
                ['TROPHIES', `${unlockedCount}/${(g.achievements || []).length}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span style={{ color: activeTheme.sub }}>{k}</span>
                  <span className="font-bold">{v}</span>
                </div>
              ))}
            </div>

            {topRepos.length > 0 && (
              <div className="space-y-1 text-[10px] border-b pb-3 mb-3" style={{ borderColor: activeTheme.sub, borderStyle: 'dashed' }}>
                <div className="uppercase mb-1" style={{ color: activeTheme.sub }}>TOP ITEMS</div>
                {topRepos.map((r) => (
                  <div key={r.name} className="flex justify-between gap-2">
                    <span className="truncate">{r.name}</span>
                    <span style={{ color: activeTheme.main }}>★{r.stars}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between text-xs font-bold mb-2">
              <span>POWER TOTAL</span>
              <span style={{ color: activeTheme.main }}>{(g.powerScore || 0).toLocaleString()} PTS</span>
            </div>
            <div className="text-center text-[9px] tracking-[0.25em] pt-2" style={{ color: activeTheme.sub }}>
              ||||| |||| ||| ||||| || ||||
            </div>
            <div className="text-center text-[9px] mt-1" style={{ color: activeTheme.sub }}>
              THANK YOU FOR SHIPPING · {activeTheme.name}
            </div>
          </div>
        )}

        {style === 'trading' && (
          <div
            className="w-[310px] sm:w-[340px] rounded-2xl p-4 text-left font-mono border-[3px] shadow-2xl"
            style={{
              backgroundColor: activeTheme.bg,
              borderColor: activeTheme.caret,
              color: activeTheme.text,
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold truncate" style={{ color: activeTheme.text }}>
                @{data.username}
              </span>
              <span className="text-xs font-pixel px-2 py-0.5 rounded" style={{ backgroundColor: activeTheme.main, color: activeTheme.bg }}>
                {(g.powerScore || 0).toLocaleString()}
              </span>
            </div>

            <div
              className="rounded-xl p-4 border mb-3 flex flex-col items-center justify-center gap-2"
              style={{ backgroundColor: activeTheme.subAlt, borderColor: activeTheme.border }}
            >
              {data.avatarUrl ? (
                <img
                  src={data.avatarUrl}
                  alt={data.username}
                  className="w-20 h-20 rounded-xl border-2 object-cover"
                  style={{ borderColor: activeTheme.caret }}
                  crossOrigin="anonymous"
                />
              ) : (
                <div
                  className="w-20 h-20 rounded-xl border-2 flex items-center justify-center font-pixel text-2xl"
                  style={{ borderColor: activeTheme.caret, color: activeTheme.main, backgroundColor: activeTheme.bg }}
                >
                  {data.username.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="font-pixel text-[11px]" style={{ color: activeTheme.main }}>
                {g.archetype}
              </div>
              <div className="text-[10px] uppercase tracking-widest" style={{ color: activeTheme.sub }}>
                {g.tier} · {topLang}
              </div>
            </div>

            <div className="space-y-1.5 text-[11px]">
              {[
                { label: 'ATK // COMMITS', val: s.totalCommits || 0, max: 2000 },
                { label: 'DEF // STREAK', val: s.longestStreak || 0, max: 120 },
                { label: 'SPD // MERGE %', val: pr.mergeRate || 0, max: 100 },
                { label: 'REP // STARS', val: repo.totalStars || 0, max: 500 },
              ].map((bar) => (
                <div key={bar.label} className="space-y-0.5">
                  <div className="flex justify-between text-[9px]">
                    <span style={{ color: activeTheme.sub }}>{bar.label}</span>
                    <span style={{ color: activeTheme.text }}>{bar.val.toLocaleString()}</span>
                  </div>
                  <div className="h-2 rounded overflow-hidden" style={{ backgroundColor: activeTheme.subAlt }}>
                    <div
                      className="h-full rounded"
                      style={{
                        width: `${Math.min(100, Math.max(6, Math.round((bar.val / bar.max) * 100)))}%`,
                        backgroundColor: activeTheme.main,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center text-[9px] mt-3 pt-2 border-t" style={{ borderColor: activeTheme.border, color: activeTheme.sub }}>
              <span>ED. {s.selectedYear || '365D'}</span>
              <span>#{activeTheme.id}</span>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={handleDownload}
          disabled={exporting}
          className="retro-btn-primary px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          {saved ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          {exporting ? 'exporting...' : saved ? 'downloaded png' : `download ${style} png`}
        </button>
        <button
          onClick={handleDownloadSvg}
          className="retro-btn px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer"
          title="Download standalone SVG widget for your GitHub profile README"
        >
          <FileCode2 className="w-4 h-4" style={{ color: 'var(--caret-color)' }} /> download svg widget
        </button>
        <button
          onClick={openPicker}
          className="retro-btn px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          <Palette className="w-4 h-4" style={{ color: 'var(--main-color)' }} /> switch card theme
        </button>
      </div>
    </motion.div>
  );
}
