import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { GitPullRequest, FolderGit2, Star, GitFork, ExternalLink, Clock } from 'lucide-react';

export default function SlideDeepDive({ data }) {
  const [tab, setTab] = useState('pr'); // 'pr' | 'repo'
  const pr = data.prAnalytics || {};
  const repo = data.repoAnalytics || {};
  const langs = data.languages || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 text-center"
    >
      <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: 'var(--main-color)' }}>
        04 // deep analysis
      </p>
      <h2 className="text-2xl sm:text-4xl font-bold tracking-tight" style={{ color: 'var(--text-color)' }}>
        PR Velocity & <span style={{ color: 'var(--main-color)' }}>Repo Intel</span>
      </h2>

      {/* Tabs */}
      <div
        className="inline-flex p-1 rounded-lg border gap-1"
        style={{ backgroundColor: 'var(--sub-alt-color)', borderColor: 'var(--border-color)' }}
      >
        <button
          onClick={() => setTab('pr')}
          className="px-4 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          style={{
            backgroundColor: tab === 'pr' ? 'var(--main-color)' : 'transparent',
            color: tab === 'pr' ? 'var(--bg-color)' : 'var(--sub-color)',
          }}
        >
          <GitPullRequest className="w-3.5 h-3.5" /> pr analytics
        </button>
        <button
          onClick={() => setTab('repo')}
          className="px-4 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          style={{
            backgroundColor: tab === 'repo' ? 'var(--main-color)' : 'transparent',
            color: tab === 'repo' ? 'var(--bg-color)' : 'var(--sub-color)',
          }}
        >
          <FolderGit2 className="w-3.5 h-3.5" /> repo intel
        </button>
      </div>

      {tab === 'pr' ? (
        <div className="w-full space-y-3 text-left">
          {/* Metric strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>merge rate</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--main-color)' }}>
                {pr.mergeRate ?? 0}%
              </div>
              <div className="text-[10px]" style={{ color: 'var(--sub-color)' }}>
                {pr.mergedCount}/{pr.totalSampled} sampled
              </div>
            </div>

            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase flex items-center gap-1" style={{ color: 'var(--sub-color)' }}>
                <Clock className="w-3 h-3" /> avg cycle
              </div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--text-color)' }}>
                {pr.avgMergeHours ? `${pr.avgMergeHours}h` : '—'}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--sub-color)' }}>
                median {pr.medianMergeHours || 0}h
              </div>
            </div>

            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>pr archetype</div>
              <div className="text-lg font-bold mt-1 truncate" style={{ color: 'var(--caret-color)' }}>
                {pr.prArchetype || '—'}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--sub-color)' }}>
                {pr.detailed ? `avg ${pr.avgPRSize} lines` : 'add token for diff'}
              </div>
            </div>

            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>discussion</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--text-color)' }}>
                {pr.totalComments ?? 0}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--sub-color)' }}>comments across PRs</div>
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

          {/* Language DNA bar */}
          {langs.length > 0 && (
            <div className="retro-panel rounded-xl p-4">
              <div className="text-[10px] uppercase tracking-widest mb-2.5" style={{ color: 'var(--sub-color)' }}>
                language dna
              </div>
              <div className="flex h-3 rounded overflow-hidden gap-0.5 mb-3">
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
          )}

          {/* Top Repos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(repo.topRepos || []).slice(0, 4).map((r) => (
              <a
                key={r.name}
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="retro-panel rounded-xl p-3.5 block hover:translate-y-[-2px] transition-transform"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm truncate" style={{ color: 'var(--main-color)' }}>
                    {r.name}
                  </span>
                  <span className="text-[10px] shrink-0" style={{ color: 'var(--sub-color)' }}>
                    {r.language}
                  </span>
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
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
