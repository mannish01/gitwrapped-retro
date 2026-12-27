const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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

  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let busiestMo = 0;
  monthTotals.forEach((v, i) => {
    if (v > monthTotals[busiestMo]) busiestMo = i;
  });

  const weekendTotal = weekdayTotals[0] + weekdayTotals[6];
  const weekendPct = totalCommits ? Math.round((weekendTotal / totalCommits) * 100) : 0;

  return {
    totalCommits,
    activeDays,
    longestStreak,
    maxDaily,
    peakDay,
    mostActiveDay: WEEKDAYS[busiestWd],
    busiestMonth: MONTH_NAMES[busiestMo],
    weekendPct,
    weekdayData: WEEKDAYS.map((name, i) => ({ day: name, commits: weekdayTotals[i] })),
    monthData: MONTH_NAMES.map((name, i) => ({ month: name, commits: monthTotals[i] })),
  };
}

function buildGamification({ stats, languages, prAnalytics, repoAnalytics }) {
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

export function buildDemoData(year = null) {
  const currentYear = new Date().getUTCFullYear();
  const years = [currentYear - 4, currentYear - 3, currentYear - 2, currentYear - 1, currentYear];
  const targetYear = year && years.includes(year) ? year : currentYear;

  const yearSeed = targetYear * 13;
  const days = [];
  const start = new Date(Date.UTC(targetYear, 0, 1));
  const end = targetYear === currentYear ? new Date() : new Date(Date.UTC(targetYear, 11, 31));
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const wave = Math.sin(d.getUTCDate() * 0.4 + yearSeed) + Math.cos(d.getUTCMonth() * 0.7);
    const isWeekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    const raw = Math.max(0, Math.round((wave + 1.4) * (isWeekend ? 2.1 : 4.4)));
    const spike = d.getUTCDate() === 17 && d.getUTCMonth() % 3 === 0 ? 28 : 0;
    const count = raw === 1 ? 0 : raw + spike;
    days.push({ date: iso, count, weekday: d.getUTCDay() });
  }

  const rhythm = computeStreakAndRhythm(days);

  const yearOverYear = years.map((yr, idx) => {
    const commits = Math.round(420 + idx * 290 + (idx === 3 ? 210 : 0));
    const prs = Math.round(18 + idx * 14);
    const repos = Math.round(5 + idx * 3);
    return { year: yr, commits, prs, repos };
  });

  const languages = [
    { name: 'TypeScript', count: 44, pct: 44, color: '#3178c6' },
    { name: 'Rust', count: 22, pct: 22, color: '#ce422b' },
    { name: 'Python', count: 16, pct: 16, color: '#3776ab' },
    { name: 'Go', count: 10, pct: 10, color: '#00add8' },
    { name: 'CSS', count: 8, pct: 8, color: '#a855f7' },
  ];

  const topRepos = [
    { name: 'gitwrapped-retro', stars: 312, forks: 48, language: 'TypeScript', url: 'https://github.com', description: 'Retro Monkeytype-themed GitHub Wrapped with 3D Code City' },
    { name: 'term-atlas', stars: 184, forks: 29, language: 'Rust', url: 'https://github.com', description: 'Fast TUI explorer for monorepos and git timelines' },
    { name: 'shader-lab', stars: 126, forks: 18, language: 'TypeScript', url: 'https://github.com', description: 'CRT and isometric canvas experiments for the browser' },
    { name: 'py-pulse', stars: 64, forks: 11, language: 'Python', url: 'https://github.com', description: 'PR velocity and code review analytics CLI' },
    { name: 'go-relay', stars: 41, forks: 7, language: 'Go', url: 'https://github.com', description: 'Lightweight webhook multiplexer for CI pipelines' },
  ];

  const totalStars = topRepos.reduce((acc, r) => acc + r.stars, 0);
  const totalForks = topRepos.reduce((acc, r) => acc + r.forks, 0);

  const prAnalytics = {
    totalSampled: 28,
    mergedCount: 25,
    mergeRate: 89,
    avgMergeHours: 7.4,
    medianMergeHours: 4.2,
    fastestMergeHours: 0.4,
    avgPRSize: 112,
    prArchetype: 'Surgical',
    totalComments: 84,
    largestPR: {
      title: 'feat: isometric 3D skyline engine & theme morphing',
      repo: 'gitwrapped-retro',
      additions: 642,
      deletions: 188,
      changedFiles: 14,
      url: 'https://github.com',
      merged: true,
    },
    topPRRepos: [
      { name: 'gitwrapped-retro', count: 12 },
      { name: 'term-atlas', count: 7 },
      { name: 'shader-lab', count: 5 },
      { name: 'py-pulse', count: 4 },
    ],
    detailed: true,
  };

  const repoAnalytics = {
    totalRepos: 24,
    totalStars,
    totalForks,
    avgStarsPerRepo: Math.round((totalStars / 24) * 10) / 10,
    forkToStarRatio: Math.round((totalForks / totalStars) * 100),
    topRepos,
  };

  const stats = {
    ...rhythm,
    selectedYear: targetYear,
    years,
  };

  const commitCraft = {
    totalSampled: 42,
    conventionalPct: 76,
    avgLength: 38,
    shortestMessage: 'fix: typo',
    topWords: [
      { word: 'feat', count: 14 },
      { word: 'theme', count: 11 },
      { word: 'fix', count: 9 },
      { word: 'canvas', count: 7 },
      { word: 'retro', count: 6 },
      { word: 'readme', count: 5 },
      { word: 'perf', count: 4 },
    ],
  };

  const hourlyData = Array.from({ length: 24 }).map((_, h) => ({
    hour: `${String(h).padStart(2, '0')}h`,
    count: Math.max(0, Math.round(Math.sin((h - 14) * 0.35) * 8 + (h >= 21 || h <= 2 ? 11 : 4))),
  }));
  const peakHour = 23;
  const chronotype = 'Night Owl';

  return {
    isDemo: true,
    username: 'demo-dev',
    name: 'Demo Developer',
    bio: 'shipping retro interfaces & 3d skylines at 2am',
    avatarUrl: null,
    followers: 420,
    following: 69,
    createdAt: `${years[0]}-03-14T00:00:00Z`,
    calendar: days,
    stats,
    yearOverYear,
    languages,
    prAnalytics,
    repoAnalytics,
    commitCraft,
    hourlyData,
    peakHour,
    chronotype,
    gamified: buildGamification({ stats, languages, prAnalytics, repoAnalytics }),
  };
}

