import React, { useRef, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { toPng, toBlob } from 'html-to-image';
import { Download, Palette, Check, CreditCard, Receipt, Shield, Sparkles, Star, Copy, Share2, Trophy, Film, Newspaper } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';
import { getThemeById } from '../../lib/themes';
import { launchPixelConfetti } from '../../lib/confetti';
import { exportStoryReel } from '../../lib/reelExporter';
import ThemePicker from '../ThemePicker';

const STYLES = [
  { id: 'identity', label: 'identity', icon: CreditCard },
  { id: 'receipt', label: 'receipt', icon: Receipt },
  { id: 'trading', label: 'foil card', icon: Shield },
  { id: 'magazine', label: 'magazine', icon: Newspaper },
];

const TIER_STARS = {
  Novice: 1,
  Apprentice: 2,
  Builder: 3,
  Senior: 3,
  Principal: 4,
  Legend: 5,
  Mythic: 5,
};

export default function SlideCardExport({ data, rank = null, onOpenLeaderboard }) {
  const cardRef = useRef(null);
  const { activeTheme: pageTheme } = useTheme();
  const [cardThemeId, setCardThemeId] = useState(null);
  const [cardPreviewId, setCardPreviewId] = useState(null);
  const [showCardThemes, setShowCardThemes] = useState(false);
  const activeTheme = getThemeById(cardPreviewId || cardThemeId || pageTheme.id);
  const [style, setStyle] = useState('trading');
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reelProgress, setReelProgress] = useState(null);
  const [copiedImg, setCopiedImg] = useState(false);

  const handleExportReel = async () => {
    if (reelProgress !== null) return;
    setReelProgress(0);
    try {
      const blob = await exportStoryReel({
        data,
        theme: activeTheme,
        onProgress: (p) => setReelProgress(p),
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `gitwrapped-${data.username}-reel.webm`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
      setShareTip('10s story reel downloaded (.webm) — ready for X, LinkedIn or Reels!');
      setTimeout(() => setShareTip(''), 4500);
    } catch (err) {
      setShareTip(err.message || 'Reel export failed in this browser.');
      setTimeout(() => setShareTip(''), 4000);
    } finally {
      setReelProgress(null);
    }
  };

  const handleCopyPng = async () => {
    if (!cardRef.current || typeof ClipboardItem === 'undefined') return;
    try {
      const blob = await toBlob(cardRef.current, { pixelRatio: 2, cacheBust: true });
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopiedImg(true);
      setTimeout(() => setCopiedImg(false), 2000);
    } catch (err) {
      console.error('Copy image failed:', err);
    }
  };

  const s = data.stats || {};
  const g = data.gamified || {};
  const pr = data.prAnalytics || {};
  const repo = data.repoAnalytics || {};
  const langs = (data.languages || []).slice(0, 3);
  const topLang = langs[0]?.name || 'Polyglot';
  const topRepos = (repo.topRepos || []).slice(0, 3);
  const unlockedCount = (g.achievements || []).filter((a) => a.unlocked).length;
  const starCount = TIER_STARS[g.tier] || 3;

  const shareUrl = `https://gitwrapped-retro.mannish01.workers.dev/?user=${encodeURIComponent(data.username)}&theme=${encodeURIComponent(activeTheme.id)}`;

  const xPostText = [
    `Just unwrapped my year in code on GitWrapped 📊`,
    ``,
    `⚡ ${(s.totalCommits || 0).toLocaleString()} commits`,
    `🔥 ${s.longestStreak || 0}-day streak`,
    `💻 #1 Language: ${topLang}`,
    `🧠 Class: ${g.archetype || 'The Developer'} (${g.tier || 'Builder'})`,
    `🚀 PR Merge Rate: ${pr.mergeRate ?? 0}%`,
    ``,
    `Try yours free (with 3D Code City & AI roast):`,
    shareUrl,
    ``,
    `#GitWrapped #GitHub #BuildInPublic #Dev`,
  ].join('\n');

  const linkedInPostText = [
    `Just generated my retro GitHub Wrapped — here's a snapshot of my year in code:`,
    ``,
    `• ${(s.totalCommits || 0).toLocaleString()} contributions shipped`,
    `• ${s.longestStreak || 0}-day longest coding streak`,
    `• ${pr.mergeRate ?? 0}% pull request merge rate`,
    `• ${(repo.totalStars || 0).toLocaleString()} stars across ${repo.totalRepos || 0} public repositories`,
    `• Primary stack: ${topLang}`,
    `• Developer archetype: ${g.archetype || 'The Developer'} (${g.tier || 'Builder'} · ${(g.powerScore || 0).toLocaleString()} pts)`,
    ``,
    `You can generate yours (includes an interactive 3D contribution skyline, Time Machine, and AI roast/hype) for free here:`,
    shareUrl,
    ``,
    `#GitHub #SoftwareEngineering #OpenSource #Developer #Coding`,
  ].join('\n');

  const xIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(xPostText)}`;
  const linkedInUrl = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(linkedInPostText)}`;

  const [shareTip, setShareTip] = useState('');

  const handleSmartShare = async (platform) => {
    const targetUrl = platform === 'x' ? xIntentUrl : linkedInUrl;
    // Open composer immediately so popup blockers never block it
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    // Simultaneously copy active card PNG to clipboard so user can just Ctrl+V!
    try {
      if (cardRef.current && typeof ClipboardItem !== 'undefined') {
        const blob = await toBlob(cardRef.current, { pixelRatio: 2, cacheBust: true });
        if (blob) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setShareTip(`card png copied — press ctrl+v in your ${platform === 'x' ? 'X' : 'LinkedIn'} post!`);
          setTimeout(() => setShareTip(''), 4500);
          return;
        }
      }
    } catch {
      // fall through to text copy
    }
    try {
      await navigator.clipboard.writeText(platform === 'x' ? xPostText : linkedInPostText);
      setShareTip(`post text copied — paste into ${platform === 'x' ? 'X' : 'LinkedIn'}!`);
      setTimeout(() => setShareTip(''), 4000);
    } catch {
      // ignore
    }
  };

  // Last 14 weeks mini heatmap grid (14 cols x 7 rows) for the cards
  const miniWeeks = useMemo(() => {
    const days = (data.calendar || []).slice(-98);
    const cols = [];
    for (let i = 0; i < days.length; i += 7) cols.push(days.slice(i, i + 7));
    return cols;
  }, [data.calendar]);

  const maxDaily = Math.max(1, s.maxDaily || 1);

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2.5, cacheBust: true });
      const link = document.createElement('a');
      link.download = `gitwrapped-${data.username}-${style}-${activeTheme.id}.png`;
      link.href = dataUrl;
      link.click();
      setSaved(true);
      launchPixelConfetti({ colors: [activeTheme.main, activeTheme.caret, activeTheme.text], count: 52 });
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
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      {/* Style Switcher */}
      <div
        className="inline-flex flex-wrap justify-center p-1 rounded-lg border gap-1 max-w-full"
        style={{ backgroundColor: 'var(--sub-alt-color)', borderColor: 'var(--border-color)' }}
      >
        {STYLES.map((item) => {
          const Icon = item.icon;
          const active = style === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setStyle(item.id)}
              className="px-2 sm:px-3.5 py-1.5 rounded text-[10px] sm:text-xs font-bold flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: active ? 'var(--main-color)' : 'transparent',
                color: active ? 'var(--bg-color)' : 'var(--sub-color)',
              }}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* Exportable Card Container */}
      <div ref={cardRef} className="inline-block max-w-full p-2">
        {style === 'identity' && (
          <div
            className="relative w-full max-w-[348px] sm:max-w-[430px] sm:w-[430px] rounded-[24px] p-5 sm:p-6 text-left font-mono overflow-hidden"
            style={{
              background: `
                radial-gradient(circle at 12% 8%, color-mix(in srgb, ${activeTheme.main} 32%, transparent), transparent 50%),
                radial-gradient(circle at 92% 94%, color-mix(in srgb, ${activeTheme.caret} 26%, transparent), transparent 52%),
                linear-gradient(145deg, ${activeTheme.subAlt} 0%, ${activeTheme.bg} 55%, ${activeTheme.subAlt} 100%)
              `,
              border: `2px solid ${activeTheme.main}`,
              boxShadow: `0 20px 55px -15px color-mix(in srgb, ${activeTheme.main} 45%, #000000), inset 0 1px 0 rgba(255,255,255,0.16)`,
              color: activeTheme.text,
            }}
          >
            {/* Subtle Blueprint Grid */}
            <div
              className="absolute inset-0 pointer-events-none opacity-25"
              style={{
                backgroundImage: `radial-gradient(${activeTheme.main} 1px, transparent 1px)`,
                backgroundSize: '18px 18px',
              }}
            />

            {/* Diagonal Foil Gloss */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'linear-gradient(125deg, transparent 22%, rgba(255,255,255,0.08) 42%, rgba(255,255,255,0.02) 56%, transparent 72%)',
              }}
            />

            <div className="relative z-10">
              {/* Top Bar */}
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] mb-5">
                <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: activeTheme.main }}>
                  <Sparkles className="w-3 h-3" /> GITWRAPPED // {s.selectedYear || '365D'}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[9px] font-bold border"
                  style={{
                    backgroundColor: activeTheme.bg,
                    borderColor: activeTheme.main,
                    color: activeTheme.main,
                  }}
                >
                  {g.tier}
                </span>
              </div>

              {/* Profile Row */}
              <div className="flex items-center gap-4 mb-5">
                <div
                  className="p-[2px] rounded-2xl shrink-0"
                  style={{ background: `linear-gradient(135deg, ${activeTheme.main}, ${activeTheme.caret})` }}
                >
                  {data.avatarUrl ? (
                    <img
                      src={data.avatarUrl}
                      alt={data.username}
                      className="w-16 h-16 rounded-[14px] object-cover block"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div
                      className="w-16 h-16 rounded-[14px] flex items-center justify-center font-pixel text-xl"
                      style={{ color: activeTheme.main, backgroundColor: activeTheme.bg }}
                    >
                      {data.username.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xl sm:text-2xl font-extrabold truncate tracking-tight">
                    @{data.username}
                  </div>
                  <div className="text-xs font-bold mt-0.5" style={{ color: activeTheme.main }}>
                    {g.archetype}
                  </div>
                  <div className="text-[10px] mt-1 flex items-center gap-2" style={{ color: activeTheme.sub }}>
                    <span>{topLang}</span>
                    <span>•</span>
                    <span>{(repo.totalStars || 0).toLocaleString()} ★</span>
                  </div>
                </div>
              </div>

              {/* Hero Stat Banner */}
              <div
                className="rounded-xl p-4 mb-4 border flex items-end justify-between gap-4"
                style={{
                  backgroundColor: `color-mix(in srgb, ${activeTheme.bg} 78%, transparent)`,
                  borderColor: activeTheme.border,
                }}
              >
                <div>
                  <div className="text-[9px] uppercase tracking-[0.2em]" style={{ color: activeTheme.sub }}>
                    total contributions
                  </div>
                  <div
                    className="font-pixel text-3xl sm:text-4xl leading-none mt-1.5"
                    style={{
                      color: activeTheme.main,
                      textShadow: `0 0 22px color-mix(in srgb, ${activeTheme.main} 45%, transparent)`,
                    }}
                  >
                    {(s.totalCommits || 0).toLocaleString()}
                  </div>
                </div>

                {/* Real Mini Heatmap Sparkline */}
                <div className="flex gap-[2px] shrink-0 pb-0.5">
                  {miniWeeks.slice(-10).map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-[2px]">
                      {week.map((day) => {
                        const ratio = day.count / maxDaily;
                        const op = day.count > 0 ? 0.35 + Math.pow(ratio, 0.7) * 0.65 : 0.12;
                        return (
                          <div
                            key={day.date}
                            className="w-[6px] h-[6px] rounded-[1px]"
                            style={{
                              backgroundColor: day.count > 0 ? activeTheme.main : activeTheme.sub,
                              opacity: op,
                            }}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* 3 Compact Stat Tiles */}
              <div className="grid grid-cols-3 gap-2 mb-5">
                {[
                  { label: 'STREAK', value: `${s.longestStreak || 0}d` },
                  { label: 'PR MERGE', value: `${pr.mergeRate ?? 0}%` },
                  { label: 'POWER', value: (g.powerScore || 0).toLocaleString() },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl p-2.5 border text-center"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${activeTheme.bg} 72%, transparent)`,
                      borderColor: activeTheme.border,
                    }}
                  >
                    <div className="text-[8px] uppercase tracking-widest" style={{ color: activeTheme.sub }}>
                      {stat.label}
                    </div>
                    <div className="text-sm sm:text-base font-extrabold mt-0.5" style={{ color: activeTheme.text }}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div
                className="flex items-center justify-between text-[9px] uppercase tracking-widest pt-3 border-t"
                style={{ borderColor: activeTheme.border, color: activeTheme.sub }}
              >
                <span>theme // {activeTheme.name}</span>
                <span style={{ color: activeTheme.caret }}>gitwrapped-retro</span>
              </div>
            </div>
          </div>
        )}

        {style === 'receipt' && (
          <div className="relative w-full max-w-[320px] sm:max-w-[360px] sm:w-[360px] drop-shadow-2xl">
            {/* Sawtooth Top Edge */}
            <div
              className="h-3 w-full"
              style={{
                background: `linear-gradient(-45deg, ${activeTheme.bg} 6px, transparent 0), linear-gradient(45deg, ${activeTheme.bg} 6px, transparent 0)`,
                backgroundSize: '12px 12px',
              }}
            />

            <div
              className="relative px-6 py-5 text-left font-mono overflow-hidden"
              style={{
                background: `linear-gradient(180deg, ${activeTheme.bg} 0%, ${activeTheme.subAlt} 100%)`,
                color: activeTheme.text,
                borderLeft: `1px solid ${activeTheme.border}`,
                borderRight: `1px solid ${activeTheme.border}`,
              }}
            >
              {/* Angled Stamp Badge */}
              <div
                className="absolute top-14 right-3 px-2.5 py-1 rounded border-2 font-pixel text-[8px] tracking-widest uppercase pointer-events-none select-none"
                style={{
                  transform: 'rotate(14deg)',
                  borderColor: activeTheme.main,
                  color: activeTheme.main,
                  opacity: 0.72,
                }}
              >
                VERIFIED
              </div>

              <div className="text-center border-b-2 pb-3 mb-3.5" style={{ borderColor: activeTheme.sub, borderStyle: 'dashed' }}>
                <div className="font-pixel text-base tracking-wide" style={{ color: activeTheme.main }}>
                  GITWRAPPED
                </div>
                <div className="text-[9px] mt-1 tracking-[0.2em]" style={{ color: activeTheme.sub }}>
                  TERMINAL RECEIPT · {s.selectedYear || '365D'}
                </div>
                <div className="text-[10px] mt-1" style={{ color: activeTheme.sub }}>
                  ORD #{String((g.powerScore || 1000) % 9999).padStart(4, '0')} · {activeTheme.name.toUpperCase()}
                </div>
                <div className="text-sm font-extrabold mt-2" style={{ color: activeTheme.text }}>
                  @{data.username}
                </div>
              </div>

              <div className="space-y-1.5 text-[11px] border-b-2 pb-3 mb-3.5" style={{ borderColor: activeTheme.sub, borderStyle: 'dashed' }}>
                {[
                  ['01 COMMITS', (s.totalCommits || 0).toLocaleString()],
                  ['02 ACTIVE DAYS', `${s.activeDays || 0} D`],
                  ['03 MAX STREAK', `${s.longestStreak || 0} D`],
                  ['04 PEAK BURST', `${s.maxDaily || 0} /DAY`],
                  ['05 PR MERGED', `${pr.mergedCount || 0}/${pr.totalSampled || 0}`],
                  ['06 STARS EARNED', (repo.totalStars || 0).toLocaleString()],
                  ['07 PRIMARY STACK', topLang.toUpperCase()],
                  ['08 TROPHIES', `${unlockedCount}/${(g.achievements || []).length}`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <span style={{ color: activeTheme.sub }}>{k}</span>
                    <span className="font-bold">{v}</span>
                  </div>
                ))}
              </div>

              {topRepos.length > 0 && (
                <div className="space-y-1 text-[10px] border-b-2 pb-3 mb-3.5" style={{ borderColor: activeTheme.sub, borderStyle: 'dashed' }}>
                  <div className="text-[9px] tracking-[0.2em] mb-1.5" style={{ color: activeTheme.main }}>
                    ★ TOP REPOSITORIES
                  </div>
                  {topRepos.map((r) => (
                    <div key={r.name} className="flex justify-between gap-2">
                      <span className="truncate">{r.name}</span>
                      <span className="font-bold" style={{ color: activeTheme.main }}>
                        ★{r.stars}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-baseline mb-1">
                <span className="text-xs font-bold tracking-wider">POWER TOTAL</span>
                <span className="font-pixel text-lg" style={{ color: activeTheme.main }}>
                  {(g.powerScore || 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-[9px] mb-4" style={{ color: activeTheme.sub }}>
                <span>CLASS: {g.archetype?.toUpperCase()}</span>
                <span>{g.tier?.toUpperCase()}</span>
              </div>

              {/* Crisp CSS Barcode */}
              <div
                className="h-9 w-full rounded-sm mb-2 opacity-85"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, ${activeTheme.text} 0px, ${activeTheme.text} 2px, transparent 2px, transparent 4px, ${activeTheme.text} 4px, ${activeTheme.text} 5px, transparent 5px, transparent 9px, ${activeTheme.text} 9px, ${activeTheme.text} 12px, transparent 12px, transparent 14px)`,
                }}
              />
              <div className="text-center text-[9px] tracking-[0.22em]" style={{ color: activeTheme.sub }}>
                * THANK YOU FOR SHIPPING *
              </div>
            </div>

            {/* Sawtooth Bottom Edge */}
            <div
              className="h-3 w-full"
              style={{
                background: `linear-gradient(135deg, ${activeTheme.subAlt} 6px, transparent 0), linear-gradient(225deg, ${activeTheme.subAlt} 6px, transparent 0)`,
                backgroundSize: '12px 12px',
              }}
            />
          </div>
        )}

        {style === 'trading' && (
          <div
            className="relative w-full max-w-[326px] sm:max-w-[356px] sm:w-[356px] rounded-[24px] p-[3px] shadow-2xl"
            style={{
              background: `linear-gradient(135deg, ${activeTheme.main}, ${activeTheme.caret}, ${activeTheme.main})`,
              boxShadow: `0 22px 55px -16px color-mix(in srgb, ${activeTheme.main} 55%, #000000)`,
            }}
          >
            <div
              className="relative rounded-[21px] p-5 text-left font-mono overflow-hidden"
              style={{
                background: `
                  radial-gradient(circle at 50% 22%, color-mix(in srgb, ${activeTheme.main} 24%, transparent), transparent 55%),
                  linear-gradient(160deg, ${activeTheme.bg} 0%, ${activeTheme.subAlt} 100%)
                `,
                color: activeTheme.text,
              }}
            >
              {/* Foil Diagonal Shine */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(118deg, transparent 20%, rgba(255,255,255,0.11) 40%, rgba(255,255,255,0.03) 50%, transparent 66%)',
                }}
              />

              <div className="relative z-10">
                {/* Header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase tracking-[0.2em]" style={{ color: activeTheme.sub }}>
                      foil edition · {g.tier}
                    </div>
                    <div className="text-lg font-extrabold truncate leading-tight">
                      @{data.username}
                    </div>
                  </div>
                  <div
                    className="px-2.5 py-1 rounded-lg font-pixel text-xs shrink-0"
                    style={{ backgroundColor: activeTheme.main, color: activeTheme.bg }}
                  >
                    PWR {(g.powerScore || 0).toLocaleString()}
                  </div>
                </div>

                {/* Avatar Pedestal with Corner Reticles */}
                <div
                  className="relative rounded-2xl p-5 mb-3.5 border flex flex-col items-center gap-2.5"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${activeTheme.bg} 78%, transparent)`,
                    borderColor: activeTheme.border,
                  }}
                >
                  {/* Corner reticles */}
                  <span className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2" style={{ borderColor: activeTheme.caret }} />
                  <span className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2" style={{ borderColor: activeTheme.caret }} />
                  <span className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2" style={{ borderColor: activeTheme.caret }} />
                  <span className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2" style={{ borderColor: activeTheme.caret }} />

                  <div
                    className="p-[3px] rounded-2xl"
                    style={{
                      background: `linear-gradient(135deg, ${activeTheme.caret}, ${activeTheme.main})`,
                      boxShadow: `0 0 28px color-mix(in srgb, ${activeTheme.main} 40%, transparent)`,
                    }}
                  >
                    {data.avatarUrl ? (
                      <img
                        src={data.avatarUrl}
                        alt={data.username}
                        className="w-20 h-20 rounded-[13px] object-cover block"
                        crossOrigin="anonymous"
                      />
                    ) : (
                      <div
                        className="w-20 h-20 rounded-[13px] flex items-center justify-center font-pixel text-2xl"
                        style={{ color: activeTheme.main, backgroundColor: activeTheme.bg }}
                      >
                        {data.username.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="font-pixel text-[11px] tracking-wide" style={{ color: activeTheme.main }}>
                    {g.archetype}
                  </div>

                  {/* Rarity Stars */}
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-3.5 h-3.5"
                        style={{
                          color: idx < starCount ? activeTheme.main : activeTheme.sub,
                          fill: idx < starCount ? activeTheme.main : 'transparent',
                        }}
                      />
                    ))}
                  </div>

                  {/* Language Pills */}
                  {langs.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center gap-1 mt-0.5">
                      {langs.map((l) => (
                        <span
                          key={l.name}
                          className="text-[9px] px-2 py-0.5 rounded-full border font-bold"
                          style={{
                            backgroundColor: activeTheme.subAlt,
                            borderColor: activeTheme.border,
                            color: activeTheme.text,
                          }}
                        >
                          {l.name} {l.pct}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Power Bars */}
                <div className="space-y-2 text-[10px]">
                  {[
                    { label: 'ATK // COMMITS', val: s.totalCommits || 0, max: 2000, color: activeTheme.main },
                    { label: 'DEF // STREAK', val: s.longestStreak || 0, max: 120, color: activeTheme.caret },
                    { label: 'SPD // MERGE %', val: pr.mergeRate || 0, max: 100, color: activeTheme.main },
                    { label: 'REP // STARS', val: repo.totalStars || 0, max: 500, color: activeTheme.caret },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="tracking-wider" style={{ color: activeTheme.sub }}>{bar.label}</span>
                        <span className="font-bold" style={{ color: activeTheme.text }}>{bar.val.toLocaleString()}</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: activeTheme.bg }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(8, Math.round((bar.val / bar.max) * 100)))}%`,
                            backgroundColor: bar.color,
                            boxShadow: `0 0 10px color-mix(in srgb, ${bar.color} 55%, transparent)`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Serial Footer */}
                <div
                  className="flex justify-between items-center text-[9px] mt-4 pt-2.5 border-t uppercase tracking-widest"
                  style={{ borderColor: activeTheme.border, color: activeTheme.sub }}
                >
                  <span>ED.{s.selectedYear || '365D'} // #{String(unlockedCount).padStart(2, '0')} TRF</span>
                  <span style={{ color: activeTheme.main }}>{activeTheme.name}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {style === 'magazine' && (
          <div
            className="relative w-full max-w-[348px] sm:max-w-[380px] sm:w-[380px] rounded-[18px] p-5 text-left font-mono overflow-hidden border-2"
            style={{
              backgroundColor: activeTheme.bg,
              borderColor: activeTheme.main,
              color: activeTheme.text,
            }}
          >
            {/* Issue meta bar */}
            <div
              className="flex items-center justify-between text-[9px] uppercase tracking-[0.22em] pb-1.5 border-b"
              style={{ borderColor: activeTheme.border, color: activeTheme.sub }}
            >
              <span>VOL. {s.selectedYear || '2026'}</span>
              <span style={{ color: activeTheme.caret }}>DEV OF THE YEAR</span>
              <span>NO. {String(unlockedCount).padStart(2, '0')}</span>
            </div>

            {/* Oversized editorial masthead */}
            <div
              className="font-pixel font-bold text-center tracking-tight leading-none py-2.5 select-none whitespace-nowrap"
              style={{
                fontSize: 'clamp(1.6rem, 7.4vw, 2.15rem)',
                color: activeTheme.main,
              }}
            >
              GITWRAPPED
            </div>

            {/* Portrait frame */}
            <div
              className="relative rounded-xl overflow-hidden border p-4 flex flex-col items-center justify-center mb-3.5"
              style={{
                backgroundColor: activeTheme.subAlt,
                borderColor: activeTheme.border,
              }}
            >
              <div
                className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest"
                style={{ backgroundColor: activeTheme.main, color: activeTheme.bg }}
              >
                {topLang}
              </div>
              <div
                className="absolute top-2.5 right-2.5 text-[9px] font-bold uppercase tracking-widest"
                style={{ color: activeTheme.caret }}
              >
                {g.tier || 'Builder'}
              </div>

              {data.avatarUrl ? (
                <img
                  src={data.avatarUrl}
                  alt={data.username}
                  className="w-24 h-24 rounded-full object-cover border-2 my-3"
                  style={{ borderColor: activeTheme.main }}
                />
              ) : (
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center font-pixel text-2xl font-bold border-2 my-3"
                  style={{
                    borderColor: activeTheme.main,
                    backgroundColor: activeTheme.bg,
                    color: activeTheme.main,
                  }}
                >
                  {String(data.username || 'DEV').slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: activeTheme.sub }}>
                featuring
              </div>
              <div className="font-bold text-lg tracking-tight leading-tight mt-0.5" style={{ color: activeTheme.text }}>
                @{data.username}
              </div>
              <div
                className="font-pixel text-sm mt-1 uppercase tracking-wider"
                style={{ color: activeTheme.main }}
              >
                {g.archetype || 'The Developer'}
              </div>
            </div>

            {/* Magazine coverlines + barcode */}
            <div className="grid grid-cols-5 gap-3 items-end pt-1">
              <div className="col-span-3 space-y-1.5 text-[10px] leading-snug">
                <div className="font-bold uppercase tracking-wide" style={{ color: activeTheme.text }}>
                  EXCLUSIVE: <span style={{ color: activeTheme.main }}>{(s.totalCommits || 0).toLocaleString()}</span> commits shipped
                </div>
                <div className="uppercase tracking-wide" style={{ color: activeTheme.sub }}>
                  Inside the <span className="font-bold" style={{ color: activeTheme.caret }}>{s.longestStreak || 0}-day</span> streak
                </div>
                <div className="uppercase tracking-wide" style={{ color: activeTheme.sub }}>
                  PR merge rate hits <span className="font-bold" style={{ color: activeTheme.text }}>{pr.mergeRate ?? 0}%</span>
                </div>
              </div>

              <div className="col-span-2 flex flex-col items-end gap-1">
                <div className="text-[10px] font-bold tabular-nums" style={{ color: activeTheme.main }}>
                  {(g.powerScore || 0).toLocaleString()} PTS
                </div>
                {/* Crisp CSS barcode */}
                <div className="flex items-stretch h-7 gap-[2px] p-1 rounded border" style={{ borderColor: activeTheme.border, backgroundColor: activeTheme.bg }}>
                  {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1].map((w, idx) => (
                    <span
                      key={idx}
                      style={{
                        width: `${w}px`,
                        backgroundColor: idx % 2 === 0 ? activeTheme.text : 'transparent',
                      }}
                    />
                  ))}
                </div>
                <div className="text-[8px] uppercase tracking-[0.2em]" style={{ color: activeTheme.sub }}>
                  {activeTheme.name}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Primary spotlight CTA */}
      <div className="flex flex-col items-center gap-3 pt-2 w-full">
        {onOpenLeaderboard && (
          <button
            onClick={onOpenLeaderboard}
            className="retro-btn-primary px-6 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer tracking-wide transition-transform active:scale-[0.98]"
            title="View the global GitWrapped leaderboard"
          >
            <Trophy className="w-4 h-4" />
            {rank ? `ranked #${rank} · view leaderboard` : 'view leaderboard'}
          </button>
        )}

        {/* Essential card actions */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={handleDownload}
            disabled={exporting}
            className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {saved ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> : <Download className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />}
            {exporting ? 'exporting...' : saved ? 'downloaded' : 'download png'}
          </button>
          <button
            onClick={handleCopyPng}
            className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Copy card PNG image directly to clipboard"
          >
            {copiedImg ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> : <Copy className="w-3.5 h-3.5" style={{ color: 'var(--sub-color)' }} />}
            {copiedImg ? 'copied png' : 'copy png'}
          </button>
          <button
            onClick={handleExportReel}
            disabled={reelProgress !== null}
            className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
            title="Render a 10-second animated vertical video recap (.webm)"
          >
            <Film className="w-3.5 h-3.5" style={{ color: 'var(--caret-color)' }} />
            {reelProgress !== null ? `reel ${reelProgress}%` : '10s reel'}
          </button>
          <button
            onClick={() => handleSmartShare('x')}
            className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Opens curated X post & copies your card PNG to clipboard"
          >
            <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
            post on x
          </button>
          <button
            onClick={() => handleSmartShare('linkedin')}
            className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Opens curated LinkedIn post & copies your card PNG to clipboard"
          >
            linkedin
          </button>
          <button
            onClick={() => setShowCardThemes((v) => !v)}
            className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
            style={showCardThemes ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
          >
            <Palette className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
            {activeTheme.name}
          </button>
        </div>
      </div>

      {shareTip && (
        <div
          className="text-[11px] font-mono px-3 py-1.5 rounded-lg border"
          style={{
            backgroundColor: 'var(--sub-alt-color)',
            borderColor: 'var(--main-color)',
            color: 'var(--main-color)',
          }}
        >
          {shareTip}
        </div>
      )}

      {/* Exact same Monkeytype-style popup, scoped ONLY to the card */}
      <ThemePicker
        isOpen={showCardThemes}
        onClose={() => {
          setShowCardThemes(false);
          setCardPreviewId(null);
        }}
        selectedId={cardThemeId || pageTheme.id}
        onSelect={(id) => {
          setCardThemeId(id);
          setCardPreviewId(null);
        }}
        onPreview={(id) => setCardPreviewId(id || null)}
        placeholder="card theme only... (hover to preview)"
        footerText="updates card only · page theme stays unchanged"
        showToggles={false}
      />
    </motion.div>
  );
}
