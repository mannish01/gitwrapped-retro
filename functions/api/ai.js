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

    const useGroq = !!env.GROQ_API_KEY;
    const useOpenRouter = !useGroq && !!env.OPENROUTER_API_KEY;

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
    let modelsToTry;
    if (useOpenRouter) {
      modelsToTry = [
        ...(env.OPENROUTER_MODEL ? [env.OPENROUTER_MODEL] : []),
        'openrouter/free',
        'meta-llama/llama-3.2-3b-instruct:free',
        'google/gemma-3-4b-it:free',
      ];
    } else {
      // Auto-discover available live models directly from Groq API so we never 404 on deprecated names
      let discovered = [];
      try {
        const modelsRes = await fetch('https://api.groq.com/openai/v1/models', {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (modelsRes.ok) {
          const modelsJson = await modelsRes.json();
          const ids = (modelsJson.data || [])
            .map((m) => m.id)
            .filter((id) => !/whisper|tts|guard|embed|playai|orpheus|allam|safeguard|compound/i.test(id));
          // Prefer strong English general chat models first
          const score = (id) =>
            /llama-3\.3|llama-3\.1|llama-4/i.test(id) ? 0 : /gpt-oss|qwen|gemma|mixtral|deepseek/i.test(id) ? 1 : 2;
          discovered = ids.sort((a, b) => score(a) - score(b)).slice(0, 6);
        }
      } catch {
        // ignore discovery error and fall back to static list
      }
      modelsToTry = [
        ...(env.GROQ_MODEL ? [env.GROQ_MODEL] : []),
        ...discovered,
        'llama-3.3-70b-versatile',
        'openai/gpt-oss-20b',
      ];
    }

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

    let lastStatus = 0;
    let lastError = '';
    for (const model of modelsToTry) {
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
      lastStatus = res.status;
      if (!res.ok) {
        try {
          const errJson = await res.json();
          lastError = errJson?.error?.message || `HTTP ${res.status}`;
        } catch {
          lastError = `HTTP ${res.status}`;
        }
        continue;
      }

      const data = await res.json();
      const message = data.choices?.[0]?.message?.content?.trim() || null;
      if (message) {
        return new Response(
          JSON.stringify({
            message,
            provider: useOpenRouter ? 'openrouter' : 'groq',
            model,
            fallback: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(JSON.stringify({ message: null, fallback: true, status: lastStatus, errorDetail: lastError }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message, fallback: true }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
