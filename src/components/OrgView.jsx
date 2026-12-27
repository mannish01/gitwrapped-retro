import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, Star, GitFork, Loader2, AlertTriangle, ArrowLeft, ExternalLink } from 'lucide-react';

export default function OrgView({ token, onBack }) {
  const [orgInput, setOrgInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orgData, setOrgData] = useState(null);

  const loadOrg = async (e) => {
    e?.preventDefault();
    const clean = orgInput.trim().replace(/^@/, '');
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      // Prefer Cloudflare Pages Function (/api/org) when deployed
      if (!token?.trim()) {
        try {
          const edgeRes = await fetch(`/api/org?org=${encodeURIComponent(clean)}`);
          const ctype = edgeRes.headers.get('content-type') || '';
          if (ctype.includes('application/json')) {
            const edgeData = await edgeRes.json();
            if (edgeRes.ok) {
              setOrgData(edgeData);
              setLoading(false);
              return;
            }
            if (edgeRes.status === 404) throw new Error(edgeData.error || `Organization "@${clean}" not found.`);
          }
        } catch (edgeErr) {
          if (edgeErr?.message?.includes('not found')) throw edgeErr;
        }
      }

      const headers = { Accept: 'application/vnd.github+json' };
      if (token?.trim()) headers.Authorization = `Bearer ${token.trim()}`;
      const [orgRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/orgs/${encodeURIComponent(clean)}`, { headers }),
        fetch(`https://api.github.com/orgs/${encodeURIComponent(clean)}/repos?per_page=100&sort=pushed`, { headers }),
      ]);
      if (orgRes.status === 404) throw new Error(`Organization "@${clean}" not found.`);
      if (!orgRes.ok) throw new Error(`GitHub API error (HTTP ${orgRes.status}).`);
      const org = await orgRes.json();
      const repos = reposRes.ok ? await reposRes.json() : [];

      const totalStars = repos.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);
      const totalForks = repos.reduce((acc, r) => acc + (r.forks_count || 0), 0);
      const langCounts = {};
      repos.forEach((r) => {
        if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
      });
      const totalLangs = Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
      const languages = Object.entries(langCounts)
        .map(([name, count]) => ({ name, pct: Math.round((count / totalLangs) * 100) }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 6);

      const topRepos = [...repos]
        .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
        .slice(0, 6);

      setOrgData({ org, totalStars, totalForks, languages, topRepos, repoCount: org.public_repos || repos.length });
    } catch (err) {
      setError(err.message || 'Failed to load organization.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 text-center py-4"
    >
      <div className="w-full flex items-center justify-between">
        <button onClick={onBack} className="retro-btn px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5" /> back
        </button>
        <span className="text-[11px] uppercase tracking-[0.25em]" style={{ color: 'var(--main-color)' }}>
          team // org wrapped
        </span>
        <div className="w-16" />
      </div>

      <h2 className="font-pixel text-2xl sm:text-4xl" style={{ color: 'var(--text-color)' }}>
        org <span style={{ color: 'var(--main-color)' }}>wrapped</span>
      </h2>

      <form onSubmit={loadOrg} className="w-full max-w-md flex gap-2">
        <input
          type="text"
          value={orgInput}
          onChange={(e) => setOrgInput(e.target.value)}
          placeholder="org name (e.g. vercel, facebook)"
          className="flex-1 retro-panel rounded-lg px-3 py-2.5 text-sm outline-none border focus:border-[var(--main-color)]"
          style={{ backgroundColor: 'var(--sub-alt-color)', color: 'var(--text-color)' }}
        />
        <button
          type="submit"
          disabled={loading}
          className="retro-btn-primary px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Building2 className="w-4 h-4" />}
          scan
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

      {orgData && (
        <div className="w-full space-y-4 text-left mt-2">
          <div className="retro-panel rounded-xl p-5 flex items-center gap-4">
            <img
              src={orgData.org.avatar_url}
              alt={orgData.org.login}
              className="w-14 h-14 rounded-xl border-2"
              style={{ borderColor: 'var(--main-color)' }}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xl font-bold truncate" style={{ color: 'var(--text-color)' }}>
                {orgData.org.name || orgData.org.login}
              </div>
              <div className="text-xs truncate" style={{ color: 'var(--sub-color)' }}>
                {orgData.org.description || `@${orgData.org.login}`}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>public repos</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--main-color)' }}>{orgData.repoCount}</div>
            </div>
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>stars (top 100)</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--text-color)' }}>{orgData.totalStars.toLocaleString()}</div>
            </div>
            <div className="retro-panel rounded-lg p-3">
              <div className="text-[10px] uppercase" style={{ color: 'var(--sub-color)' }}>forks (top 100)</div>
              <div className="text-2xl font-bold mt-1" style={{ color: 'var(--caret-color)' }}>{orgData.totalForks.toLocaleString()}</div>
            </div>
          </div>

          {orgData.languages.length > 0 && (
            <div className="retro-panel rounded-xl p-4">
              <div className="text-[10px] uppercase tracking-widest mb-2" style={{ color: 'var(--sub-color)' }}>
                org stack breakdown
              </div>
              <div className="flex flex-wrap gap-2">
                {orgData.languages.map((l) => (
                  <span
                    key={l.name}
                    className="px-3 py-1 rounded-full text-xs border font-bold"
                    style={{ backgroundColor: 'var(--bg-color)', borderColor: 'var(--border-color)', color: 'var(--text-color)' }}
                  >
                    {l.name} <span style={{ color: 'var(--main-color)' }}>{l.pct}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {orgData.topRepos.map((r) => (
              <a
                key={r.id}
                href={r.html_url}
                target="_blank"
                rel="noreferrer"
                className="retro-panel rounded-xl p-3.5 block hover:translate-y-[-2px] transition-transform"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm truncate" style={{ color: 'var(--main-color)' }}>{r.name}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" style={{ color: 'var(--sub-color)' }} />
                </div>
                <p className="text-[11px] mt-1 line-clamp-1" style={{ color: 'var(--sub-color)' }}>
                  {r.description || 'No description'}
                </p>
                <div className="flex items-center gap-3 mt-2 text-xs">
                  <span className="inline-flex items-center gap-1"><Star className="w-3 h-3" style={{ color: 'var(--main-color)' }} /> {r.stargazers_count.toLocaleString()}</span>
                  <span className="inline-flex items-center gap-1"><GitFork className="w-3 h-3" style={{ color: 'var(--sub-color)' }} /> {r.forks_count.toLocaleString()}</span>
                  {r.language && <span style={{ color: 'var(--sub-color)' }}>{r.language}</span>}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
