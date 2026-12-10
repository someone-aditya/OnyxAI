import { GenerateContentResponse, GoogleGenAI } from '@google/genai';
import type {
  AIModelItem,
  MessageAttachment,
  ProviderId,
  ProviderStatus,
} from '../../shared/types/onyx.ts';


export interface ProviderErrorInfo {
  code: string;
  userMessage: string;
  retryable: boolean;
  detail: string;
}

/** Convert SDK/network errors into safe, actionable UI messages. */
export function describeProviderError(error: unknown): ProviderErrorInfo {
  const raw = error instanceof Error ? error.message : String(error ?? 'Unknown provider error');
  const statusMatch = raw.match(/(?:HTTP\s*|status(?:Code)?[\s:=]*|\"code\"\s*:\s*)(\d{3})/i);
  const status = Number(statusMatch?.[1] || (error as { status?: number; statusCode?: number } | null)?.status || (error as { statusCode?: number } | null)?.statusCode || 0);
  const lower = raw.toLowerCase();

  if (status === 503 || lower.includes('high demand') || lower.includes('temporarily unavailable')) {
    return { code: 'MODEL_BUSY', userMessage: 'This AI model is temporarily busy. Please retry in a moment or choose another available model.', retryable: true, detail: raw };
  }
  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('rate limit')) {
    return { code: 'RATE_LIMITED', userMessage: 'The provider is receiving too many requests or its usage limit has been reached. Wait a little, check your provider limits, or choose another configured model.', retryable: true, detail: raw };
  }
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('unauthorized') || lower.includes('permission_denied')) {
    return { code: 'AUTH_ERROR', userMessage: 'The AI provider rejected the credentials or access. Check the API key and model permissions in AI Models settings.', retryable: false, detail: raw };
  }
  if (status === 404 || lower.includes('not_found') || lower.includes('model not found')) {
    return { code: 'MODEL_NOT_FOUND', userMessage: 'This model could not be found by the selected provider. Refresh the model list or choose a model supported by this provider.', retryable: false, detail: raw };
  }
  if (status === 400 || lower.includes('invalid_argument')) {
    return { code: 'INVALID_REQUEST', userMessage: 'The provider rejected this request. Check the model capabilities and attached files, then try again.', retryable: false, detail: raw };
  }
  if (status >= 500 || lower.includes('econnreset') || lower.includes('fetch failed') || lower.includes('timeout') || lower.includes('network')) {
    return { code: 'PROVIDER_UNAVAILABLE', userMessage: 'The AI provider could not complete the request because of a temporary service or network problem. Please retry shortly.', retryable: true, detail: raw };
  }
  if (lower.includes('not configured')) {
    return { code: 'NOT_CONFIGURED', userMessage: 'This AI provider is not configured yet. Add and test its credentials in AI Models settings.', retryable: false, detail: raw };
  }
  return { code: 'PROVIDER_ERROR', userMessage: 'ONYX could not get a response from this provider. Check the connection and model settings, then try again.', retryable: false, detail: raw };
}

function isTransientProviderError(error: unknown): boolean {
  const info = describeProviderError(error);
  return info.retryable && ['MODEL_BUSY', 'RATE_LIMITED', 'PROVIDER_UNAVAILABLE'].includes(info.code);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Attach a valid key in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getModelCatalogue(): AIModelItem[] {
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
  );

  return [
    {
      id: 'gemini-4-hydrogen',
      name: 'Gemini 4 Hydrogen',
      provider: 'gemini',
      tier: 'free',
      capabilities: ['text', 'streaming', 'vision', 'reasoning'],
      contextWindow: '1M tokens',
      isDefault: true,
      isFavorite: true,
      available: geminiConfigured,
      notes: 'Primary low-latency intelligence engine via secure server-side @google/genai.',
    },
    {
      id: 'gemini-3.5-flash-lite',
      name: 'Gemini 3.5 Flash Lite',
      provider: 'gemini',
      tier: 'free',
      capabilities: ['text', 'streaming'],
      contextWindow: '1M tokens',
      isFavorite: false,
      available: geminiConfigured,
      notes: 'Ultra-fast lightweight assistant routing for quick commands and summaries.',
    },
    {
      id: 'openrouter/meta-llama/llama-3.3-70b-instruct:free',
      name: 'Llama 3.3 70B Instruct (OpenRouter)',
      provider: 'openrouter',
      tier: 'free',
      capabilities: ['text', 'streaming'],
      contextWindow: '128K tokens',
      available: false,
      notes: 'Phase 2 OpenRouter adapter slot. Subject to OpenRouter rate limits and availability.',
    },
    {
      id: 'ollama/llama3.2:latest',
      name: 'Ollama Local — Llama 3.2',
      provider: 'ollama',
      tier: 'local',
      capabilities: ['text', 'streaming'],
      contextWindow: '128K tokens',
      available: false,
      notes: 'Offline local inference on 127.0.0.1:11434 when Ollama daemon is running.',
    },
    {
      id: 'lmstudio/local-model',
      name: 'LM Studio Local Server',
      provider: 'lmstudio',
      tier: 'local',
      capabilities: ['text', 'streaming'],
      contextWindow: '32K tokens',
      available: false,
      notes: 'Offline OpenAI-compatible local server on 127.0.0.1:1234.',
    },
  ];
}

