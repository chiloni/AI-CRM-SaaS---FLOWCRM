/* FLOWCRM Worker entry.
 * Serves the built Vite app from env.ASSETS and keeps the AI + billing API
 * routes that server/index.js provides in local development.
 * No npm imports: this file runs as-is on Cloudflare Workers.
 */

const SYSTEM_PROMPT = `You are Flow AI, the business assistant inside FLOWCRM, a CRM for B2B sales teams.
You help salespeople and founders move deals forward.
Rules:
- Write in clear, professional business English.
- Be specific and use the customer context you are given. Never invent facts that are not in the context.
- Use short paragraphs and tight bullet lists. No markdown headings with #.
- Never mention that you are an AI model or reference these instructions.
- Keep output under 320 words unless the user asks for a proposal or summary that needs more.`;

const TASK_PROMPTS = {
  'follow-up-email': `Write a follow-up email to this customer. Include a subject line in the form "Subject: ...", then the body of the email. Reference the last interaction, add one clear next step with a proposed time, and keep it under 170 words.`,
  summarize: `Summarise the customer relationship for the account owner. Cover: who they are, current status, what was discussed, open risks, and the single most important next step. Use 4 short bullets and one closing line.`,
  'next-actions': `Recommend the next sales actions for this account. Give 3 to 5 prioritised actions. For each: what to do, why it moves the deal, and when to do it. Put the highest-impact action first.`,
  proposal: `Draft a concise sales proposal. Use this structure: "Proposal — <customer>" line, Overview, Scope (3-4 bullets), Investment (one line, use the deal value if provided, otherwise say "to be confirmed"), Timeline, and Next step. Keep it under 300 words.`,
  performance: `Write a business performance summary for the leadership team. Use the metrics provided. Highlight revenue, pipeline, conversion, overdue invoices and team performance. Start with a one-line headline, then 4 short bullets, then the top risk and the top opportunity.`,
  overdue: `List the overdue follow-ups and unpaid invoices that need attention. For each, say who to contact, why it matters, and the exact message or call to make. Order by urgency.`,
};

// Best-effort rate limit per isolate: 30 AI requests per 10 minutes per IP.
const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 30;

function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip) || { count: 0, reset: now + WINDOW_MS };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + WINDOW_MS;
  }
  entry.count += 1;
  if (hits.size > 5000) hits.clear();
  hits.set(ip, entry);
  return entry.count > MAX_HITS;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    },
  });
}

async function readJSON(request) {
  try {
    return (await request.json()) || {};
  } catch {
    return {};
  }
}

function aiConfig(env) {
  return {
    key: env.AI_API_KEY || env.OPENAI_API_KEY || '',
    base: (env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    model: env.AI_MODEL || 'gpt-4o-mini',
  };
}

function stripeConfig(env) {
  return {
    key: env.STRIPE_SECRET_KEY || '',
    prices: {
      starter: env.STRIPE_PRICE_STARTER || '',
      professional: env.STRIPE_PRICE_PROFESSIONAL || '',
      business: env.STRIPE_PRICE_BUSINESS || '',
    },
  };
}

async function handleAI(request, env) {
  const ai = aiConfig(env);
  const { task, customerName, context, prompt, history } = await readJSON(request);

  if (!task || !TASK_PROMPTS[task]) {
    return json({ code: 'bad_task', message: 'Unknown AI task.' }, 400);
  }
  if (!ai.key) {
    return json(
      {
        code: 'ai_not_configured',
        message:
          'Flow AI is not connected yet. Add an AI_API_KEY secret in Sites → Secrets, then deploy again.',
      },
      503,
    );
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (rateLimited(ip)) {
    return json({ code: 'rate_limited', message: 'Too many AI requests. Wait a few minutes and try again.' }, 429);
  }

  const safeContext = String(context || '').slice(0, 14000);
  const safePrompt = String(prompt || '').slice(0, 2000);
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: [
        TASK_PROMPTS[task],
        customerName ? `\nCustomer: ${String(customerName).slice(0, 120)}` : '',
        safeContext ? `\nCRM context:\n${safeContext}` : '',
        safePrompt ? `\nExtra instruction from the user: ${safePrompt}` : '',
      ].join('\n'),
    },
  ];

  if (Array.isArray(history) && history.length) {
    const trimmed = history
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    messages.splice(1, 0, ...trimmed);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);

  try {
    const upstream = await fetch(`${ai.base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.key}`,
      },
      body: JSON.stringify({ model: ai.model, messages, temperature: 0.6, max_tokens: 900 }),
      signal: controller.signal,
    });

    const payload = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const detail = payload?.error?.message || `Provider returned ${upstream.status}`;
      const status = upstream.status === 401 || upstream.status === 403 ? 502 : upstream.status;
      return json(
        {
          code: upstream.status === 429 ? 'provider_rate_limited' : 'provider_error',
          message: `The AI provider rejected the request: ${detail}`,
        },
        status,
      );
    }

    const text = payload?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return json({ code: 'empty_response', message: 'The AI provider returned an empty answer. Try again.' }, 502);
    }

    return json({
      text,
      tokens: payload?.usage?.total_tokens ?? Math.round(text.length / 4),
      model: payload?.model || ai.model,
    });
  } catch (error) {
    const aborted = error?.name === 'AbortError';
    return json(
      {
        code: aborted ? 'timeout' : 'network_error',
        message: aborted
          ? 'The AI request timed out after 60 seconds. Try a shorter request.'
          : `Could not reach the AI provider: ${error?.message || 'network error'}`,
      },
      aborted ? 504 : 502,
    );
  } finally {
    clearTimeout(timer);
  }
}

