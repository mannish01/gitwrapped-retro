import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Swords,
  Share2,
  Check,
  Building2,
  Music,
  VolumeX,
  Play,
  Pause,
  Star,
  Trophy,
  Grid3X3,
} from 'lucide-react';
import { useTheme } from './lib/ThemeContext';
import { fetchGitHubWrapped } from './lib/githubApi';
import { playSwitch, playWarp } from './lib/sfx';
import { retroSynth } from './lib/synth';
import ThemePicker from './components/ThemePicker';
import ShortcutModal from './components/ShortcutModal';
import WrappedBackdrop from './components/WrappedBackdrop';
import BattleView from './components/BattleView';
import OrgView from './components/OrgView';
import LeaderboardView from './components/LeaderboardView';
import HeatmapView from './components/HeatmapView';
import SlideOverview from './components/slides/SlideOverview';
import SlideCodeCity from './components/slides/SlideCodeCity';
import SlideTimeMachine from './components/slides/SlideTimeMachine';
import SlideDeepDive from './components/slides/SlideDeepDive';
import SlideRhythm from './components/slides/SlideRhythm';
import SlideArchetype from './components/slides/SlideArchetype';
import SlideAchievements from './components/slides/SlideAchievements';
import SlideArcade from './components/slides/SlideArcade';
import SlideRoastHype from './components/slides/SlideRoastHype';
import SlideCardExport from './components/slides/SlideCardExport';

const SLIDE_LABELS = [
  'stats',
  '3d city',
  'time machine',
  'pr & repos',
  'rhythm',
  'archetype',
  'trophies',
  'arcade',
  'roast/hype',
  'card',
];

const TOKEN_STORAGE_KEY = 'gw_retro_pat';
const HISTORY_STORAGE_KEY = 'gw_recent_users';

