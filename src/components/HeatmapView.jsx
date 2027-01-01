import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarRange, Loader2, AlertTriangle, Link2, Check } from 'lucide-react';
import SlideHeatmapWall from './slides/SlideHeatmapWall';
import { useTheme } from '../lib/ThemeContext';

const USERNAME_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export default function HeatmapView({ onBack, initialUser = '' }) {
  const { activeTheme } = useTheme();
  const [input, setInput] = useState(initialUser || '');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const loadProfile = async (rawUser) => {
    const clean = String(rawUser || '').trim().replace(/^@/, '');
    if (!clean) {
      setError('Enter a GitHub username (or "demo").');
      return;
    }
    if (clean.toLowerCase() === 'demo') {
      setError('');
      setProfile({
        username: 'demo-dev',
        avatarUrl: '',
        isDemo: true,
      });
      return;
    }
    if (!USERNAME_RE.test(clean)) {
      setError('Enter a valid GitHub username.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`);
      if (res.status === 404) {
        throw new Error(`User "@${clean}" not found on GitHub.`);
      }
      if (res.ok) {
        const json = await res.json();
        setProfile({
          username: json.login || clean,
          avatarUrl: json.avatar_url || '',
          isDemo: false,
        });
      } else {
        // Still proceed to load heatmap even if GitHub REST API is rate-limited
        setProfile({
          username: clean,
          avatarUrl: `https://github.com/${encodeURIComponent(clean)}.png`,
          isDemo: false,
        });
      }
    } catch (err) {
      if (err.message?.includes('not found')) {
        setError(err.message);
      } else {
        setProfile({
          username: clean,
          avatarUrl: `https://github.com/${encodeURIComponent(clean)}.png`,
          isDemo: false,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialUser) {
      setInput(initialUser);
      loadProfile(initialUser);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUser]);

  const handleSubmit = (e) => {
    e.preventDefault();
    loadProfile(input);
  };

  const copyShareLink = async () => {
    if (!profile) return;
    const shareUrl = `https://gitwrapped-retro.mannish01.workers.dev/?heatmap=${encodeURIComponent(profile.username)}&theme=${encodeURIComponent(activeTheme.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 py-3"
    >
      {/* Top Bar */}
      <div className="w-full flex items-center justify-between gap-2">
        <button
          onClick={onBack}
          className="retro-btn px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> back
        </button>

        <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em]" style={{ color: 'var(--main-color)' }}>
          archive // all years
        </span>

        {profile ? (
          <button
            onClick={copyShareLink}
            className="retro-btn px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
            title="Copy shareable heatmap link"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
            ) : (
              <Link2 className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} />
            )}
            <span className="hidden sm:inline">{copiedLink ? 'copied' : 'share'}</span>
          </button>
        ) : (
          <span className="w-12" />
        )}
      </div>

      {/* Username Form */}
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg flex items-center gap-2 p-1.5 rounded-xl border"
        style={{ backgroundColor: 'var(--sub-alt-color)', borderColor: 'var(--border-color)' }}
      >
        <span className="pl-2.5 text-sm font-bold" style={{ color: 'var(--main-color)' }}>
          &gt;
        </span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="github username (or demo)"
          className="bg-transparent outline-none text-sm flex-1 min-w-0 py-1.5"
          style={{ color: 'var(--text-color)' }}
          autoFocus={!initialUser}
        />
        <button
          type="submit"
          disabled={loading}
          className="retro-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarRange className="w-3.5 h-3.5" />}
          {loading ? 'loading...' : 'view'}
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

      {profile ? (
        <SlideHeatmapWall data={profile} />
      ) : (
        <div className="py-10 flex flex-col items-center gap-3 text-center">
          <p className="text-xs max-w-md" style={{ color: 'var(--sub-color)' }}>
            enter any github username to see every single contribution year stacked on one clean, free-flowing poster.
          </p>
          <button
            type="button"
            onClick={() => {
              setInput('demo');
              loadProfile('demo');
            }}
            className="retro-btn px-3.5 py-1.5 rounded-lg text-xs cursor-pointer"
          >
            try demo heatmap
          </button>
        </div>
      )}
    </motion.div>
  );
}
