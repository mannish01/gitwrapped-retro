import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Download, Palette, Check } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

export default function SlideCardExport({ data }) {
  const cardRef = useRef(null);
  const { activeTheme, openPicker } = useTheme();
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);

  const s = data.stats || {};
  const g = data.gamified || {};
  const pr = data.prAnalytics || {};
  const topLang = data.languages?.[0]?.name || 'Polyglot';

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const link = document.createElement('a');
      link.download = `gitwrapped-${data.username}-${activeTheme.id}.png`;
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        08 // shareable card
      </p>

      {/* Exportable Retro Card */}
      <div
        ref={cardRef}
        className="w-full max-w-md rounded-2xl p-6 text-left font-mono border-2 shadow-2xl"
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

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={handleDownload}
          disabled={exporting}
          className="retro-btn-primary px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          {saved ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          {exporting ? 'exporting...' : saved ? 'downloaded png' : 'download 2x png'}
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
