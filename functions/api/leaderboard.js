/**
 * Cloudflare Worker Handler: GET & POST /api/leaderboard
 * Uses env.LEADERBOARD_KV when bound in Cloudflare Dashboard, with an automatic
 * in-memory fallback per isolate so it works immediately out of the box.
 */

const KV_KEY = 'top_devs_v1';
const MAX_ENTRIES = 50;
const USERNAME_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

// Isolate-level fallback if KV isn't bound yet
let memoryBoard = [];

function json(body, status = 200, cacheControl = 'no-store') {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': cacheControl,
    },
  });
}

async function readBoard(env) {
  if (env.LEADERBOARD_KV) {
    try {
      const raw = await env.LEADERBOARD_KV.get(KV_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  }
  return [...memoryBoard];
}

async function writeBoard(env, entries) {
  const sorted = entries
    .sort((a, b) => (b.powerScore || 0) - (a.powerScore || 0))
    .slice(0, MAX_ENTRIES);

  if (env.LEADERBOARD_KV) {
    await env.LEADERBOARD_KV.put(KV_KEY, JSON.stringify(sorted));
  } else {
    memoryBoard = sorted;
  }
  return sorted;
}

export async function onRequestGet({ env }) {
  try {
    const entries = await readBoard(env);
    return json(
      {
        entries,
        persistent: !!env.LEADERBOARD_KV,
      },
      200,
      'public, max-age=30, stale-while-revalidate=60'
    );
  } catch (err) {
    return json({ error: err.message || 'Failed to read leaderboard' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const username = String(body?.username || '').trim().replace(/^@/, '');
    if (!username || !USERNAME_RE.test(username) || username.toLowerCase() === 'demo') {
      return json({ error: 'Valid non-demo GitHub username is required.' }, 400);
    }

    const powerScore = Math.max(0, Math.min(1_000_000, Math.round(Number(body?.powerScore) || 0)));
    const commits = Math.max(0, Math.min(100_000, Math.round(Number(body?.commits) || 0)));
    const streak = Math.max(0, Math.min(3650, Math.round(Number(body?.streak) || 0)));
    const tier = String(body?.tier || 'Builder').slice(0, 20);
    const topLang = String(body?.topLang || 'Code').slice(0, 24);
    const avatarUrl = typeof body?.avatarUrl === 'string' && body.avatarUrl.startsWith('https://')
      ? body.avatarUrl.slice(0, 240)
      : '';

    const board = await readBoard(env);
    const existing = board.find((item) => item.username.toLowerCase() === username.toLowerCase());

    // Skip redundant KV write when score/profile metadata is unchanged
    if (
      existing &&
      existing.powerScore === powerScore &&
      existing.commits === commits &&
      existing.streak === streak &&
      existing.tier === tier &&
      existing.topLang === topLang &&
      existing.avatarUrl === avatarUrl
    ) {
      const rank = board
        .slice()
        .sort((a, b) => (b.powerScore || 0) - (a.powerScore || 0))
        .findIndex((item) => item.username.toLowerCase() === username.toLowerCase()) + 1;
      return json({
        ok: true,
        rank: rank > 0 ? rank : null,
        total: board.length,
        persistent: !!env.LEADERBOARD_KV,
        skipped: true,
      });
    }

    const filtered = board.filter((item) => item.username.toLowerCase() !== username.toLowerCase());
    filtered.push({
      username,
      avatarUrl,
      powerScore,
      commits,
      streak,
      tier,
      topLang,
      updatedAt: new Date().toISOString(),
    });

    const updated = await writeBoard(env, filtered);
    const rank = updated.findIndex((item) => item.username.toLowerCase() === username.toLowerCase()) + 1;

    return json({
      ok: true,
      rank: rank > 0 ? rank : null,
      total: updated.length,
      persistent: !!env.LEADERBOARD_KV,
    });
  } catch (err) {
    return json({ error: err.message || 'Failed to submit score' }, 500);
  }
}
