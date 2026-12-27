/**
 * Cloudflare Pages Function: GET /api/stats?username=<user>&year=<YYYY>
 * Uses server-side env.GITHUB_TOKEN (5,000 req/hr) + edge caching (10 min).
 */

const CACHE_TTL_SECONDS = 600;
const USERNAME_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const LANG_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3776ab',
  Rust: '#ce422b',
  Go: '#00add8',
  Java: '#b07219',
  C: '#8b949e',
  'C++': '#f34b7d',
  HTML: '#e34c26',
  CSS: '#a855f7',
  Ruby: '#cc342d',
  Shell: '#89e051',
  Swift: '#f05138',
  Kotlin: '#a97bff',
};

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  });
}

function computeStreakAndRhythm(days) {
  let currentStreak = 0;
  let longestStreak = 0;
  let maxDaily = 0;
  let peakDay = null;
  let activeDays = 0;
  let totalCommits = 0;
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  const monthTotals = new Array(12).fill(0);

  days.forEach((d) => {
    const count = d.count || 0;
    totalCommits += count;
    const dt = new Date(`${d.date}T00:00:00Z`);
    const wd = dt.getUTCDay();
    const mo = dt.getUTCMonth();

    if (count > 0) {
      activeDays += 1;
      currentStreak += 1;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
      weekdayTotals[wd] += count;
      monthTotals[mo] += count;
      if (count > maxDaily) {
        maxDaily = count;
        peakDay = { date: d.date, count, weekday: WEEKDAYS[wd] };
      }
    } else {
      currentStreak = 0;
    }
  });

  let busiestWd = 0;
  weekdayTotals.forEach((v, i) => {
    if (v > weekdayTotals[busiestWd]) busiestWd = i;
  });

  let busiestMo = 0;
  monthTotals.forEach((v, i) => {
    if (v > monthTotals[busiestMo]) busiestMo = i;
  });

  const weekendTotal = weekdayTotals[0] + weekdayTotals[6];
  return {
    totalCommits,
    activeDays,
    longestStreak,
    maxDaily,
    peakDay,
    mostActiveDay: WEEKDAYS[busiestWd],
    busiestMonth: MONTH_NAMES[busiestMo],
    weekendPct: totalCommits ? Math.round((weekendTotal / totalCommits) * 100) : 0,
    weekdayData: WEEKDAYS.map((name, i) => ({ day: name, commits: weekdayTotals[i] })),
    monthData: MONTH_NAMES.map((name, i) => ({ month: name, commits: monthTotals[i] })),
  };
}

function gamify({ stats, languages, prAnalytics, repoAnalytics }) {
  const powerScore = Math.round(
    stats.totalCommits * 1.2 +
      prAnalytics.totalSampled * 4 +
      prAnalytics.mergedCount * 6 +
      repoAnalytics.totalStars * 5 +
      stats.longestStreak * 2.5
  );

  let tier = 'Novice';
  if (powerScore > 12000) tier = 'Mythic';
  else if (powerScore > 6000) tier = 'Legend';
  else if (powerScore > 3000) tier = 'Principal';
  else if (powerScore > 1500) tier = 'Senior';
  else if (powerScore > 600) tier = 'Builder';
  else if (powerScore > 150) tier = 'Apprentice';

  let archetype = 'The Developer';
  if (stats.longestStreak >= 120) archetype = 'The Machine';
  else if (repoAnalytics.totalStars >= 500) archetype = 'The Architect';
  else if (prAnalytics.prArchetype === 'Surgical' && prAnalytics.mergedCount >= 10) archetype = 'Surgical Coder';
  else if (stats.longestStreak >= 45) archetype = 'The Grinder';
  else if (stats.maxDaily >= 25) archetype = 'The Sprinter';
  else if (languages.length >= 5) archetype = 'The Polyglot';
  else if (stats.weekendPct >= 35) archetype = 'Weekend Raider';

  const achievements = [
    { id: 'git-init', title: 'git init', desc: 'At least 1 commit logged', rarity: 'common', unlocked: stats.totalCommits > 0 },
    { id: 'streak-14', title: 'Momentum', desc: '14-day unbroken streak', rarity: 'common', unlocked: stats.longestStreak >= 14 },
    { id: 'weekend', title: 'Weekend Raider', desc: '25%+ weekend commits', rarity: 'common', unlocked: stats.weekendPct >= 25 },
    { id: 'pr-shipper', title: 'PR Shipper', desc: '10+ pull requests opened', rarity: 'rare', unlocked: prAnalytics.totalSampled >= 10 },
    { id: 'polyglot', title: 'Polyglot', desc: '5+ languages across repos', rarity: 'rare', unlocked: languages.length >= 5 },
    { id: 'streak-30', title: 'Streak Master', desc: '30-day coding streak', rarity: 'epic', unlocked: stats.longestStreak >= 30 },
    { id: 'burst-20', title: 'Turbo Burst', desc: '20+ commits in one day', rarity: 'epic', unlocked: stats.maxDaily >= 20 },
    { id: 'star-hunter', title: 'Star Magnet', desc: '100+ total repo stars', rarity: 'epic', unlocked: repoAnalytics.totalStars >= 100 },
    { id: 'top-1', title: 'The 1%', desc: '1,000+ commits in period', rarity: 'legendary', unlocked: stats.totalCommits >= 1000 },
    { id: 'surgical', title: 'Scalpel', desc: 'Avg PR size under 120 lines', rarity: 'legendary', unlocked: prAnalytics.totalSampled >= 5 && prAnalytics.avgPRSize < 120 },
    { id: 'immortal', title: 'Immortal', desc: '100+ consecutive active days', rarity: 'mythic', unlocked: stats.longestStreak >= 100 },
    { id: 'oss-legend', title: 'OSS Legend', desc: '500+ stars across repos', rarity: 'mythic', unlocked: repoAnalytics.totalStars >= 500 },
  ];

  return { powerScore, tier, archetype, achievements };
}

