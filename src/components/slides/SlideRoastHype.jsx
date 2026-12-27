import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Flame, Sparkles, Briefcase, Copy, Check, RotateCcw } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';
import { playBeep } from '../../lib/sfx';

function generateVerdict(data, mode) {
  const user = `@${data.username}`;
  const s = data.stats || {};
  const pr = data.prAnalytics || {};
  const repo = data.repoAnalytics || {};
  const g = data.gamified || {};
  const topLang = data.languages?.[0]?.name || 'mystery syntax';

  if (mode === 'roast') {
    if ((s.totalCommits || 0) < 120) {
      return `> scanning ${user}...\n> found ${s.totalCommits || 0} commits across ${s.activeDays || 0} active days.\n\nyour contribution graph looks like a minimalist art piece titled "i swear i code locally". a ${s.longestStreak || 0}-day streak isn't consistency—it's a brief panic before a deadline. at least ${topLang} keeps your README company.`;
    }
    if ((s.weekendPct || 0) >= 35) {
      return `> scanning ${user}...\n> weekend_ratio=${s.weekendPct}%  streak=${s.longestStreak}d\n\n${s.weekendPct}% of your commits happened on weekends. while normal humans touch grass, ${user} argues with ${topLang} compilers on sunday nights. class "${g.archetype}" checks out—please log off.`;
    }
    if ((pr.mergeRate || 0) < 60 && (pr.totalSampled || 0) >= 5) {
      return `> scanning ${user}...\n> pr_merge_rate=${pr.mergeRate}%  sampled=${pr.totalSampled}\n\n${user} opens pull requests like lottery tickets—only ${pr.mergeRate}% made it across the finish line. ${s.totalCommits || 0} commits later, someone is still reviewing that ${(pr.prArchetype || 'balanced').toLowerCase()} diff.`;
    }
    return `> scanning ${user}...\n> commits=${s.totalCommits}  stars=${repo.totalStars}  class="${g.archetype}"\n\n${s.totalCommits} commits, ${s.activeDays} active days, and a peak of ${s.maxDaily} commits in one day. half of those were definitely "fix typo" and "final final build". calling yourself ${g.tier} tier in ${topLang} is bold—respect.`;
  }

  if (mode === 'hype') {
    return `> scanning ${user}...\n> verdict: Certified Shipper (${g.tier} Tier)\n\n${user} dropped ${(s.totalCommits || 0).toLocaleString()} commits across ${s.activeDays || 0} active days, peaked at ${s.maxDaily || 0} commits in a single burst, and held a ${s.longestStreak || 0}-day streak.\n\nwith ${topLang} leading the stack, ${pr.mergeRate ?? 0}% PR merge velocity, and ${(repo.totalStars || 0).toLocaleString()} stars earned, ${user} didn't just write code—they built momentum.`;
  }

  // recruiter / tldr mode
  return `> executive summary // ${user}\n\n• output: ${(s.totalCommits || 0).toLocaleString()} contributions (${s.activeDays || 0} active days, max streak ${s.longestStreak || 0}d)\n• velocity: ${pr.mergeRate ?? 0}% PR merge rate, ${pr.avgMergeHours ? `${pr.avgMergeHours}h avg cycle` : 'active contributor'}, style: ${pr.prArchetype || 'balanced'}\n• stack: ${topLang} primary · ${repo.totalRepos || 0} public repos · ${(repo.totalStars || 0).toLocaleString()} stars\n• archetype: ${g.archetype} (${g.tier}, power ${(g.powerScore || 0).toLocaleString()})`;
}

