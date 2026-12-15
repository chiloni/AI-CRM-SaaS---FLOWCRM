export type AITaskId =
  | 'follow-up-email'
  | 'summarize'
  | 'next-actions'
  | 'proposal'
  | 'performance'
  | 'overdue';

export type AIRequest = {
  task: AITaskId;
  customerId?: string;
  customerName?: string;
  context?: string;
  prompt?: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
};

export type AIResponse = {
  text: string;
  tokens: number;
  model: string;
};

export class AIError extends Error {
  code: string;
  status: number;
  constructor(message: string, code: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function checkAIHealth(): Promise<{ configured: boolean; model?: string }> {
  try {
    const res = await fetch('/api/ai/health');
    if (!res.ok) return { configured: false };
    return await res.json();
  } catch {
    return { configured: false };
  }
}

export async function runAI(req: AIRequest): Promise<AIResponse> {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  let body: any = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    throw new AIError(
      body?.message || body?.error || `Request failed with status ${res.status}`,
      body?.code || 'request_failed',
      res.status,
    );
  }
  return body as AIResponse;
}
