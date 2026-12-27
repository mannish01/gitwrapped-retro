import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Palette,
  ArrowLeft,
  ArrowRight,
  Zap,
  KeyRound,
  X,
  Loader2,
  AlertTriangle,
  History,
  Home,
} from 'lucide-react';
import { useTheme } from './lib/ThemeContext';
import { fetchGitHubWrapped } from './lib/githubApi';
import { playSwitch, playWarp } from './lib/sfx';
import ThemePicker from './components/ThemePicker';
import SlideOverview from './components/slides/SlideOverview';
import SlideCodeCity from './components/slides/SlideCodeCity';
import SlideTimeMachine from './components/slides/SlideTimeMachine';
import SlideDeepDive from './components/slides/SlideDeepDive';
import SlideRhythm from './components/slides/SlideRhythm';
import SlideArchetype from './components/slides/SlideArchetype';
import SlideAchievements from './components/slides/SlideAchievements';
import SlideCardExport from './components/slides/SlideCardExport';

const SLIDE_LABELS = [
  'stats',
  '3d city',
  'time machine',
  'pr & repos',
  'rhythm',
  'archetype',
  'trophies',
  'card',
];

const TOKEN_STORAGE_KEY = 'gw_retro_pat';

export default function App() {
  const { themes, savedTheme, selectTheme, openPicker, sfxEnabled } = useTheme();

  const [usernameInput, setUsernameInput] = useState('');
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [showTokenModal, setShowTokenModal] = useState(false);

  const [wrapped, setWrapped] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);

  const saveToken = (val) => {
    setToken(val);
    try {
      if (val.trim()) localStorage.setItem(TOKEN_STORAGE_KEY, val.trim());
      else localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const loadUser = useCallback(
    async (targetUser, year = null, resetSlide = true) => {
      const clean = (targetUser || '').trim();
      if (!clean) return;
      setLoading(true);
      setError('');
      try {
        const result = await fetchGitHubWrapped(clean, { year, token });
        setWrapped(result);
        if (resetSlide) setSlideIndex(0);
        if (sfxEnabled) playWarp();
      } catch (err) {
        setError(err.message || 'Failed to load GitHub profile.');
      } finally {
        setLoading(false);
      }
    },
    [token, sfxEnabled]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    loadUser(usernameInput);
  };

  const handleWarpYear = useCallback(
    (yr) => {
      if (!wrapped) return;
      loadUser(wrapped.username, yr, false);
    },
    [wrapped, loadUser]
  );

  const nextSlide = useCallback(() => {
    setSlideIndex((i) => {
      const n = Math.min(SLIDE_LABELS.length - 1, i + 1);
      if (n !== i && sfxEnabled) playSwitch();
      return n;
    });
  }, [sfxEnabled]);

  const prevSlide = useCallback(() => {
    setSlideIndex((i) => {
      const n = Math.max(0, i - 1);
      if (n !== i && sfxEnabled) playSwitch();
      return n;
    });
  }, [sfxEnabled]);

  useEffect(() => {
    if (!wrapped) return;
    const onKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === 'ArrowRight') nextSlide();
      else if (e.key === 'ArrowLeft') prevSlide();
      else if (e.key === 'Escape') setWrapped(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wrapped, nextSlide, prevSlide]);

  const renderSlide = () => {
    if (!wrapped) return null;
    switch (slideIndex) {
      case 0:
        return <SlideOverview data={wrapped} />;
      case 1:
        return <SlideCodeCity data={wrapped} />;
      case 2:
        return <SlideTimeMachine data={wrapped} onWarpYear={handleWarpYear} />;
      case 3:
        return <SlideDeepDive data={wrapped} />;
      case 4:
        return <SlideRhythm data={wrapped} />;
      case 5:
        return <SlideArchetype data={wrapped} />;
      case 6:
        return <SlideAchievements data={wrapped} />;
      case 7:
        return <SlideCardExport data={wrapped} />;
      default:
        return <SlideOverview data={wrapped} />;
    }
  };

  return (
    <div className="min-h-dvh flex flex-col relative font-mono">
      <div className="retro-bg" />
      <ThemePicker />

      {/* Token Modal */}
      <AnimatePresence>
        {showTokenModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTokenModal(false)}
            className="fixed inset-0 z-[280] flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(5px)' }}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="retro-panel rounded-xl p-5 w-full max-w-md"
              style={{ backgroundColor: 'var(--bg-color)' }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--main-color)' }}>
                  <KeyRound className="w-4 h-4" /> optional github token
                </span>
                <button
                  onClick={() => setShowTokenModal(false)}
                  className="cursor-pointer"
                  style={{ color: 'var(--sub-color)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs mb-3 leading-relaxed" style={{ color: 'var(--sub-color)' }}>
                stored only in your browser localStorage. unlocks 5,000 req/hr rate limits and detailed PR diff stats (+add / -del / files changed).
              </p>
              <input
                type="password"
                value={token}
                onChange={(e) => saveToken(e.target.value)}
                placeholder="ghp_..."
                className="w-full px-3 py-2 rounded-lg border text-xs outline-none mb-3"
                style={{
                  backgroundColor: 'var(--sub-alt-color)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-color)',
                }}
              />
              <div className="flex justify-end gap-2">
                {token && (
                  <button
                    onClick={() => saveToken('')}
                    className="retro-btn px-3 py-1.5 rounded text-xs cursor-pointer"
                  >
                    clear
                  </button>
                )}
                <button
                  onClick={() => setShowTokenModal(false)}
                  className="retro-btn-primary px-4 py-1.5 rounded text-xs font-bold cursor-pointer"
                >
                  done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3 z-20">
        <button
          onClick={() => setWrapped(null)}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <span className="font-pixel text-base sm:text-lg tracking-tight" style={{ color: 'var(--main-color)' }}>
            GW
          </span>
          <span className="text-sm sm:text-base font-bold" style={{ color: 'var(--text-color)' }}>
            gitwrapped
          </span>
          <span className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded retro-chip">
            retro
          </span>
        </button>

        <div className="flex items-center gap-2">
          {wrapped && (
            <button
              onClick={() => setWrapped(null)}
              className="retro-btn px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 cursor-pointer"
              title="Back to home (Esc)"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">home</span>
            </button>
          )}
          <button
            onClick={() => setShowTokenModal(true)}
            className="retro-btn px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 cursor-pointer"
            style={token ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
            title="Optional GitHub Token"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{token ? 'token set' : 'token'}</span>
          </button>
          <button
            onClick={openPicker}
            className="retro-btn px-3 py-1.5 rounded-lg text-[11px] flex items-center gap-2 cursor-pointer"
            title="Switch theme (T or Ctrl+K)"
          >
            <Palette className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
            <span>{savedTheme.name}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pb-6 z-10 w-full max-w-6xl mx-auto">
        {!wrapped ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl text-center flex flex-col items-center gap-6 py-8"
          >
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.35em]" style={{ color: 'var(--main-color)' }}>
                terminal edition // 3d skyline · time machine · pr intel
              </p>
              <h1 className="font-pixel text-3xl sm:text-5xl leading-tight" style={{ color: 'var(--text-color)' }}>
                your year in <span style={{ color: 'var(--main-color)' }}>code</span>
                <span className="retro-caret ml-1" />
              </h1>
              <p className="text-xs sm:text-sm max-w-lg mx-auto" style={{ color: 'var(--sub-color)' }}>
                unwrap any github profile with an interactive 3d contribution city, year-over-year time machine, deep pr analytics, and 14 monkeytype-inspired themes.
              </p>
            </div>

            {/* Username Prompt */}
            <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3">
              <div
                className="retro-panel rounded-xl flex items-center px-3 py-2 gap-2 border-2 focus-within:border-[var(--main-color)]"
                style={{ backgroundColor: 'var(--sub-alt-color)' }}
              >
                <span className="text-sm font-bold select-none" style={{ color: 'var(--main-color)' }}>
                  &gt;
                </span>
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="enter github username"
                  className="flex-1 bg-transparent outline-none text-sm sm:text-base py-1.5 min-w-0"
                  style={{ color: 'var(--text-color)' }}
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="retro-btn-primary px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                  run
                </button>
              </div>

              {error && (
                <div
                  className="text-xs flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border"
                  style={{
                    color: 'var(--error-color)',
                    borderColor: 'var(--error-color)',
                    backgroundColor: 'var(--sub-alt-color)',
                  }}
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setUsernameInput('demo');
                    loadUser('demo');
                  }}
                  className="underline cursor-pointer"
                  style={{ color: 'var(--main-color)' }}
                >
                  try interactive demo
                </button>
                <span style={{ color: 'var(--sub-color)' }}>·</span>
                <button
                  type="button"
                  onClick={openPicker}
                  className="cursor-pointer hover:underline"
                  style={{ color: 'var(--sub-color)' }}
                >
                  press [t] to switch theme
                </button>
              </div>
            </form>

            {/* Quick live Monkeytype-inspired theme strip */}
            <div className="w-full pt-4">
              <div className="text-[10px] uppercase tracking-widest mb-2.5" style={{ color: 'var(--sub-color)' }}>
                instant theme preview
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {themes.slice(0, 10).map((t) => {
                  const active = t.id === savedTheme.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        selectTheme(t.id);
                        if (sfxEnabled) playSwitch();
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border cursor-pointer"
                      style={{
                        backgroundColor: t.bg,
                        color: t.main,
                        borderColor: active ? t.main : 'rgba(128,128,128,0.28)',
                        boxShadow: active ? `0 0 0 1px ${t.main}` : 'none',
                      }}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.main }} />
                      {t.name}
                    </button>
                  );
                })}
                <button
                  onClick={openPicker}
                  className="px-2.5 py-1 rounded-full text-[11px] border cursor-pointer retro-btn"
                >
                  +{themes.length - 10} more
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="w-full flex flex-col items-center gap-4">
            {/* Time Machine Quick Year Bar */}
            {wrapped.stats?.years?.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                <span className="flex items-center gap-1 mr-1" style={{ color: 'var(--sub-color)' }}>
                  <History className="w-3.5 h-3.5" /> era:
                </span>
                <button
                  onClick={() => handleWarpYear(null)}
                  className="px-2.5 py-0.5 rounded border cursor-pointer"
                  style={{
                    backgroundColor: !wrapped.stats.selectedYear ? 'var(--main-color)' : 'transparent',
                    borderColor: !wrapped.stats.selectedYear ? 'var(--main-color)' : 'var(--border-color)',
                    color: !wrapped.stats.selectedYear ? 'var(--bg-color)' : 'var(--sub-color)',
                  }}
                >
                  365d
                </button>
                {wrapped.stats.years.map((yr) => {
                  const active = wrapped.stats.selectedYear === yr;
                  return (
                    <button
                      key={yr}
                      onClick={() => handleWarpYear(yr)}
                      className="px-2.5 py-0.5 rounded border cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--main-color)' : 'transparent',
                        borderColor: active ? 'var(--main-color)' : 'var(--border-color)',
                        color: active ? 'var(--bg-color)' : 'var(--sub-color)',
                      }}
                    >
                      {yr}
                    </button>
                  );
                })}
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin ml-1" style={{ color: 'var(--main-color)' }} />}
              </div>
            )}

            {/* Active Slide */}
            <div className="w-full min-h-[420px] flex items-center justify-center py-2">
              <AnimatePresence mode="wait">
                <div key={`${wrapped.username}-${wrapped.stats?.selectedYear || '365d'}-${slideIndex}`} className="w-full">
                  {renderSlide()}
                </div>
              </AnimatePresence>
            </div>

            {/* Bottom Navigation */}
            <div className="w-full max-w-3xl flex flex-col items-center gap-3 pt-2">
              {/* Clickable segment tabs */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {SLIDE_LABELS.map((label, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={label}
                      onClick={() => {
                        setSlideIndex(idx);
                        if (sfxEnabled) playSwitch();
                      }}
                      className="px-2.5 py-1 rounded text-[10px] sm:text-[11px] uppercase tracking-wider border cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--main-color)' : 'var(--sub-alt-color)',
                        borderColor: active ? 'var(--main-color)' : 'var(--border-color)',
                        color: active ? 'var(--bg-color)' : 'var(--sub-color)',
                        fontWeight: active ? 700 : 500,
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={prevSlide}
                  disabled={slideIndex === 0}
                  className="retro-btn px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> prev
                </button>
                <span className="text-[11px] tabular-nums" style={{ color: 'var(--sub-color)' }}>
                  {slideIndex + 1} / {SLIDE_LABELS.length}
                </span>
                <button
                  onClick={nextSlide}
                  disabled={slideIndex === SLIDE_LABELS.length - 1}
                  className="retro-btn-primary px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
                >
                  next <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Monkeytype-style footer hints */}
      <footer
        className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[10px] z-10"
        style={{ color: 'var(--sub-color)' }}
      >
        <div className="flex items-center gap-3">
          <span>[t] / [ctrl+k] theme</span>
          <span>[←/→] slide</span>
          <span>[esc] home</span>
        </div>
        <div>
          theme: <span style={{ color: 'var(--main-color)' }}>{savedTheme.name}</span>
          {wrapped?.isDemo && <span className="ml-2">· demo mode</span>}
        </div>
      </footer>
    </div>
  );
}
