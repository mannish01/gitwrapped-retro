import { onRequestGet as statsGet } from './functions/api/stats.js';
import { onRequestGet as orgGet } from './functions/api/org.js';
import { onRequestPost as aiPost } from './functions/api/ai.js';
import { onRequestGet as lbGet, onRequestPost as lbPost } from './functions/api/leaderboard.js';

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const waitUntil = (promise) => ctx.waitUntil(promise);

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

    // Dynamically personalize Open Graph / Twitter meta tags when a ?user= link is shared
    const sharedUser = (url.searchParams.get('user') || '').trim().replace(/^@/, '');
    const contentType = assetRes.headers.get('content-type') || '';
    if (sharedUser && contentType.includes('text/html') && sharedUser.toLowerCase() !== 'demo') {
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
          const ogUrl = escapeAttr(url.toString());

          return new HTMLRewriter()
            .on('title', {
              element(el) {
                el.setInnerContent(title);
              },
            })
            .on('meta[property="og:title"]', {
              element(el) {
                el.setAttribute('content', title);
              },
            })
            .on('meta[property="og:description"]', {
              element(el) {
                el.setAttribute('content', desc);
              },
            })
            .on('meta[property="og:url"]', {
              element(el) {
                el.setAttribute('content', ogUrl);
              },
            })
            .on('meta[name="twitter:title"]', {
              element(el) {
                el.setAttribute('content', title);
              },
            })
            .on('meta[name="twitter:description"]', {
              element(el) {
                el.setAttribute('content', desc);
              },
            })
            .transform(assetRes);
        }
      } catch {
        // Gracefully return unmodified HTML if stats lookup fails
      }
    }

    return assetRes;
  },
};