export default function App() {
  const { themes, savedTheme, selectTheme, openPicker, sfxEnabled } = useTheme();

  const [usernameInput, setUsernameInput] = useState('');
  const [recentUsers, setRecentUsers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [showTokenModal, setShowTokenModal] = useState(false);

  const [wrapped, setWrapped] = useState(null);
  const [battleMode, setBattleMode] = useState(false);
  const [battlePreset, setBattlePreset] = useState(null);
  const [orgMode, setOrgMode] = useState(false);
  const [lbMode, setLbMode] = useState(false);
  const [heatmapMode, setHeatmapMode] = useState(false);
  const [heatmapPreset, setHeatmapPreset] = useState('');
  const [userRank, setUserRank] = useState(null);
  const [musicOn, setMusicOn] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDir, setSlideDir] = useState(1); // 1 = forward, -1 = backward
  const [linkCopied, setLinkCopied] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [repoStars, setRepoStars] = useState(null);
  const [bootStep, setBootStep] = useState(0);

  // Fetch live star count for mannish01/gitwrapped-retro (cached in sessionStorage)
  useEffect(() => {
    const KEY = 'gw_repo_stars';
    try {
      const cached = sessionStorage.getItem(KEY);
      if (cached !== null) {
        setRepoStars(Number(cached));
        return;
      }
    } catch {
      // ignore
    }
    fetch('https://api.github.com/repos/mannish01/gitwrapped-retro')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (typeof json?.stargazers_count === 'number') {
          setRepoStars(json.stargazers_count);
          try {
            sessionStorage.setItem(KEY, String(json.stargazers_count));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {});
  }, []);
  const touchStartRef = useRef(null);

  const BOOT_LINES = [
    'initializing retro terminal...',
    'fetching profile & repositories...',
    'building multi-year timeline...',
    'assembling 3d contribution skyline...',
    'ready to unwrap.',
  ];

  useEffect(() => {
    if (!loading) {
      setBootStep(0);
      return;
    }
    const id = setInterval(() => {
      setBootStep((s) => Math.min(BOOT_LINES.length - 1, s + 1));
    }, 320);
    return () => clearInterval(id);
  }, [loading]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Smooth scroll to top whenever the active slide changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slideIndex]);

  // Sync document title dynamically with active user/mode
  useEffect(() => {
    if (wrapped) {
      document.title = `@${wrapped.username} — gitwrapped`;
    } else if (battleMode) {
      document.title = `1v1 battle — gitwrapped`;
    } else if (orgMode) {
      document.title = `org wrapped — gitwrapped`;
    } else if (heatmapMode) {
      document.title = `all years heatmap — gitwrapped`;
    } else {
      document.title = `gitwrapped — by @mannish01`;
    }
  }, [wrapped, battleMode, orgMode, heatmapMode]);

  // Sync procedural synth vibe whenever active theme changes
  useEffect(() => {
    retroSynth.setTheme(savedTheme.id);
  }, [savedTheme.id]);

  // Stop synth cleanly on unmount
  useEffect(() => {
    return () => retroSynth.stop();
  }, []);

  const toggleMusic = () => {
    const playing = retroSynth.toggle(savedTheme.id);
    setMusicOn(playing);
  };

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
        setBattleMode(false);
        setOrgMode(false);
        setLbMode(false);
        setHeatmapMode(false);
        if (resetSlide) setSlideIndex(0);
        if (sfxEnabled) playWarp();
        if (!result.isDemo) {
          setRecentUsers((prev) => {
            const next = [result.username, ...prev.filter((u) => u.toLowerCase() !== result.username.toLowerCase())].slice(0, 5);
            try {
              localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });

          // Auto-record real 365d profiles onto the global leaderboard (deferred so slide load stays instant)
          if (!year) {
            const payload = {
              username: result.username,
              avatarUrl: result.avatarUrl || '',
              powerScore: result.gamified?.powerScore || 0,
              commits: result.stats?.totalCommits || 0,
              streak: result.stats?.longestStreak || 0,
              tier: result.gamified?.tier || 'Builder',
              topLang: result.languages?.[0]?.name || 'Code',
            };
            setTimeout(() => {
              fetch('/api/leaderboard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
              })
                .then((r) => (r.ok ? r.json() : null))
                .then((json) => {
                  if (json?.ok && typeof json.rank === 'number') setUserRank(json.rank);
                })
                .catch(() => {
                  // silent — never block user experience
                });
            }, 1500);
          }
        } else {
          setUserRank(null);
        }
        const url = new URL(window.location.href);
        url.searchParams.set('user', result.username);
        if (year) url.searchParams.set('year', String(year));
        else url.searchParams.delete('year');
        url.searchParams.set('theme', savedTheme.id);
        window.history.replaceState({}, '', url.toString());
      } catch (err) {
        setError(err.message || 'Failed to load GitHub profile.');
      } finally {
        setLoading(false);
      }
    },
    [token, sfxEnabled, savedTheme.id]
  );

  // Keep URL ?theme= in sync with the user's selected theme so reloading never reverts it
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has('theme') && url.searchParams.get('theme') !== savedTheme.id) {
      url.searchParams.set('theme', savedTheme.id);
      window.history.replaceState({}, '', url.toString());
    }
  }, [savedTheme.id]);

  // Hydrate deep-linked URL (?user=...&year=...&theme=...) on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlTheme = params.get('theme');
    const urlUser = params.get('user');
    const urlYear = params.get('year');
    const urlBattle = params.get('battle');
    const urlHeatmap = params.get('heatmap');
    let hasSavedTheme = false;
    try {
      hasSavedTheme = !!localStorage.getItem('gw_retro_theme');
    } catch {
      // ignore
    }
    if (urlTheme && !hasSavedTheme) selectTheme(urlTheme);
    if (urlHeatmap) {
      setHeatmapPreset(urlHeatmap.trim());
      setHeatmapMode(true);
      return;
    }
    if (urlBattle) {
      const [u1, u2] = urlBattle.split(',').map((v) => v.trim()).filter(Boolean);
      if (u1 && u2) {
        setBattlePreset({ user1: u1, user2: u2 });
        setBattleMode(true);
        return;
      }
    }
    if (urlUser) {
      setUsernameInput(urlUser);
      const yr = urlYear && /^\d{4}$/.test(urlYear) ? parseInt(urlYear, 10) : null;
      loadUser(urlUser, yr, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyShareLink = async () => {
    if (!wrapped) return;
    const url = new URL(window.location.href);
    url.searchParams.set('user', wrapped.username);
    if (wrapped.stats?.selectedYear) url.searchParams.set('year', String(wrapped.stats.selectedYear));
    else url.searchParams.delete('year');
    url.searchParams.set('theme', savedTheme.id);
    try {
      await navigator.clipboard.writeText(url.toString());
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // ignore
    }
  };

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
    setSlideDir(1);
    setSlideIndex((i) => {
      const n = Math.min(SLIDE_LABELS.length - 1, i + 1);
      if (n !== i && sfxEnabled) playSwitch();
      return n;
    });
  }, [sfxEnabled]);

  const prevSlide = useCallback(() => {
    setSlideDir(-1);
    setSlideIndex((i) => {
      const n = Math.max(0, i - 1);
      if (n !== i && sfxEnabled) playSwitch();
      return n;
    });
  }, [sfxEnabled]);

  const handleTouchStart = (e) => {
    if (e.target?.closest?.('canvas, [data-no-swipe], .overflow-x-auto')) return;
    touchStartRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartRef.current;
    const dx = endX - touchStartRef.current;
    touchStartRef.current = null;
    if (Math.abs(dx) > 65) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  };

  // Story auto-play timer (advances slide every 6s)
  useEffect(() => {
    if (!autoPlay || !wrapped) return;
    const id = setInterval(() => {
      setSlideDir(1);
      setSlideIndex((i) => {
        if (i >= SLIDE_LABELS.length - 1) {
          setAutoPlay(false);
          return i;
        }
        return i + 1;
      });
    }, 6000);
    return () => clearInterval(id);
  }, [autoPlay, wrapped]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }
      if (!wrapped) return;
      if (e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((p) => !p);
      } else if (e.key === 'ArrowRight') nextSlide();
      else if (e.key === 'ArrowLeft') prevSlide();
      else if (e.key === 'Escape') {
        setAutoPlay(false);
        setWrapped(null);
      }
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
        return (
          <SlideArchetype
            data={wrapped}
            onBattle={(opponent) => {
              setBattlePreset({ user1: wrapped.username, user2: opponent });
              setWrapped(null);
              setOrgMode(false);
              setLbMode(false);
              setHeatmapMode(false);
              setBattleMode(true);
            }}
          />
        );
      case 6:
        return <SlideAchievements data={wrapped} />;
      case 7:
        return <SlideArcade data={wrapped} />;
      case 8:
        return <SlideRoastHype data={wrapped} />;
      case 9:
        return (
          <SlideCardExport
            data={wrapped}
            rank={userRank}
            onOpenLeaderboard={() => {
              setWrapped(null);
              setBattleMode(false);
              setOrgMode(false);
              setHeatmapMode(false);
              setLbMode(true);
            }}
          />
        );
      default:
        return <SlideOverview data={wrapped} />;
    }
  };

  return (
    <div className="min-h-dvh flex flex-col relative font-mono">
      <div className="retro-bg" />
      {wrapped && <WrappedBackdrop slideIndex={slideIndex} />}
      <ThemePicker />
      <ShortcutModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />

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
              <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <button
                  onClick={() => {
                    try {
                      sessionStorage.clear();
                      Object.keys(localStorage)
                        .filter((k) => k.startsWith('gw_cache_'))
                        .forEach((k) => localStorage.removeItem(k));
                      localStorage.removeItem('gw_snake_hi');
                      localStorage.removeItem('gw_recent_users');
                      localStorage.removeItem('gw_custom_theme');
                      setRecentUsers([]);
                    } catch {
                      // ignore
                    }
                    setShowTokenModal(false);
                  }}
                  className="retro-btn px-3 py-1.5 rounded text-[11px] cursor-pointer"
                  style={{ color: 'var(--error-color)' }}
                  title="Clear API cache, recent history, custom theme, and Snake high score"
                >
                  reset cache &amp; data
                </button>
                <div className="flex gap-2">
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
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed Top Navbar (subtle blur only on scroll) */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 w-full transition-all duration-300 ${scrolled ? 'backdrop-blur-[6px]' : ''}`}
        style={{
          backgroundColor: scrolled
            ? 'color-mix(in srgb, var(--bg-color) 45%, transparent)'
            : 'transparent',
        }}
      >
        <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
        <button
          onClick={() => setWrapped(null)}
          className="flex flex-col items-start leading-none cursor-pointer group shrink-0"
        >
          <span className="font-pixel font-bold text-base sm:text-2xl md:text-3xl tracking-tight leading-none" style={{ color: 'var(--main-color)' }}>
            gitwrapped
          </span>
          <span className="text-[9px] sm:text-[11px] mt-0.5 sm:mt-1 tracking-wider font-medium" style={{ color: 'var(--sub-color)' }}>
            by @mannish01
          </span>
        </button>

        {wrapped && (
          <div
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono"
            style={{
              backgroundColor: 'var(--sub-alt-color)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-color)',
            }}
          >
            <span style={{ color: 'var(--main-color)' }}>@{wrapped.username}</span>
            <span style={{ color: 'var(--sub-color)' }}>·</span>
            <span style={{ color: 'var(--sub-color)' }}>{wrapped.stats?.selectedYear || '365d'}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-1 sm:gap-2 shrink-0">
          {(wrapped || battleMode || orgMode || lbMode || heatmapMode) && (
            <button
              onClick={() => {
                setWrapped(null);
                setBattleMode(false);
                setOrgMode(false);
                setLbMode(false);
                setHeatmapMode(false);
                setHeatmapPreset('');
              }}
              className="retro-btn p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 cursor-pointer"
              title="Back to home (Esc)"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">home</span>
            </button>
          )}
          <button
            onClick={() => {
              setWrapped(null);
              setBattleMode(false);
              setOrgMode(false);
              setHeatmapMode(false);
              setLbMode(true);
            }}
            className="retro-btn p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 cursor-pointer"
            style={lbMode ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
            title="Public Leaderboard"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ranks</span>
          </button>
          <button
            onClick={() => {
              setWrapped(null);
              setBattleMode(false);
              setLbMode(false);
              setHeatmapMode(false);
              setOrgMode(true);
            }}
            className="retro-btn p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 cursor-pointer"
            style={orgMode ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
            title="Team / Org Wrapped"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">org</span>
          </button>
          <button
            onClick={() => {
              setWrapped(null);
              setOrgMode(false);
              setHeatmapMode(false);
              setBattleMode(true);
            }}
            className="retro-btn p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 cursor-pointer"
            style={battleMode ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
            title="1v1 Code Battle"
          >
            <Swords className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">battle</span>
          </button>

          <span className="hidden sm:block w-px h-4 mx-0.5" style={{ backgroundColor: 'var(--border-color)' }} />

          <button
            onClick={toggleMusic}
            className="hidden sm:flex retro-btn p-1.5 rounded-lg text-[11px] items-center justify-center cursor-pointer"
            style={musicOn ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
            title="Toggle procedural theme-aware soundtrack"
          >
            {musicOn ? <Music className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          {wrapped && (
            <button
              onClick={copyShareLink}
              className="retro-btn p-1.5 rounded-lg text-[11px] flex items-center justify-center cursor-pointer"
              title="Copy shareable link with active theme"
            >
              {linkCopied ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> : <Share2 className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            onClick={() => setShowTokenModal(true)}
            className="hidden sm:flex retro-btn p-1.5 rounded-lg text-[11px] items-center justify-center cursor-pointer relative"
            style={token ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
            title={token ? 'GitHub Token set' : 'Optional GitHub Token'}
          >
            <KeyRound className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={openPicker}
            className="retro-btn p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 cursor-pointer"
            title={`Switch theme: ${savedTheme.name} (T or Ctrl+K)`}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--main-color)' }} />
            <span className="hidden md:inline max-w-[92px] truncate">{savedTheme.name}</span>
          </button>
        </div>
        </div>
      </header>

      {/* Top-right Star button just below fixed navbar */}
      <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 flex justify-end pt-[62px] sm:pt-[74px] pb-2 z-20">
        <a
          href="https://github.com/mannish01/gitwrapped-retro"
          target="_blank"
          rel="noreferrer"
          className="retro-btn px-2.5 py-1 rounded-full text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
          title="Star gitwrapped-retro on GitHub"
        >
          <Star className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
          <span>star</span>
          {repoStars !== null && (
            <span
              className="tabular-nums pl-1.5 border-l text-[10px] font-bold"
              style={{ borderColor: 'var(--border-color)', color: 'var(--main-color)' }}
            >
              {repoStars.toLocaleString()}
            </span>
          )}
        </a>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pb-6 z-10 w-full max-w-6xl mx-auto">
        {battleMode ? (
          <BattleView
            token={token}
            initialUsers={battlePreset}
            onBack={() => {
              setBattleMode(false);
              setBattlePreset(null);
            }}
          />
        ) : orgMode ? (
          <OrgView token={token} onBack={() => setOrgMode(false)} />
        ) : heatmapMode ? (
          <HeatmapView
            initialUser={heatmapPreset}
            onBack={() => {
              setHeatmapMode(false);
              setHeatmapPreset('');
            }}
          />
        ) : lbMode ? (
          <LeaderboardView
            onBack={() => setLbMode(false)}
            onSelectUser={(u) => {
              setLbMode(false);
              setUsernameInput(u);
              loadUser(u);
            }}
            onBattle={(opponent) => {
              const challenger = recentUsers[0] || '';
              setBattlePreset(challenger ? { user1: challenger, user2: opponent } : { user1: opponent, user2: '' });
              setLbMode(false);
              setOrgMode(false);
              setWrapped(null);
              setBattleMode(true);
            }}
          />
        ) : !wrapped ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl text-center flex flex-col items-center gap-6 py-8"
          >
            <div className="space-y-3">
              <h1 className="font-pixel text-3xl sm:text-5xl leading-tight" style={{ color: 'var(--text-color)' }}>
                your year in <span style={{ color: 'var(--main-color)' }}>code</span>
                <span className="retro-caret ml-1" />
              </h1>
              <p className="text-xs sm:text-sm max-w-md mx-auto" style={{ color: 'var(--sub-color)' }}>
                enter any github username to view your commits, streaks, pull requests, and top repositories.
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

              {loading && (
                <div
                  className="retro-panel rounded-lg p-3 text-left text-[11px] space-y-1 font-mono"
                  style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)' }}
                >
                  {BOOT_LINES.slice(0, bootStep + 1).map((line, idx) => (
                    <div key={line} className="flex items-center justify-between gap-2">
                      <span style={{ color: idx === bootStep ? 'var(--text-color)' : 'var(--sub-color)' }}>
                        &gt; {line}
                      </span>
                      <span style={{ color: idx < bootStep ? 'var(--main-color)' : 'var(--caret-color)' }}>
                        {idx < bootStep ? '[OK]' : '...'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <div
                  className="text-xs flex flex-col gap-2 px-3 py-2.5 rounded-lg border text-left"
                  style={{
                    color: 'var(--error-color)',
                    borderColor: 'var(--error-color)',
                    backgroundColor: 'var(--sub-alt-color)',
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setUsernameInput('demo');
                        loadUser('demo');
                      }}
                      className="retro-btn px-2.5 py-1 rounded text-[10px] cursor-pointer"
                    >
                      try demo
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTokenModal(true)}
                      className="retro-btn px-2.5 py-1 rounded text-[10px] cursor-pointer"
                    >
                      add token
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setUsernameInput('demo');
                    loadUser('demo');
                  }}
                  className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
                  demo
                </button>
                <button
                  type="button"
                  onClick={() => setBattleMode(true)}
                  className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" style={{ color: 'var(--caret-color)' }} />
                  1v1 battle
                </button>
                <button
                  type="button"
                  onClick={() => setOrgMode(true)}
                  className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" style={{ color: 'var(--sub-color)' }} />
                  org wrapped
                </button>
                <button
                  type="button"
                  onClick={() => setHeatmapMode(true)}
                  className="retro-btn px-3.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Grid3X3 className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
                  recap
                </button>
              </div>

              {recentUsers.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 text-[11px]">
                  <span style={{ color: 'var(--sub-color)' }}>recent:</span>
                  {recentUsers.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setUsernameInput(u);
                        loadUser(u);
                      }}
                      className="retro-chip px-2.5 py-0.5 rounded-full cursor-pointer hover:border-[var(--main-color)]"
                      style={{ color: 'var(--text-color)' }}
                    >
                      @{u}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setRecentUsers([]);
                      try {
                        localStorage.removeItem(HISTORY_STORAGE_KEY);
                      } catch {
                        // ignore
                      }
                    }}
                    className="px-1.5 cursor-pointer hover:opacity-100 opacity-60"
                    style={{ color: 'var(--sub-color)' }}
                    title="Clear recent history"
                  >
                    ×
                  </button>
                </div>
              )}
            </form>
          </motion.div>
        ) : (
          <div className="w-full flex flex-col items-center gap-4">
            {/* Time Machine Quick Year Bar (zero overflow even for 15+ year accounts) */}
            {wrapped.stats?.years?.length > 0 && (() => {
              const allYearsDesc = [...wrapped.stats.years].sort((a, b) => b - a);
              const quickYears = allYearsDesc.slice(0, 3);
              const olderYears = allYearsDesc.slice(3);
              const selectedYr = wrapped.stats.selectedYear;
              const isOlderActive = selectedYr && olderYears.includes(selectedYr);
              return (
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] max-w-full px-1">
                  <span className="flex items-center gap-1 mr-0.5 shrink-0" style={{ color: 'var(--sub-color)' }}>
                    <History className="w-3.5 h-3.5" /> era:
                  </span>
                  <button
                    onClick={() => handleWarpYear(null)}
                    className="px-2.5 py-0.5 rounded border cursor-pointer shrink-0"
                    style={{
                      backgroundColor: !selectedYr ? 'var(--main-color)' : 'transparent',
                      borderColor: !selectedYr ? 'var(--main-color)' : 'var(--border-color)',
                      color: !selectedYr ? 'var(--bg-color)' : 'var(--sub-color)',
                    }}
                  >
                    365d
                  </button>
                  {quickYears.map((yr) => {
                    const active = selectedYr === yr;
                    return (
                      <button
                        key={yr}
                        onClick={() => handleWarpYear(yr)}
                        className="px-2.5 py-0.5 rounded border cursor-pointer shrink-0 tabular-nums"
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
                  {olderYears.length > 0 && (
                    <select
                      value={isOlderActive ? String(selectedYr) : ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) handleWarpYear(Number(val));
                      }}
                      aria-label="Select older year"
                      className="px-2 py-0.5 rounded border cursor-pointer outline-none tabular-nums"
                      style={{
                        backgroundColor: isOlderActive ? 'var(--main-color)' : 'var(--sub-alt-color)',
                        borderColor: isOlderActive ? 'var(--main-color)' : 'var(--border-color)',
                        color: isOlderActive ? 'var(--bg-color)' : 'var(--text-color)',
                      }}
                    >
                      <option value="" style={{ backgroundColor: 'var(--sub-alt-color)', color: 'var(--text-color)' }}>
                        older ▾
                      </option>
                      {olderYears.map((yr) => (
                        <option
                          key={yr}
                          value={String(yr)}
                          style={{ backgroundColor: 'var(--sub-alt-color)', color: 'var(--text-color)' }}
                        >
                          {yr}
                        </option>
                      ))}
                    </select>
                  )}
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin ml-1 shrink-0" style={{ color: 'var(--main-color)' }} />}
                </div>
              );
            })()}

            {/* Clean Chapter Label (no boring numbering) */}
            <motion.div
              key={`chap-${slideIndex}`}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center px-3.5 py-1 rounded-full border text-[10px] uppercase tracking-[0.26em] font-bold"
              style={{
                backgroundColor: 'var(--sub-alt-color)',
                borderColor: 'var(--border-color)',
                color: 'var(--main-color)',
              }}
            >
              {SLIDE_LABELS[slideIndex]}
            </motion.div>

            {/* Active Slide with cinematic blur-scale directional transition + touch swipe */}
            <div
              className="w-full min-h-[420px] flex items-center justify-center py-2 overflow-hidden"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {loading ? (
                <div className="w-full max-w-3xl mx-auto space-y-4 animate-pulse py-6">
                  <div className="h-8 w-56 mx-auto rounded-lg" style={{ backgroundColor: 'var(--sub-alt-color)' }} />
                  <div className="grid grid-cols-3 gap-3">
                    <div className="h-24 rounded-2xl" style={{ backgroundColor: 'var(--sub-alt-color)' }} />
                    <div className="h-24 rounded-2xl" style={{ backgroundColor: 'var(--sub-alt-color)' }} />
                    <div className="h-24 rounded-2xl" style={{ backgroundColor: 'var(--sub-alt-color)' }} />
                  </div>
                  <div className="h-48 w-full rounded-2xl" style={{ backgroundColor: 'var(--sub-alt-color)' }} />
                </div>
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${wrapped.username}-${wrapped.stats?.selectedYear || '365d'}-${slideIndex}`}
                    initial={{ opacity: 0, x: slideDir * 48, scale: 0.96, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, x: slideDir * -48, scale: 0.96, filter: 'blur(6px)' }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full"
                  >
                    {renderSlide()}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>

            {/* Fixed Side Prev / Next Buttons (Desktop — never shifts with content height) */}
            <button
              onClick={prevSlide}
              disabled={slideIndex === 0}
              aria-label="Previous slide"
              title="Previous (←)"
              className="hidden md:flex fixed left-5 top-1/2 -translate-y-1/2 z-30 retro-btn w-11 h-11 rounded-full items-center justify-center cursor-pointer disabled:opacity-25 hover:scale-105 active:scale-95 transition-transform shadow-lg"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <button
              onClick={nextSlide}
              disabled={slideIndex === SLIDE_LABELS.length - 1}
              aria-label="Next slide"
              title="Next (→)"
              className="hidden md:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 retro-btn-primary w-11 h-11 rounded-full items-center justify-center cursor-pointer disabled:opacity-25 hover:scale-105 active:scale-95 transition-transform shadow-lg"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            {/* Sleek Segmented Story Progress + Autoplay */}
            <div className="w-full max-w-xs flex flex-col items-center gap-3 pt-3">
              <div className="flex items-center justify-center gap-1.5" aria-label={`Slide ${slideIndex + 1} of ${SLIDE_LABELS.length}`}>
                {SLIDE_LABELS.map((label, idx) => {
                  const isCurrent = idx === slideIndex;
                  const isDone = idx < slideIndex;
                  return (
                    <span
                      key={label}
                      className="h-1.5 rounded-full transition-all duration-300"
                      style={{
                        width: isCurrent ? '28px' : '8px',
                        backgroundColor: isCurrent || isDone ? 'var(--main-color)' : 'var(--border-color)',
                        opacity: isCurrent ? 1 : isDone ? 0.5 : 0.7,
                      }}
                    />
                  );
                })}
              </div>

              <button
                onClick={() => setAutoPlay((p) => !p)}
                className="retro-btn px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 cursor-pointer text-[10px] uppercase tracking-wider"
                style={autoPlay ? { borderColor: 'var(--main-color)', color: 'var(--main-color)' } : undefined}
                title="Toggle story auto-play (Space)"
              >
                {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {autoPlay ? 'pause' : 'autoplay'}
              </button>

              <div className="flex md:hidden items-center justify-between w-full gap-3 pt-1">
                <button
                  onClick={prevSlide}
                  disabled={slideIndex === 0}
                  className="retro-btn px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> prev
                </button>
                <button
                  onClick={nextSlide}
                  disabled={slideIndex === SLIDE_LABELS.length - 1}
                  className="retro-btn-primary px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
                >
                  {slideIndex === SLIDE_LABELS.length - 1 ? 'done' : 'next'} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Minimal Footer Info Bar */}
      <footer className="w-full z-10" style={{ color: 'var(--sub-color)' }}>
        <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <div className="hidden sm:flex items-center gap-3">
            <span>[t] theme</span>
            <span>[shift+←/→] cycle</span>
            <span>[space] autoplay</span>
            <button onClick={() => setShowShortcuts(true)} className="underline cursor-pointer hover:opacity-80">
              [?] shortcuts
            </button>
          </div>
          <div className="sm:hidden text-[10px]" style={{ color: 'var(--sub-color)' }}>
            swipe left/right to navigate
          </div>
          <div>
            theme: <span style={{ color: 'var(--main-color)' }}>{savedTheme.name}</span>
            {wrapped?.isDemo && <span className="ml-2">· demo mode</span>}
          </div>
        </div>
      </footer>
    </div>
  );
}