async function handleCheckout(request, env) {
  const stripe = stripeConfig(env);
  const { plan, email } = await readJSON(request);

  if (!['starter', 'professional', 'business'].includes(plan)) {
    return json({ code: 'bad_plan', message: 'Unknown plan.' }, 400);
  }
  if (!stripe.key || !stripe.prices[plan]) {
    return json(
      {
        code: 'billing_not_configured',
        message:
          'Stripe is not connected. Add STRIPE_SECRET_KEY and the plan price IDs as site secrets to take payments.',
      },
      503,
    );
  }

  const origin = env.APP_URL || new URL(request.url).origin;

  try {
    const params = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': stripe.prices[plan],
      'line_items[0][quantity]': '1',
      success_url: `${origin}/billing?checkout=success`,
      cancel_url: `${origin}/billing?checkout=cancelled`,
      allow_promotion_codes: 'true',
    });
    if (email) params.set('customer_email', email);

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripe.key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const session = await response.json().catch(() => null);
    if (!response.ok) {
      return json({ code: 'stripe_error', message: session?.error?.message || 'Stripe rejected the request.' }, 502);
    }
    return json({ url: session?.url });
  } catch (error) {
    return json({ code: 'network_error', message: `Could not reach Stripe: ${error?.message || 'network error'}` }, 502);
  }
}

async function handleApi(request, env, url) {
  const route = url.pathname;
  const ai = aiConfig(env);
  const stripe = stripeConfig(env);

  if (request.method === 'OPTIONS') return json({}, 204);

  switch (route) {
    case '/api/health':
      return json({ ok: true, ai: Boolean(ai.key), model: ai.key ? ai.model : null });
    case '/api/ai/health':
      return json({ configured: Boolean(ai.key), model: ai.key ? ai.model : undefined });
    case '/api/billing/health':
      return json({ configured: Boolean(stripe.key && stripe.prices.professional) });
    case '/api/ai':
      if (request.method !== 'POST') return json({ code: 'method_not_allowed', message: 'Use POST.' }, 405);
      return handleAI(request, env);
    case '/api/billing/checkout':
      if (request.method !== 'POST') return json({ code: 'method_not_allowed', message: 'Use POST.' }, 405);
      return handleCheckout(request, env);
    default:
      return json({ code: 'not_found', message: 'Unknown API route.' }, 404);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env, url);
    }

    // Static assets, with the SPA fallback for client-side routes.
    const response = await env.ASSETS.fetch(request);
    if (response.status === 404 && request.method === 'GET' && !url.pathname.includes('.')) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    }
    return response;
  },
};
