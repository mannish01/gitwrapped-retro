/**
 * Cloudflare Pages Function: POST /api/ai
 * Supports OpenRouter (free tier via OPENROUTER_API_KEY) OR Groq (GROQ_API_KEY).
 * Gracefully falls back when no API key is configured.
 */

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export async function onRequestPost({ request, env }) {
  try {
    const { username, stats, mode = 'roast' } = await request.json();
    if (!username) {
      return new Response(JSON.stringify({ error: 'username required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const useOpenRouter = !!env.OPENROUTER_API_KEY;
    const useGroq = !useOpenRouter && !!env.GROQ_API_KEY;

    if (!useOpenRouter && !useGroq) {
      return new Response(
        JSON.stringify({ message: null, fallback: true, reason: 'No AI key configured' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const promptByMode = {
      roast: `Write a witty, savage-but-playful 2-3 sentence developer roast for GitHub user @${username}.`,
      hype: `Write a hyped, celebratory 2-3 sentence developer shoutout for GitHub user @${username}.`,
      tldr: `Write a crisp 3-bullet executive summary (using • bullets) for GitHub user @${username}.`,
    };
    const instruction = promptByMode[mode] || promptByMode.roast;
    const prompt = `${instruction} Stats: ${JSON.stringify(stats || {})}. Plain text only, lowercase retro terminal vibe, no markdown headers.`;

    const apiUrl = useOpenRouter ? OPENROUTER_URL : GROQ_URL;
    const apiKey = useOpenRouter ? env.OPENROUTER_API_KEY : env.GROQ_API_KEY;
    const model = useOpenRouter
      ? env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free'
      : 'llama-3.1-8b-instant';

    const headers = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(useOpenRouter
        ? {
            'HTTP-Referer': request.headers.get('origin') || 'https://gitwrapped-retro.pages.dev',
            'X-Title': 'gitwrapped-retro',
          }
        : {}),
    };

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: mode === 'tldr' ? 0.4 : 0.9,
        max_tokens: 180,
      }),
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ message: null, fallback: true, status: res.status }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const data = await res.json();
    const message = data.choices?.[0]?.message?.content?.trim() || null;
    return new Response(
      JSON.stringify({
        message,
        provider: useOpenRouter ? 'openrouter' : 'groq',
        model,
        fallback: !message,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message, fallback: true }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
