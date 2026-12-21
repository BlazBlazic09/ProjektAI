import { getCachedEntry, setCachedEntry } from '../db/apiCacheRepository';
import { ApiRezultat, Opravilo } from '../types/models';

const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses';
const CACHE_TTL_MINUTES = 60;

interface OpenAiResponsesPayload {
  output_text?: string;
  output?: {
    content?: {
      type?: string;
      text?: string;
    }[];
  }[];
}

function buildCacheKey(prompt: string, contextSummary: string): string {
  const raw = `${prompt.trim()}|${contextSummary}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `openai:${(hash >>> 0).toString(16)}`;
}

function extractOutputText(data: OpenAiResponsesPayload): string | null {
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const chunks = data.output?.flatMap((item) => item.content ?? []) ?? [];
  const text = chunks
    .filter((c) => typeof c.text === 'string')
    .map((c) => c.text?.trim())
    .filter(Boolean)
    .join('\n\n');
  return text || null;
}

function summarizeTasks(opravila: Opravilo[]): string {
  const active = opravila.filter((o) => o.dokoncano === 0).slice(0, 10);
  if (active.length === 0) return 'Trenutno ni odprtih opravil.';
  return active
    .map((o) => `- ${o.naslov} (prioriteta: ${o.prioriteta}${o.rok ? `, rok: ${o.rok}` : ''})`)
    .join('\n');
}

/**
 * Pošlje poizvedbo na OpenAI Responses API (/v1/responses) s predpomnjenjem v SQLite.
 * API ključ se bere iz okoljske spremenljivke EXPO_PUBLIC_OPENAI_API_KEY.
 */
export async function askLifeOsAssistant(
  question: string,
  opravila: Opravilo[],
  options?: { apiKey?: string; forceRefresh?: boolean }
): Promise<ApiRezultat<string>> {
  const cleanQuestion = question.trim();
  if (!cleanQuestion) {
    throw new Error('Vnesi vprašanje za AI asistenta.');
  }

  const contextSummary = summarizeTasks(opravila);
  const cacheKey = buildCacheKey(cleanQuestion, contextSummary);
  const cached = await getCachedEntry<string>(cacheKey);

  if (cached && !cached.zastarelo && !options?.forceRefresh) {
    return {
      podatki: cached.podatki,
      izPredpomnilnika: true,
      zastarelo: false,
    };
  }

  const apiKey = options?.apiKey ?? process.env.EXPO_PUBLIC_OPENAI_API_KEY;
  if (!apiKey) {
    if (cached) {
      return {
        podatki: cached.podatki,
        izPredpomnilnika: true,
        zastarelo: true,
        opozorilo: 'OpenAI API ključ ni nastavljen – prikazan je shranjen odgovor.',
      };
    }
    throw new Error(
      'OpenAI API ključ ni nastavljen (EXPO_PUBLIC_OPENAI_API_KEY).'
    );
  }

  try {
    const response = await fetch(OPENAI_RESPONSES_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        instructions:
          'Si jedrnat slovenski AI asistent v aplikaciji LifeOS. Pomagaj pri organizaciji dneva in prioritetah.',
        input: `Vprašanje: ${cleanQuestion}\n\nOdprta opravila:\n${contextSummary}`,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API je vrnil napako (${response.status}).`);
    }

    const data = (await response.json()) as OpenAiResponsesPayload;
    const text = extractOutputText(data);
    if (!text) {
      throw new Error('AI asistent ni vrnil besedilnega odgovora.');
    }

    await setCachedEntry(cacheKey, text, CACHE_TTL_MINUTES);

    return {
      podatki: text,
      izPredpomnilnika: false,
      zastarelo: false,
    };
  } catch (err) {
    if (cached) {
      return {
        podatki: cached.podatki,
        izPredpomnilnika: true,
        zastarelo: true,
        opozorilo: 'Napaka povezave – prikazan je zadnji shranjeni odgovor.',
      };
    }
    throw new Error(
      err instanceof Error ? err.message : 'Napaka pri komunikaciji z AI asistentom.'
    );
  }
}
