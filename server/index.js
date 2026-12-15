import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

/* ------------------------------------------------------------------ *
 * AI configuration. The key never reaches the browser.
 * Any OpenAI-compatible endpoint works (OpenAI, Azure OpenAI gateway,
 * OpenRouter, Groq, Together, local vLLM, ...).
 * ------------------------------------------------------------------ */
const AI_API_KEY = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
const AI_BASE_URL = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const AI_MODEL = process.env.AI_MODEL || 'gpt-4o-mini';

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

// Simple in-memory rate limit: 30 AI requests per 10 minutes per IP.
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
  hits.set(ip, entry);
  return entry.count > MAX_HITS;
}

app.get('/api/ai/health', (_req, res) => {
  res.json({ configured: Boolean(AI_API_KEY), model: AI_API_KEY ? AI_MODEL : undefined });
});

app.post('/api/ai', async (req, res) => {
  const { task, customerName, context, prompt, history } = req.body || {};

  if (!task || !TASK_PROMPTS[task]) {
    return res.status(400).json({ code: 'bad_task', message: 'Unknown AI task.' });
  }
  if (!AI_API_KEY) {
    return res.status(503).json({
      code: 'ai_not_configured',
      message:
        'Flow AI is not connected yet. Add an AI_API_KEY (and optionally AI_BASE_URL and AI_MODEL) to the server environment, then restart the app.',
    });
  }
  if (rateLimited(req.ip)) {
    return res.status(429).json({ code: 'rate_limited', message: 'Too many AI requests. Wait a few minutes and try again.' });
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
    const upstream = await fetch(`${AI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify({ model: AI_MODEL, messages, temperature: 0.6, max_tokens: 900 }),
      signal: controller.signal,
    });

    const payload = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const detail = payload?.error?.message || `Provider returned ${upstream.status}`;
      const status = upstream.status === 401 || upstream.status === 403 ? 502 : upstream.status;
      return res.status(status).json({
        code: upstream.status === 429 ? 'provider_rate_limited' : 'provider_error',
        message: `The AI provider rejected the request: ${detail}`,
      });
    }

    const text = payload?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return res.status(502).json({ code: 'empty_response', message: 'The AI provider returned an empty answer. Try again.' });
    }

    res.json({
      text,
      tokens: payload?.usage?.total_tokens ?? Math.round(text.length / 4),
      model: payload?.model || AI_MODEL,
    });
  } catch (error) {
    const aborted = error?.name === 'AbortError';
    res.status(aborted ? 504 : 502).json({
      code: aborted ? 'timeout' : 'network_error',
      message: aborted ? 'The AI request timed out after 60 seconds. Try a shorter request.' : `Could not reach the AI provider: ${error.message}`,
    });
  } finally {
    clearTimeout(timer);
  }
});

/* ------------------------------------------------------------------ *
 * Billing. Real Stripe Checkout when keys are set; honest 503 otherwise.
 * ------------------------------------------------------------------ */
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_PRICES = {
  starter: process.env.STRIPE_PRICE_STARTER || '',
  professional: process.env.STRIPE_PRICE_PROFESSIONAL || '',
  business: process.env.STRIPE_PRICE_BUSINESS || '',
};
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;

app.get('/api/billing/health', (_req, res) => {
  res.json({ configured: Boolean(STRIPE_SECRET_KEY && STRIPE_PRICES.professional) });
});

app.post('/api/billing/checkout', async (req, res) => {
  const { plan, email } = req.body || {};
  if (!['starter', 'professional', 'business'].includes(plan)) {
    return res.status(400).json({ code: 'bad_plan', message: 'Unknown plan.' });
  }
  if (!STRIPE_SECRET_KEY || !STRIPE_PRICES[plan]) {
    return res.status(503).json({
      code: 'billing_not_configured',
      message: 'Stripe is not connected. Add STRIPE_SECRET_KEY and the plan price IDs on the server to take payments.',
    });
  }
  try {
    const params = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': STRIPE_PRICES[plan],
      'line_items[0][quantity]': '1',
      success_url: `${APP_URL}/billing?checkout=success`,
      cancel_url: `${APP_URL}/billing?checkout=cancelled`,
      allow_promotion_codes: 'true',
    });
    if (email) params.set('customer_email', email);

    const stripe = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const session = await stripe.json();
    if (!stripe.ok) {
      return res.status(502).json({ code: 'stripe_error', message: session?.error?.message || 'Stripe rejected the request.' });
    }
    res.json({ url: session.url });
  } catch (error) {
    res.status(502).json({ code: 'network_error', message: `Could not reach Stripe: ${error.message}` });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ai: Boolean(AI_API_KEY), model: AI_API_KEY ? AI_MODEL : null });
});

app.listen(PORT, () => {
  console.log(`FLOWCRM API listening on http://localhost:${PORT} (AI ${AI_API_KEY ? 'configured' : 'not configured'})`);
});