async function probeHttpEndpoint(url: string, timeoutMs = 1500): Promise<{ ok: boolean; latencyMs: number | null; detail: string }> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    return {
      ok: res.ok,
      latencyMs: Date.now() - start,
      detail: res.ok ? `HTTP ${res.status} reachable` : `HTTP ${res.status} returned by endpoint`,
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      latencyMs: null,
      detail: err instanceof Error ? err.message : 'Connection refused or unreachable',
    };
  }
}

export async function checkProviderStatuses(targetProvider?: ProviderId): Promise<ProviderStatus[]> {
  const now = new Date().toISOString();
  const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
  const lmStudioUrl = process.env.LM_STUDIO_BASE_URL || 'http://127.0.0.1:1234/v1';

  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
  );

  let geminiReachable = false;
  let geminiLatency: number | null = null;
  let geminiError: string | undefined;

  if (geminiConfigured && (!targetProvider || targetProvider === 'gemini')) {
    const start = Date.now();
    try {
      const ai = getGeminiClient();
      const probe = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: 'Reply with the single word READY.',
      });
      geminiReachable = Boolean(probe.text);
      geminiLatency = Date.now() - start;
    } catch (err) {
      geminiReachable = false;
      geminiError = err instanceof Error ? err.message : 'Gemini probe failed';
    }
  }

  const ollamaProbe =
    !targetProvider || targetProvider === 'ollama'
      ? await probeHttpEndpoint(`${ollamaUrl}/api/tags`)
      : { ok: false, latencyMs: null, detail: 'Not probed' };

  const lmStudioProbe =
    !targetProvider || targetProvider === 'lmstudio'
      ? await probeHttpEndpoint(`${lmStudioUrl}/models`)
      : { ok: false, latencyMs: null, detail: 'Not probed' };

  return [
    {
      id: 'gemini',
      name: 'Google Gemini (Server-Side SDK)',
      mode: 'online',
      configured: geminiConfigured,
      reachable: geminiConfigured ? (targetProvider === 'gemini' || !targetProvider ? geminiReachable : true) : false,
      statusText: !geminiConfigured
        ? 'Server secret GEMINI_API_KEY not detected'
        : geminiReachable
          ? 'Verified & operational'
          : geminiError
            ? 'Verification error'
            : 'Configured on server',
      latencyMs: geminiLatency,
      phaseStatus: 'operational',
      endpoint: 'Google GenAI SDK (Server-Side)',
      lastChecked: now,
      errorDetail: geminiError,
    },
    {
      id: 'openrouter',
      name: 'OpenRouter',
      mode: 'online',
      configured: false,
      reachable: false,
      statusText: 'Adapter interface ready — OS Vault binding scheduled in Phase 2',
      latencyMs: null,
      phaseStatus: 'phase-2-adapter',
      endpoint: 'https://openrouter.ai/api/v1',
      lastChecked: now,
    },
    {
      id: 'custom',
      name: 'Custom Compatible API',
      mode: 'online',
      configured: false,
      reachable: false,
      statusText: 'Adapter interface ready — Scheduled for Phase 2',
      latencyMs: null,
      phaseStatus: 'phase-2-adapter',
      endpoint: 'Custom HTTPS Endpoint',
      lastChecked: now,
    },
    {
      id: 'ollama',
      name: 'Ollama (Local Offline Engine)',
      mode: 'offline',
      configured: ollamaProbe.ok,
      reachable: ollamaProbe.ok,
      statusText: ollamaProbe.ok
        ? 'Local Ollama daemon detected'
        : 'No local Ollama daemon detected on 127.0.0.1:11434',
      latencyMs: ollamaProbe.latencyMs,
      phaseStatus: 'operational',
      endpoint: ollamaUrl,
      lastChecked: now,
      errorDetail: ollamaProbe.ok ? undefined : ollamaProbe.detail,
    },
    {
      id: 'lmstudio',
      name: 'LM Studio (Local Offline Engine)',
      mode: 'offline',
      configured: lmStudioProbe.ok,
      reachable: lmStudioProbe.ok,
      statusText: lmStudioProbe.ok
        ? 'Local LM Studio server detected'
        : 'No local LM Studio server detected on 127.0.0.1:1234',
      latencyMs: lmStudioProbe.latencyMs,
      phaseStatus: 'operational',
      endpoint: lmStudioUrl,
      lastChecked: now,
      errorDetail: lmStudioProbe.ok ? undefined : lmStudioProbe.detail,
    },
  ];
}

