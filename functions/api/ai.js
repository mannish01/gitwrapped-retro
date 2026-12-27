/**
 * Optional Cloudflare Pages Function for AI-powered Roast / Hype generation.
 * Configure GROQ_API_KEY in Cloudflare Pages environment variables.
 * Gracefully falls back when no key is configured.
 */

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

    if (!env.GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ message: null, fallback: true, reason: 'GROQ_API_KEY not set' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const tone =
      mode === 'roast'
        ? 'Write a witty, savage-but-playful 2-sentence developer roast.'
        : 'Write a hyped, celebratory 2-sentence developer shoutout.';

    const prompt = `${tone} GitHub user: @${username}. Stats: ${JSON.stringify(stats || {})}. Plain text only, lowercase retro vibe.`;

    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.9,
        max_tokens: 140,
      }),
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ message: null, fallback: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const data = await res.json();
    const message = data.choices?.[0]?.message?.content?.trim() || null;
    return new Response(JSON.stringify({ message, fallback: !message }), {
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
