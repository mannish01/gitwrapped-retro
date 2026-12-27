import { onRequestGet as statsGet } from './functions/api/stats.js';
import { onRequestGet as orgGet } from './functions/api/org.js';
import { onRequestPost as aiPost } from './functions/api/ai.js';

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

    return env.ASSETS.fetch(request);
  },
};