const CACHE_TTL_MS = 60 * 60 * 1000;

function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts > CACHE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // ignore quota errors
  }
}

export async function fetchGitHubWrapped(username, { year = null, token = '' } = {}) {
  const cleanUser = username.trim().replace(/^@/, '');
  if (!cleanUser) throw new Error('Enter a GitHub username');
  if (cleanUser.toLowerCase() === 'demo') return buildDemoData(year);

  const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const cacheKey = `gw_cache_v3_${cleanUser.toLowerCase()}_${year || '365d'}_${userTz}_${token ? 'auth' : 'pub'}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;

  // Prefer Cloudflare Pages Function (/api/stats) when deployed with a server-side GITHUB_TOKEN.
  // Automatically falls back to direct browser fetches on static hosts (e.g. GitHub Pages).
  if (!token?.trim()) {
    try {
      const apiParams = new URLSearchParams({ username: cleanUser, tz: userTz });
      if (year) apiParams.set('year', String(year));
      const edgeRes = await fetch(`/api/stats?${apiParams.toString()}`);
      const ctype = edgeRes.headers.get('content-type') || '';
      if (ctype.includes('application/json')) {
        const edgeData = await edgeRes.json();
        if (edgeRes.ok) {
          writeCache(cacheKey, edgeData);
          return edgeData;
        }
        if (edgeRes.status === 404) throw new Error(edgeData.error || `GitHub user "@${cleanUser}" not found.`);
      }
    } catch (err) {
      if (err?.message?.includes('not found')) throw err;
      // Otherwise fall back cleanly to direct GitHub REST API
    }
  }

  const headers = { Accept: 'application/vnd.github+json' };
  const cleanToken = (token || '').trim();
  if (cleanToken) headers.Authorization = `Bearer ${cleanToken}`;

  // Fetch profile, repos, multi-year contributions, recent PRs, and public push events in parallel
  const [userRes, reposRes, contribRes, prsRes, eventsRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, { headers }),
    fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?per_page=100&sort=updated`, { headers }),
    fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(cleanUser)}?y=all`),
    fetch(`https://api.github.com/search/issues?q=author:${encodeURIComponent(cleanUser)}+type:pr&per_page=30&sort=created&order=desc`, { headers }),
    fetch(`https://api.github.com/users/${encodeURIComponent(cleanUser)}/events/public?per_page=100`, { headers }),
  ]);

  if (userRes.status === 404) throw new Error(`GitHub user "@${cleanUser}" not found.`);
  if (userRes.status === 403 || userRes.status === 429) {
    const resetUnix = Number(userRes.headers.get('x-ratelimit-reset') || 0);
    const minsLeft = resetUnix ? Math.max(1, Math.ceil((resetUnix * 1000 - Date.now()) / 60000)) : null;
    const waitMsg = minsLeft ? ` Resets in ~${minsLeft} min.` : '';
    throw new Error(`GitHub API rate limit reached.${waitMsg} Click "try demo" or add a free GitHub token for 5,000 req/hr.`);
  }
  if (!userRes.ok) throw new Error(`GitHub API error (HTTP ${userRes.status}).`);

  const profile = await userRes.json();
  const repos = reposRes.ok ? await reposRes.json() : [];
  const contribData = contribRes.ok ? await contribRes.json() : { total: {}, contributions: [] };
  const prSearch = prsRes.ok ? await prsRes.json() : { items: [] };
  const publicEvents = eventsRes.ok ? await eventsRes.json() : [];

  // Analyze commit message style & time-of-day chronotype from public PushEvents
  const headlines = [];
  const hourCounts = new Array(24).fill(0);
  if (Array.isArray(publicEvents)) {
    publicEvents.forEach((ev) => {
      if (ev.type === 'PushEvent') {
        if (ev.created_at) {
          const hr = new Date(ev.created_at).getHours();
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
  const hourlyData = hourCounts.map((count, h) => ({
    hour: `${String(h).padStart(2, '0')}h`,
    count,
  }));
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
    msg
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .forEach((w) => {
        if (w.length >= 3 && !stopWords.has(w)) wordCounts[w] = (wordCounts[w] || 0) + 1;
      });
  });
  const topWords = Object.entries(wordCounts)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  const commitCraft = {
    totalSampled: headlines.length,
    conventionalPct: headlines.length ? Math.round((convCount / headlines.length) * 100) : 0,
    avgLength: headlines.length ? Math.round(totalLen / headlines.length) : 0,
    shortestMessage: shortestMessage.length > 48 ? `${shortestMessage.slice(0, 45)}...` : shortestMessage,
    topWords,
  };

  // Build Year-over-Year summary from contributions API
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

  const currentYear = new Date().getUTCFullYear();
  const activeYear = year && years.includes(year) ? year : null;

  // Calendar slice: selected year OR rolling last 365 days
  let calendar;
  if (activeYear) {
    const prefix = `${activeYear}-`;
    calendar = allContribs.filter((c) => c.date.startsWith(prefix));
  } else {
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - 365);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    calendar = allContribs.filter((c) => c.date >= cutoffStr);
  }
  if (calendar.length === 0) {
    // Fallback empty year
    calendar = [];
  }

  const rhythm = computeStreakAndRhythm(calendar);

  // Language DNA from owned repositories
  const langCounts = {};
  const ownedRepos = Array.isArray(repos) ? repos.filter((r) => !r.fork) : [];
  const pool = ownedRepos.length > 0 ? ownedRepos : Array.isArray(repos) ? repos : [];

  pool.forEach((r) => {
    if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
  });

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

  const totalLangRepos = Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(langCounts)
    .map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / totalLangRepos) * 100),
      color: LANG_COLORS[name] || 'var(--main-color)',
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
      stars: r.stargazers_count || 0,
      forks: r.forks_count || 0,
      language: r.language || 'Unknown',
      url: r.html_url,
      description: r.description || 'No description provided.',
    })),
  };

  // Deeper PR Analytics from search API (+ optional detailed fetches if user provided PAT)
  const prItems = Array.isArray(prSearch.items) ? prSearch.items : [];
  let mergedCount = 0;
  let totalComments = 0;
  const mergeHours = [];
  const prByRepo = {};
  let largestPR = null;
  let totalPRSize = 0;
  let detailedCount = 0;

  // Estimate closed/merged from search items; fetch up to 10 PR details when token present
  prItems.forEach((item) => {
    totalComments += item.comments || 0;
    const repoName = item.repository_url?.split('/').pop() || 'repo';
    prByRepo[repoName] = (prByRepo[repoName] || 0) + 1;
    if (item.pull_request?.merged_at || item.state === 'closed') {
      mergedCount += 1;
    }
    if (item.closed_at && item.created_at) {
      const hrs = (new Date(item.closed_at) - new Date(item.created_at)) / (1000 * 60 * 60);
      if (hrs >= 0 && Number.isFinite(hrs)) mergeHours.push(hrs);
    }
  });

  if (cleanToken && prItems.length > 0) {
    const sample = prItems.slice(0, 10);
    const details = await Promise.all(
      sample.map((item) =>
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
  const avgMergeHours = mergeHours.length
    ? Math.round((mergeHours.reduce((a, b) => a + b, 0) / mergeHours.length) * 10) / 10
    : 0;
  const medianMergeHours = mergeHours.length
    ? Math.round(mergeHours[Math.floor(mergeHours.length / 2)] * 10) / 10
    : 0;
  const fastestMergeHours = mergeHours.length ? Math.round(mergeHours[0] * 10) / 10 : 0;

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
    fastestMergeHours,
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

  // Multi-year summary (last 6 active years)
  const yearOverYear = years.slice(-6).map((yr) => {
    const yrPRs = prItems.filter((p) => p.created_at?.startsWith(`${yr}-`)).length;
    const yrRepos = pool.filter((r) => r.created_at?.startsWith(`${yr}-`)).length;
    return {
      year: yr,
      commits: totalsByYear[String(yr)] || 0,
      prs: yrPRs,
      repos: yrRepos,
    };
  });

  const stats = {
    ...rhythm,
    selectedYear: activeYear,
    years: years.slice(-6),
    rolling: !activeYear,
    currentYear,
  };

  const result = {
    isDemo: false,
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
    gamified: buildGamification({ stats, languages, prAnalytics, repoAnalytics }),
  };

  writeCache(cacheKey, result);
  return result;
}