export interface StreamChatOptions {
  modelId: string;
  provider: ProviderId;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  attachments?: MessageAttachment[];
  personality: string;
  responseLength: string;
  formality: string;
  approvedMemories: string[];
}

export async function streamAssistantResponse(
  opts: StreamChatOptions,
  onChunk: (delta: string) => void,
): Promise<string> {
  // Strict routing rule: never silently reroute OpenRouter/Ollama requests to Gemini or paid APIs
  if (opts.provider === 'ollama') {
    const ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
    const modelName = opts.modelId.replace(/^ollama\//, '');
    const res = await fetch(`${ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        prompt: opts.message,
        stream: false,
      }),
    });
    if (!res.ok) {
      throw new Error(`Local Ollama daemon returned HTTP ${res.status}. Verify Ollama is running on ${ollamaUrl}.`);
    }
    const json = (await res.json()) as { response?: string };
    const text = json.response || '';
    onChunk(text);
    return text;
  }

  if (opts.provider !== 'gemini') {
    throw new Error(
      `Provider "${opts.provider}" is not connected in the current runtime. ONYX never silently reroutes requests to another provider. Please select an active Gemini or verified local Ollama model.`,
    );
  }

  const ai = getGeminiClient();
  const validGeminiModels = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  const selectedModel = validGeminiModels.includes(opts.modelId)
    ? opts.modelId
    : 'gemini-4-hydrogen';

  const memoryContext =
    opts.approvedMemories.length > 0
      ? `\nUser-approved memory context:\n- ${opts.approvedMemories.join('\n- ')}`
      : '';

  const historyContext =
    opts.history.length > 0
      ? `\nRecent conversation turns:\n${opts.history
          .slice(-8)
          .map((h) => `${h.role === 'user' ? 'User' : 'ONYX'}: ${h.content}`)
          .join('\n')}\n`
      : '';

  const systemInstruction = [
    'You are ONYX ("Beyond Commands. Beyond Ordinary."), an intelligent, calm, futuristic, and reliable personal AI desktop assistant created by Aditya Singh.',
    `Personality profile: ${opts.personality}. Formality: ${opts.formality}. Desired response length: ${opts.responseLength}.`,
    'Strict truthfulness rules: Never invent fake computer telemetry, never claim you deleted/modified OS files unless explicitly executed by an approved native tool, and remain clear, sharp, and genuinely helpful.',
    memoryContext,
  ]
    .filter(Boolean)
    .join('\n');

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (opts.attachments && opts.attachments.length > 0) {
    for (const att of opts.attachments) {
      if (att.dataUrl && att.mimeType.startsWith('image/')) {
        const base64 = att.dataUrl.split(',')[1];
        if (base64) {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: base64,
            },
          });
        }
      } else if (att.textPreview) {
        parts.push({
          text: `[Attached file: ${att.name}]\n${att.textPreview}`,
        });
      }
    }
  }

  parts.push({
    text: `${historyContext}\nCurrent User Request: ${opts.message}`,
  });

  // Retry only before streaming begins. Retrying after emitting partial tokens could
  // duplicate text or repeat a non-idempotent tool action.
  let responseStream: Awaited<ReturnType<typeof ai.models.generateContentStream>> | undefined;
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      responseStream = await ai.models.generateContentStream({
        model: selectedModel,
        contents: { parts },
        config: { systemInstruction },
      });
      break;
    } catch (error) {
      lastError = error;
      if (!isTransientProviderError(error) || attempt === 2) throw error;
      await wait(700 * (2 ** attempt));
    }
  }
  if (!responseStream) throw lastError instanceof Error ? lastError : new Error('The provider did not create a response stream.');

  let fullText = '';
  for await (const chunk of responseStream) {
    const c = chunk as GenerateContentResponse;
    const piece = c.text ?? '';
    if (piece) {
      fullText += piece;
      onChunk(piece);
    }
  }

  return fullText;
}
