/**
 * Cloudflare Pages Function: GET /api/org?org=<orgname>
 * Proxies GitHub Org Wrapped with server-side GITHUB_TOKEN + 10-min edge cache.
 */

const CACHE_TTL_SECONDS = 600;

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const org = (url.searchParams.get('org') || '').trim().replace(/^@/, '');
  if (!org) {
    return new Response(JSON.stringify({ error: 'org parameter is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'gitwrapped-retro-cf-pages',
  };
  if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;

  try {
    const [orgRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/orgs/${encodeURIComponent(org)}`, { headers }),
      fetch(`https://api.github.com/orgs/${encodeURIComponent(org)}/repos?per_page=100&sort=pushed`, { headers }),
    ]);

    if (orgRes.status === 404) {
      return new Response(JSON.stringify({ error: `Organization "@${org}" not found.` }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!orgRes.ok) {
      return new Response(JSON.stringify({ error: `GitHub API error (HTTP ${orgRes.status}).` }), {
        status: orgRes.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const orgJson = await orgRes.json();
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
    const topRepos = [...repos].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0)).slice(0, 6);

    const response = new Response(
      JSON.stringify({ org: orgJson, totalStars, totalForks, languages, topRepos, repoCount: orgJson.public_repos || repos.length }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
        },
      }
    );
    if (cache) waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