export default function SlideRoastHype({ data }) {
  const { sfxEnabled } = useTheme();
  const [mode, setMode] = useState('roast');
  const [typed, setTyped] = useState('');
  const [copied, setCopied] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiProvider, setAiProvider] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const fallbackText = useMemo(() => generateVerdict(data, mode), [data, mode]);
  const fullText = aiText || fallbackText;

  // Reset to clean default local verdict whenever mode or user changes (zero jump!)
  useEffect(() => {
    setAiText('');
    setAiProvider(null);
    setLoadingAi(false);
  }, [data, mode]);

  const handleGenerateAi = async () => {
    setLoadingAi(true);
    setTyped('');
    const s = data.stats || {};
    const pr = data.prAnalytics || {};
    const repo = data.repoAnalytics || {};
    const g = data.gamified || {};
    const topLang = data.languages?.[0]?.name || 'Unknown';

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: data.username,
          mode,
          stats: {
            commits: s.totalCommits,
            activeDays: s.activeDays,
            streak: s.longestStreak,
            maxDaily: s.maxDaily,
            weekendPct: s.weekendPct,
            prMergeRate: pr.mergeRate,
            prArchetype: pr.prArchetype,
            totalStars: repo.totalStars,
            topLang,
            archetype: g.archetype,
            tier: g.tier,
          },
        }),
      });
      const ctype = res.headers.get('content-type') || '';
      if (res.ok && ctype.includes('application/json')) {
        const json = await res.json();
        if (json?.message) {
          setAiText(`> scanning @${data.username} via ${json.provider}...\n\n${json.message}`);
          setAiProvider(json.provider);
          setLoadingAi(false);
          return;
        }
      }
    } catch {
      // Fall back to replaying default verdict cleanly
    }
    setAiText('');
    setAiProvider(null);
    setLoadingAi(false);
  };

  useEffect(() => {
    if (loadingAi) return;
    setTyped('');
    let idx = 0;
    const step = 3;
    const id = setInterval(() => {
      idx += step;
      if (idx >= fullText.length) {
        setTyped(fullText);
        clearInterval(id);
      } else {
        setTyped(fullText.slice(0, idx));
        if (sfxEnabled && idx % 12 === 0) playBeep(460, 0.015, 'square', 0.01);
      }
    }, 18);
    return () => clearInterval(id);
  }, [fullText, loadingAi, sfxEnabled]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const modes = [
    { id: 'roast', label: 'roast', icon: Flame },
    { id: 'hype', label: 'hype', icon: Sparkles },
    { id: 'tldr', label: 'tl;dr', icon: Briefcase },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        The <span style={{ color: 'var(--main-color)' }}>Roast & Hype</span> Readout
      </h2>

      {/* Mode Switcher */}
      <div
        className="inline-flex p-1 rounded-full border gap-1 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--sub-alt-color) 55%, transparent)',
          borderColor: 'color-mix(in srgb, var(--border-color) 70%, transparent)',
        }}
      >
        {modes.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className="px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
              style={{
                backgroundColor: active ? 'var(--main-color)' : 'transparent',
                color: active ? 'var(--bg-color)' : 'var(--sub-color)',
              }}
            >
              <Icon className="w-3.5 h-3.5" /> {m.label}
            </button>
          );
        })}
      </div>

      {/* Frosted Terminal Readout */}
      <div className="retro-panel rounded-2xl w-full max-w-2xl text-left overflow-hidden">
        <div
          className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b text-[10px]"
          style={{ borderColor: 'color-mix(in srgb, var(--border-color) 55%, transparent)', color: 'var(--sub-color)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex gap-1.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full opacity-50" style={{ backgroundColor: 'var(--error-color)' }} />
              <span className="w-2.5 h-2.5 rounded-full opacity-50" style={{ backgroundColor: 'var(--main-color)' }} />
              <span className="w-2.5 h-2.5 rounded-full opacity-50" style={{ backgroundColor: 'var(--caret-color)' }} />
            </span>
            <span className="ml-1 opacity-75 truncate">
              verdict/{data.username}/{mode}.sh{aiProvider ? ` · ${aiProvider}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleGenerateAi}
              disabled={loadingAi}
              className="hover:opacity-100 opacity-85 flex items-center gap-1 cursor-pointer disabled:opacity-40 whitespace-nowrap"
              style={{ color: 'var(--main-color)' }}
              title="Replay with fresh readout"
            >
              <RotateCcw className={`w-3 h-3 ${loadingAi ? 'animate-spin' : ''}`} />
              {loadingAi ? 'generating...' : 'replay'}
            </button>
            <button
              onClick={handleCopy}
              className="hover:opacity-100 opacity-80 p-1 rounded flex items-center justify-center cursor-pointer"
              style={{ color: copied ? 'var(--main-color)' : 'var(--text-color)' }}
              title={copied ? 'Copied!' : 'Copy readout'}
              aria-label="Copy readout"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
        <pre
          className="p-6 sm:p-7 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap min-h-[190px] font-mono"
          style={{ color: 'var(--text-color)' }}
        >
          {loadingAi ? `> connecting to groq ai for @${data.username}...` : typed}
          {(loadingAi || typed.length < fullText.length) && <span className="retro-caret ml-0.5" />}
        </pre>
      </div>
    </motion.div>
  );
}
