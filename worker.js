import { onRequestGet as statsGet } from './functions/api/stats.js';
import { onRequestGet as orgGet } from './functions/api/org.js';
import { onRequestPost as aiPost } from './functions/api/ai.js';
import { onRequestGet as lbGet, onRequestPost as lbPost } from './functions/api/leaderboard.js';

const BOT_UA_RE =
  /bot|crawl|spider|slurp|twitterbot|facebookexternalhit|linkedinbot|discordbot|slackbot|whatsapp|telegrambot|embedly|quora|pinterest|vkshare|applebot/i;

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function withHeaders(response, extraHeaders = {}) {
  const headers = new Headers(response.headers);
  Object.entries(extraHeaders).forEach(([k, v]) => headers.set(k, v));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function rewriteOg(assetRes, { title, desc, url }) {
  const safeUrl = escapeAttr(url);
  return new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', title); } })
    .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('meta[property="og:url"]', { element(el) { el.setAttribute('content', safeUrl); } })
    .on('meta[name="twitter:title"]', { element(el) { el.setAttribute('content', title); } })
    .on('meta[name="twitter:description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', safeUrl); } })
    .transform(assetRes);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const waitUntil = (promise) => ctx.waitUntil(promise);

    // API routes
    if (url.pathname === '/api/stats' && request.method === 'GET') {
      return statsGet({ request, env, waitUntil });
    }
    if (url.pathname === '/api/org' && request.method === 'GET') {
      return orgGet({ request, env, waitUntil });
    }
    if (url.pathname === '/api/ai' && request.method === 'POST') {
      return aiPost({ request, env, waitUntil });
    }
    if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
      return lbGet({ request, env, waitUntil });
    }
    if (url.pathname === '/api/leaderboard' && request.method === 'POST') {
      return lbPost({ request, env, waitUntil });
    }

    const assetRes = await env.ASSETS.fetch(request);
    const contentType = assetRes.headers.get('content-type') || '';

    // Security headers on all responses
    const securityHeaders = {
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN',
    };

    // Aggressive immutable caching for Vite hashed bundles
    if (url.pathname.startsWith('/assets/')) {
      return withHeaders(assetRes, {
        ...securityHeaders,
        'Cache-Control': 'public, max-age=31536000, immutable',
      });
    }

    // 1-day caching for static icons, images, and SEO files
    if (/\.(png|svg|ico|webp|webmanifest|xml|txt)$/i.test(url.pathname)) {
      return withHeaders(assetRes, {
        ...securityHeaders,
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      });
    }

    // Only run dynamic OG meta rewriting for social crawlers & search bots
    // Real humans get instant HTML with zero blocking /api/stats latency!
    const ua = request.headers.get('user-agent') || '';
    const isBot = BOT_UA_RE.test(ua);

    if (isBot && contentType.includes('text/html')) {
      const battleParam = (url.searchParams.get('battle') || '').trim();
      if (battleParam) {
        const [u1, u2] = battleParam.split(',').map((s) => s.trim().replace(/^@/, '')).filter(Boolean);
        if (u1 && u2) {
          return withHeaders(
            rewriteOg(assetRes, {
              title: `@${u1} vs @${u2} — 1v1 Code Battle | gitwrapped`,
              desc: `Head-to-head GitHub showdown between @${u1} and @${u2}. Compare commits, streaks, stars, PR merge rate, and YoY trajectory.`,
              url: url.toString(),
            }),
            securityHeaders
          );
        }
      }

      const heatmapUser = (url.searchParams.get('heatmap') || '').trim().replace(/^@/, '');
      if (heatmapUser) {
        return withHeaders(
          rewriteOg(assetRes, {
            title: `@${heatmapUser}'s All-Years GitHub Heatmap | gitwrapped`,
            desc: `Every single contribution year of @${heatmapUser} stacked into one clean, exportable retro heatmap recap.`,
            url: url.toString(),
          }),
          securityHeaders
        );
      }

      const sharedUser = (url.searchParams.get('user') || '').trim().replace(/^@/, '');
      if (sharedUser && sharedUser.toLowerCase() !== 'demo') {
        try {
          const statsUrl = new URL(url.origin);
          statsUrl.pathname = '/api/stats';
          statsUrl.searchParams.set('username', sharedUser);
          const yearParam = url.searchParams.get('year');
          if (yearParam && /^\d{4}$/.test(yearParam)) statsUrl.searchParams.set('year', yearParam);

          const statsRes = await statsGet({
            request: new Request(statsUrl.toString(), { method: 'GET' }),
            env,
            waitUntil,
          });

          if (statsRes.ok) {
            const data = await statsRes.json();
            const label = data.stats?.selectedYear || '365d';
            const topLang = data.languages?.[0]?.name || 'Code';
            const title = `@${data.username}'s GitWrapped (${label})`;
            const desc = `${(data.stats?.totalCommits || 0).toLocaleString()} commits · ${data.stats?.longestStreak || 0}d streak · ${data.prAnalytics?.mergeRate ?? 0}% PR merge · ${topLang} · ${data.gamified?.archetype || 'Developer'} (${data.gamified?.tier || 'Builder'})`;
            return withHeaders(rewriteOg(assetRes, { title, desc, url: url.toString() }), securityHeaders);
          }
        } catch {
          // Gracefully return unmodified HTML if stats lookup fails
        }
      }
    }

    return withHeaders(assetRes, securityHeaders);
  },
};