export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const rawUser = (url.searchParams.get('username') || '').trim().replace(/^@/, '');
  const yearParam = url.searchParams.get('year');
  const year = yearParam && /^\d{4}$/.test(yearParam) ? parseInt(yearParam, 10) : null;
  const rawTz = url.searchParams.get('tz') || request.cf?.timezone || 'UTC';
  let tz = 'UTC';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: rawTz });
    tz = rawTz;
  } catch {
    tz = 'UTC';
  }

  if (!rawUser || !USERNAME_RE.test(rawUser)) {
    return json({ error: 'Valid GitHub username is required.' }, 400);
  }

  // Edge Cache lookup
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKeyUrl = new URL(url.origin);
  cacheKeyUrl.pathname = '/api/stats';
  cacheKeyUrl.searchParams.set('username', rawUser.toLowerCase());
  cacheKeyUrl.searchParams.set('tz', tz);
  if (year) cacheKeyUrl.searchParams.set('year', String(year));
  const cacheKey = new Request(cacheKeyUrl.toString(), { method: 'GET' });

  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'gitwrapped-retro-cf-pages',
  };
  if (env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  try {
    const [userRes, reposRes, contribRes, prsRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(rawUser)}`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(rawUser)}/repos?per_page=100&sort=updated`, { headers }),
      fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(rawUser)}?y=all`),
      fetch(`https://api.github.com/search/issues?q=author:${encodeURIComponent(rawUser)}+type:pr&per_page=30&sort=created&order=desc`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(rawUser)}/events/public?per_page=100`, { headers }),
    ]);

    if (userRes.status === 404) return json({ error: `GitHub user "@${rawUser}" not found.` }, 404);
    if (userRes.status === 403 || userRes.status === 429) {
      return json({ error: 'GitHub API rate limit reached on server. Configure GITHUB_TOKEN in Cloudflare Pages.' }, 429);
    }
    if (!userRes.ok) return json({ error: `GitHub API error (HTTP ${userRes.status}).` }, 502);

    const profile = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];
    const contribData = contribRes.ok ? await contribRes.json() : { total: {}, contributions: [] };
    const prSearch = prsRes.ok ? await prsRes.json() : { items: [] };
    const publicEvents = eventsRes.ok ? await eventsRes.json() : [];

    // Calendar & Year-over-Year
    const allContribs = (contribData.contributions || []).map((c) => ({
      date: c.date,
      count: c.count || 0,
      weekday: new Date(`${c.date}T00:00:00Z`).getUTCDay(),
    }));
    const totalsByYear = contribData.total || {};
    const years = Object.keys(totalsByYear)
      .map((y) => parseInt(y, 10))
      .filter((y) => !Number.isNaN(y))
      .sort((a, b) => a - b);

    const activeYear = year && years.includes(year) ? year : null;
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - 365);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    const calendar = activeYear
      ? allContribs.filter((c) => c.date.startsWith(`${activeYear}-`))
      : allContribs.filter((c) => c.date >= cutoffStr);

    const rhythm = computeStreakAndRhythm(calendar);

    // Languages & repos
    const ownedRepos = Array.isArray(repos) ? repos.filter((r) => !r.fork) : [];
    const pool = ownedRepos.length > 0 ? ownedRepos : Array.isArray(repos) ? repos : [];
    const langCounts = {};
    pool.forEach((r) => {
      if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    });
    const totalLangRepos = Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
    const languages = Object.entries(langCounts)
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / totalLangRepos) * 100),
        color: LANG_COLORS[name] || '#e2b714',
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const sortedRepos = [...pool].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
    const totalStars = sortedRepos.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);
    const totalForks = sortedRepos.reduce((acc, r) => acc + (r.forks_count || 0), 0);
    const repoAnalytics = {
      totalRepos: profile.public_repos || pool.length,
      totalStars,
      totalForks,
      avgStarsPerRepo: pool.length ? Math.round((totalStars / pool.length) * 10) / 10 : 0,
      forkToStarRatio: totalStars > 0 ? Math.round((totalForks / totalStars) * 100) : 0,
      topRepos: sortedRepos.slice(0, 5).map((r) => ({
        name: r.name,
        stars: r.stargazerCount || r.stargazers_count || 0,
        forks: r.forks_count || 0,
        language: r.language || 'Unknown',
        url: r.html_url,
        description: r.description || 'No description provided.',
      })),
    };

    // PR analytics (+ richer PR diffs when GITHUB_TOKEN is set on server)
    const prItems = Array.isArray(prSearch.items) ? prSearch.items : [];
    let mergedCount = 0;
    let totalComments = 0;
    const mergeHours = [];
    const prByRepo = {};
    let largestPR = null;
    let totalPRSize = 0;
    let detailedCount = 0;

    prItems.forEach((item) => {
      totalComments += item.comments || 0;
      const repoName = item.repository_url?.split('/').pop() || 'repo';
      prByRepo[repoName] = (prByRepo[repoName] || 0) + 1;
      if (item.pull_request?.merged_at || item.state === 'closed') mergedCount += 1;
      if (item.closed_at && item.created_at) {
        const hrs = (new Date(item.closed_at) - new Date(item.created_at)) / 3600000;
        if (hrs >= 0 && Number.isFinite(hrs)) mergeHours.push(hrs);
      }
    });

    if (env.GITHUB_TOKEN && prItems.length > 0) {
      const details = await Promise.all(
        prItems.slice(0, 8).map((item) =>
          item.pull_request?.url
            ? fetch(item.pull_request.url, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
            : null
        )
      );
      details.forEach((d) => {
        if (!d) return;
        detailedCount += 1;
        const size = (d.additions || 0) + (d.deletions || 0);
        totalPRSize += size;
        if (!largestPR || size > largestPR.size) {
          largestPR = {
            title: d.title?.length > 52 ? `${d.title.slice(0, 49)}...` : d.title,
            repo: d.base?.repo?.name || 'repo',
            additions: d.additions || 0,
            deletions: d.deletions || 0,
            changedFiles: d.changed_files || 0,
            size,
            url: d.html_url,
            merged: !!d.merged,
          };
        }
      });
    }

    if (!largestPR && prItems.length > 0) {
      const first = prItems[0];
      largestPR = {
        title: first.title?.length > 52 ? `${first.title.slice(0, 49)}...` : first.title,
        repo: first.repository_url?.split('/').pop() || 'repo',
        additions: null,
        deletions: null,
        changedFiles: null,
        size: 0,
        url: first.html_url,
        merged: first.state === 'closed',
      };
    }

    mergeHours.sort((a, b) => a - b);
    const avgMergeHours = mergeHours.length ? Math.round((mergeHours.reduce((a, b) => a + b, 0) / mergeHours.length) * 10) / 10 : 0;
    const medianMergeHours = mergeHours.length ? Math.round(mergeHours[Math.floor(mergeHours.length / 2)] * 10) / 10 : 0;
    const avgPRSize = detailedCount ? Math.round(totalPRSize / detailedCount) : 0;
    let prArchetype = 'No PRs yet';
    if (prItems.length > 0) {
      if (!detailedCount) prArchetype = 'Active Shipper';
      else if (avgPRSize < 120) prArchetype = 'Surgical';
      else if (avgPRSize < 500) prArchetype = 'Balanced';
      else prArchetype = 'Mega-PR Architect';
    }

    const prAnalytics = {
      totalSampled: prItems.length,
      mergedCount,
      mergeRate: prItems.length ? Math.round((mergedCount / prItems.length) * 100) : 0,
      avgMergeHours,
      medianMergeHours,
      avgPRSize,
      prArchetype,
      totalComments,
      largestPR,
      topPRRepos: Object.entries(prByRepo)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      detailed: detailedCount > 0,
    };

    // Commit craft & hourly chronotype (in user's local timezone!)
    const hourFormatter = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone: tz,
    });
    const headlines = [];
    const hourCounts = new Array(24).fill(0);
    if (Array.isArray(publicEvents)) {
      publicEvents.forEach((ev) => {
        if (ev.type === 'PushEvent') {
          if (ev.created_at) {
            const formatted = parseInt(hourFormatter.format(new Date(ev.created_at)), 10);
            const hr = Number.isNaN(formatted) ? -1 : formatted % 24;
            if (hr >= 0 && hr < 24) hourCounts[hr] += Math.max(1, ev.payload?.commits?.length || 1);
          }
          if (Array.isArray(ev.payload?.commits)) {
            ev.payload.commits.forEach((c) => {
              const line = (c.message || '').split('\n')[0].trim();
              if (line && !line.startsWith('Merge ')) headlines.push(line);
            });
          }
        }
      });
    }
    let peakHour = 14;
    hourCounts.forEach((c, h) => {
      if (c > hourCounts[peakHour]) peakHour = h;
    });
    const hourlyData = hourCounts.map((count, h) => ({ hour: `${String(h).padStart(2, '0')}h`, count }));
    const chronotype =
      hourCounts.reduce((a, b) => a + b, 0) === 0
        ? 'Balanced Coder'
        : peakHour >= 22 || peakHour <= 4
        ? 'Night Owl'
        : peakHour >= 5 && peakHour <= 10
        ? 'Early Bird'
        : peakHour >= 11 && peakHour <= 17
        ? 'Daytime Builder'
        : 'Evening Sprinter';

    const convRe = /^(feat|fix|chore|docs|style|refactor|perf|test|build|ci|revert)(\(.+\))?!?:/i;
    const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'that', 'this', 'to', 'in', 'on', 'of', 'a', 'an', 'is', 'add', 'update']);
    const wordCounts = {};
    let convCount = 0;
    let totalLen = 0;
    let shortestMessage = '';
    headlines.forEach((msg) => {
      if (convRe.test(msg)) convCount += 1;
      totalLen += msg.length;
      if (!shortestMessage || msg.length < shortestMessage.length) shortestMessage = msg;
      msg.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).forEach((w) => {
        if (w.length >= 3 && !stopWords.has(w)) wordCounts[w] = (wordCounts[w] || 0) + 1;
      });
    });
    const commitCraft = {
      totalSampled: headlines.length,
      conventionalPct: headlines.length ? Math.round((convCount / headlines.length) * 100) : 0,
      avgLength: headlines.length ? Math.round(totalLen / headlines.length) : 0,
      shortestMessage: shortestMessage.length > 48 ? `${shortestMessage.slice(0, 45)}...` : shortestMessage,
      topWords: Object.entries(wordCounts).map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count).slice(0, 10),
    };

    const yearOverYear = years.slice(-6).map((yr) => ({
      year: yr,
      commits: totalsByYear[String(yr)] || 0,
      prs: prItems.filter((p) => p.created_at?.startsWith(`${yr}-`)).length,
      repos: pool.filter((r) => r.created_at?.startsWith(`${yr}-`)).length,
    }));

    const stats = {
      ...rhythm,
      selectedYear: activeYear,
      years: years.slice(-6),
      rolling: !activeYear,
      currentYear: new Date().getUTCFullYear(),
    };

    const payload = {
      isDemo: false,
      source: 'cloudflare-edge',
      username: profile.login,
      name: profile.name || profile.login,
      bio: profile.bio || '',
      avatarUrl: profile.avatar_url,
      followers: profile.followers || 0,
      following: profile.following || 0,
      createdAt: profile.created_at,
      calendar,
      stats,
      yearOverYear,
      languages,
      prAnalytics,
      repoAnalytics,
      commitCraft,
      hourlyData,
      peakHour,
      chronotype,
      gamified: gamify({ stats, languages, prAnalytics, repoAnalytics }),
    };

    const res = json(payload, 200, {
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`,
    });
    if (cache) waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  } catch (err) {
    return json({ error: err.message || 'Edge function error' }, 500);
  }
}
