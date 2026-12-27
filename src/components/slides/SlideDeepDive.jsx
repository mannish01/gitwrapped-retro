import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { GitPullRequest, FolderGit2, Star, GitFork, ExternalLink, Clock, MessageSquareCode, Copy, Check, X } from 'lucide-react';
import { useTheme } from '../../lib/ThemeContext';

export default function SlideDeepDive({ data }) {
  const { activeTheme } = useTheme();
  const [tab, setTab] = useState('pr'); // 'pr' | 'repo' | 'craft'
  const [prFilter, setPrFilter] = useState('all'); // 'all' | 'merged' | 'open'
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [copiedClone, setCopiedClone] = useState(false);
  const pr = data.prAnalytics || {};
  const repo = data.repoAnalytics || {};
  const langs = data.languages || [];
  const craft = data.commitCraft || {};

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        PR Velocity & <span style={{ color: 'var(--main-color)' }}>Repo Intel</span>
      </h2>

      {/* Tabs (modern frosted pill switcher) */}
      <div
        className="inline-flex p-1 rounded-full border gap-1 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--sub-alt-color) 55%, transparent)',
          borderColor: 'color-mix(in srgb, var(--border-color) 70%, transparent)',
        }}
      >
        <button
          onClick={() => setTab('pr')}
          className="px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          style={{
            backgroundColor: tab === 'pr' ? 'var(--main-color)' : 'transparent',
            color: tab === 'pr' ? 'var(--bg-color)' : 'var(--sub-color)',
          }}
        >
          <GitPullRequest className="w-3.5 h-3.5" /> pr analytics
        </button>
        <button
          onClick={() => setTab('repo')}
          className="px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          style={{
            backgroundColor: tab === 'repo' ? 'var(--main-color)' : 'transparent',
            color: tab === 'repo' ? 'var(--bg-color)' : 'var(--sub-color)',
          }}
        >
          <FolderGit2 className="w-3.5 h-3.5" /> repo intel
        </button>
        <button
          onClick={() => setTab('craft')}
          className="px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          style={{
            backgroundColor: tab === 'craft' ? 'var(--main-color)' : 'transparent',
            color: tab === 'craft' ? 'var(--bg-color)' : 'var(--sub-color)',
          }}
        >
          <MessageSquareCode className="w-3.5 h-3.5" /> commit craft
        </button>
      </div>

      {tab === 'pr' ? (
        <div className="w-full space-y-3 text-left">
          {/* PR State Breakdown Filter */}
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="inline-flex gap-1">
              {['all', 'merged', 'open'].map((f) => (
                <button
                  key={f}
                  onClick={() => setPrFilter(f)}
                  className="px-2.5 py-0.5 rounded border uppercase tracking-wider text-[10px] cursor-pointer"
                  style={{
                    backgroundColor: prFilter === f ? 'var(--main-color)' : 'transparent',
                    color: prFilter === f ? 'var(--bg-color)' : 'var(--sub-color)',
                    borderColor: prFilter === f ? 'var(--main-color)' : 'var(--border-color)',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
            <span style={{ color: 'var(--sub-color)' }}>
              {prFilter === 'all' && `${pr.totalSampled ?? 0} total PRs`}
              {prFilter === 'merged' && `${pr.mergedCount ?? 0} merged/closed`}
              {prFilter === 'open' && `${Math.max(0, (pr.totalSampled ?? 0) - (pr.mergedCount ?? 0))} open`}
            </span>
          </div>
          {/* Metric strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="retro-panel rounded-2xl p-4">
              <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>merge rate</div>
              <div className="text-2xl font-extrabold mt-1" style={{ color: 'var(--main-color)' }}>
                {pr.mergeRate ?? 0}%
              </div>
              <div className="h-1 rounded-full overflow-hidden mt-2" style={{ backgroundColor: 'color-mix(in srgb, var(--bg-color) 70%, transparent)' }}>
                <div className="h-full rounded-full" style={{ width: `${Math.max(8, pr.mergeRate ?? 0)}%`, backgroundColor: 'var(--main-color)' }} />
              </div>
            </div>

            <div className="retro-panel rounded-2xl p-4">
              <div className="text-[9px] uppercase tracking-[0.18em] flex items-center gap-1" style={{ color: 'var(--sub-color)' }}>
                <Clock className="w-3 h-3" /> avg cycle
              </div>
              <div className="text-2xl font-extrabold mt-1" style={{ color: 'var(--text-color)' }}>
                {pr.avgMergeHours ? `${pr.avgMergeHours}h` : '—'}
              </div>
              <div className="text-[10px] mt-1" style={{ color: 'var(--sub-color)' }}>
                median {pr.medianMergeHours || 0}h
              </div>
            </div>

            <div className="retro-panel rounded-2xl p-4">
              <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>pr archetype</div>
              <div className="text-lg font-extrabold mt-1 truncate" style={{ color: 'var(--caret-color)' }}>
                {pr.prArchetype || '—'}
              </div>
              <div className="text-[10px] mt-1" style={{ color: 'var(--sub-color)' }}>
                {pr.detailed ? `avg ${pr.avgPRSize} lines` : 'add token for diff'}
              </div>
            </div>

            <div className="retro-panel rounded-2xl p-4">
              <div className="text-[9px] uppercase tracking-[0.18em]" style={{ color: 'var(--sub-color)' }}>discussion</div>
              <div className="text-2xl font-extrabold mt-1" style={{ color: 'var(--text-color)' }}>
                {pr.totalComments ?? 0}
              </div>
              <div className="text-[10px] mt-1" style={{ color: 'var(--sub-color)' }}>comments across PRs</div>
            </div>
          </div>

          {/* Largest PR spotlight */}
          {pr.largestPR && (
            <div className="retro-panel rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--main-color)' }}>
                  spotlight // {pr.detailed ? 'largest pull request' : 'recent pull request'}
                </span>
                <a
                  href={pr.largestPR.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] flex items-center gap-1 hover:underline"
                  style={{ color: 'var(--sub-color)' }}
                >
                  open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="text-sm sm:text-base font-bold" style={{ color: 'var(--text-color)' }}>
                {pr.largestPR.title}
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                <span style={{ color: 'var(--sub-color)' }}>{pr.largestPR.repo}</span>
                {pr.largestPR.additions !== null && (
                  <>
                    <span style={{ color: 'var(--main-color)' }}>+{pr.largestPR.additions}</span>
                    <span style={{ color: 'var(--error-color)' }}>-{pr.largestPR.deletions}</span>
                    <span style={{ color: 'var(--sub-color)' }}>{pr.largestPR.changedFiles} files</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* PRs by repo */}
          {pr.topPRRepos?.length > 0 && (
            <div className="retro-panel rounded-xl p-4">
              <div className="text-[10px] uppercase tracking-widest mb-3" style={{ color: 'var(--sub-color)' }}>
                pr distribution by repository
              </div>
              <div className="space-y-2">
                {pr.topPRRepos.map((item) => {
                  const pct = pr.totalSampled ? Math.round((item.count / pr.totalSampled) * 100) : 0;
                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span style={{ color: 'var(--text-color)' }}>{item.name}</span>
                        <span style={{ color: 'var(--sub-color)' }}>
                          {item.count} PRs ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded overflow-hidden" style={{ backgroundColor: 'var(--bg-color)' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(4, pct)}%` }}
                          transition={{ duration: 0.6 }}
                          className="h-full rounded"
                          style={{ backgroundColor: 'var(--main-color)' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : tab === 'craft' ? (
        <div className="w-full space-y-3 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>conventional %</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--main-color)' }}>
                {craft.conventionalPct ?? 0}%
              </div>
              <div className="text-[10px]" style={{ color: 'var(--sub-color)' }}>
                {craft.totalSampled || 0} recent commits
              </div>
            </div>
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>avg message len</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--text-color)' }}>
                {craft.avgLength || 0} chars
              </div>
              <div className="text-[10px]" style={{ color: 'var(--sub-color)' }}>headline verbosity</div>
            </div>
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>shortest commit</div>
              <div className="text-sm font-bold mt-2 truncate" style={{ color: 'var(--caret-color)' }}>
                {craft.shortestMessage ? `"${craft.shortestMessage}"` : '—'}
              </div>
            </div>
          </div>

          <div className="retro-panel rounded-xl p-4">
            <div className="text-[10px] uppercase tracking-widest mb-3" style={{ color: 'var(--sub-color)' }}>
              top commit vocabulary
            </div>
            {craft.topWords?.length > 0 ? (
              <div className="flex flex-wrap gap-2 items-center justify-center py-2">
                {craft.topWords.map((item, idx) => (
                  <span
                    key={item.word}
                    className="px-3 py-1 rounded-full border font-bold"
                    style={{
                      backgroundColor: 'var(--bg-color)',
                      borderColor: idx < 3 ? 'var(--main-color)' : 'var(--border-color)',
                      color: idx < 3 ? 'var(--main-color)' : 'var(--text-color)',
                      fontSize: `${Math.min(18, 11 + Math.round((item.count / (craft.topWords[0]?.count || 1)) * 7))}px`,
                    }}
                  >
                    {item.word} <span className="opacity-50 text-[10px]">×{item.count}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-center py-4" style={{ color: 'var(--sub-color)' }}>
                no recent public PushEvent commit messages found for this profile.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="w-full space-y-3 text-left">
          {/* Repo stats strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>public repos</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--main-color)' }}>
                {repo.totalRepos ?? 0}
              </div>
            </div>
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>total stars</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--text-color)' }}>
                {(repo.totalStars ?? 0).toLocaleString()}
              </div>
            </div>
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>stars / repo</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--caret-color)' }}>
                {repo.avgStarsPerRepo ?? 0}
              </div>
            </div>
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>fork ratio</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--text-color)' }}>
                {repo.forkToStarRatio ?? 0}%
              </div>
            </div>
          </div>

          {/* Language DNA Donut + Legend */}
          {langs.length > 0 && (
            <div className="retro-panel rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
              <div className="w-28 h-28 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={langs}
                      dataKey="pct"
                      nameKey="name"
                      innerRadius={30}
                      outerRadius={48}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {langs.map((l) => (
                        <Cell key={l.name} fill={l.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: activeTheme.bg,
                        border: `1px solid ${activeTheme.border}`,
                        borderRadius: '8px',
                        fontFamily: 'JetBrains Mono',
                        fontSize: '11px',
                        color: activeTheme.text,
                      }}
                      formatter={(value, name) => [`${value}%`, name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full">
                <div className="text-[10px] uppercase tracking-widest mb-2.5" style={{ color: 'var(--sub-color)' }}>
                  language dna
                </div>
                <div className="flex h-2.5 rounded overflow-hidden gap-0.5 mb-3">
                  {langs.map((l) => (
                    <div
                      key={l.name}
                      style={{ width: `${l.pct}%`, backgroundColor: l.color }}
                      title={`${l.name}: ${l.pct}%`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                  {langs.map((l) => (
                    <span key={l.name} className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
                      <span style={{ color: 'var(--text-color)' }}>{l.name}</span>
                      <span style={{ color: 'var(--sub-color)' }}>{l.pct}%</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Top Repos with Health Grade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(repo.topRepos || []).slice(0, 4).map((r) => {
              const healthScore = (r.stars || 0) * 2 + (r.forks || 0) * 4 + (r.description && r.description !== 'No description provided.' ? 20 : 0);
              const grade = healthScore >= 250 ? 'S' : healthScore >= 80 ? 'A' : healthScore >= 25 ? 'B' : 'C';
              return (
              <button
                key={r.name}
                type="button"
                onClick={() => {
                  setSelectedRepo(r);
                  setCopiedClone(false);
                }}
                className="retro-panel rounded-xl p-3.5 block text-left w-full cursor-pointer hover:translate-y-[-2px] transition-transform"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm truncate" style={{ color: 'var(--main-color)' }}>
                    {r.name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px]" style={{ color: 'var(--sub-color)' }}>
                      {r.language}
                    </span>
                    <span
                      className="text-[10px] font-pixel px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: grade === 'S' || grade === 'A' ? 'var(--main-color)' : 'var(--bg-color)',
                        color: grade === 'S' || grade === 'A' ? 'var(--bg-color)' : 'var(--sub-color)',
                      }}
                      title={`Repo health score: ${healthScore}`}
                    >
                      {grade}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] mt-1 line-clamp-1" style={{ color: 'var(--sub-color)' }}>
                  {r.description}
                </p>
                <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: 'var(--text-color)' }}>
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3 h-3" style={{ color: 'var(--main-color)' }} /> {r.stars}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="w-3 h-3" style={{ color: 'var(--sub-color)' }} /> {r.forks}
                  </span>
                  <span className="ml-auto text-[10px]" style={{ color: 'var(--sub-color)' }}>inspect →</span>
                </div>
              </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Repo Inspector Modal */}
      <AnimatePresence>
        {selectedRepo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedRepo(null)}
            className="fixed inset-0 z-[320] flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.58)', backdropFilter: 'blur(6px)' }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="retro-panel rounded-xl w-full max-w-md p-5 text-left font-mono space-y-3"
              style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--main-color)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--sub-color)' }}>
                    repo inspector
                  </div>
                  <div className="text-lg font-bold" style={{ color: 'var(--main-color)' }}>
                    {selectedRepo.name}
                  </div>
                </div>
                <button onClick={() => setSelectedRepo(null)} className="cursor-pointer" style={{ color: 'var(--sub-color)' }}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-color)' }}>
                {selectedRepo.description}
              </p>
              <div className="flex flex-wrap gap-3 text-xs">
                <span className="inline-flex items-center gap-1"><Star className="w-3.5 h-3.5" style={{ color: 'var(--main-color)' }} /> {selectedRepo.stars} stars</span>
                <span className="inline-flex items-center gap-1"><GitFork className="w-3.5 h-3.5" style={{ color: 'var(--sub-color)' }} /> {selectedRepo.forks} forks</span>
                <span style={{ color: 'var(--caret-color)' }}>{selectedRepo.language}</span>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-[11px]" style={{ backgroundColor: 'var(--sub-alt-color)', borderColor: 'var(--border-color)' }}>
                <code className="truncate">git clone {selectedRepo.url}.git</code>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`git clone ${selectedRepo.url}.git`);
                      setCopiedClone(true);
                      setTimeout(() => setCopiedClone(false), 1800);
                    } catch {
                      // ignore
                    }
                  }}
                  className="shrink-0 cursor-pointer flex items-center gap-1"
                  style={{ color: 'var(--main-color)' }}
                >
                  {copiedClone ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <a
                  href={selectedRepo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="retro-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                >
                  open on github <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
