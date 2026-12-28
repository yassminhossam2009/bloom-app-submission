import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-helium';

const ALLOWED_OPPORTUNITY_TYPES = new Set([
  'Internship',
  'Scholarship',
  'Competition',
  'Volunteer',
  'Job',
  'Workshop',
  'Course',
  'Fellowship',
  'Mentorship',
]);

let aiInstance: GoogleGenAI | null = null;

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || '';
  return key.trim();
}

function getAI(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiInstance;
}

function safeString(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeStringArray(value: unknown, maxItems = 25, maxLen = 120): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function safeHttpUrl(url: unknown): string {
  if (typeof url !== 'string') return '#';
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

function stripExcessiveHtml(input: string, maxLen = 900): string {
  if (!input) return '';
  const cleaned = input
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen)}...` : cleaned;
}

function parseJsonSafe<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  try {
    return JSON.parse(text.trim()) as T;
  } catch {
    const match = text.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
    if (match) {
      try {
        return JSON.parse(match[1]) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function handleGeminiError(res: Response, error: unknown, fallbackMessage: string) {
  const message = error instanceof Error ? error.message : String(error);
  console.error('[Gemini API error]:', message);

  if (message === 'GEMINI_API_KEY_MISSING') {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
      code: 'GEMINI_API_KEY_MISSING',
    });
    return;
  }

  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'Rate limit or quota reached for the Gemini API. Please try again shortly.',
      code: 'RESOURCE_EXHAUSTED',
    });
    return;
  }

  if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error: 'Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
      code: 'API_KEY_INVALID',
    });
    return;
  }

  res.status(500).json({ error: fallbackMessage });
}

const app = express();
app.use(express.json({ limit: '2mb' }));

// Fetch ALL opportunities from Supabase (paginated, normalized)
function isValidSupabaseUrl(urlString: string): boolean {
  if (!urlString || urlString.includes('your_supabase_')) return false;
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidSupabaseKey(keyString: string): boolean {
  if (!keyString || keyString.includes('your_supabase_')) return false;
  return keyString.length > 10;
}

function cleanSupabaseOrigin(rawUrl: string): { origin: string | null; strippedTrailingHyphen: boolean } {
  if (!isValidSupabaseUrl(rawUrl)) {
    return { origin: null, strippedTrailingHyphen: false };
  }
  try {
    const parsed = new URL(rawUrl);
    let hostname = parsed.hostname;
    let strippedTrailingHyphen = false;
    if (/\.supabase\.co-+$/i.test(hostname)) {
      hostname = hostname.replace(/-+$/, '');
      strippedTrailingHyphen = true;
    }
    const cleanOrigin = `${parsed.protocol}//${hostname}${parsed.port ? `:${parsed.port}` : ''}`;
    return { origin: cleanOrigin, strippedTrailingHyphen };
  } catch {
    return { origin: null, strippedTrailingHyphen: false };
  }
}

function normalizeSupabaseOpportunity(row: Record<string, unknown>, index: number) {
  const rawType = safeString(row.type, 40);
  const matchedType = Array.from(ALLOWED_OPPORTUNITY_TYPES).find(
    (t) => t.toLowerCase() === rawType.toLowerCase()
  ) || 'Internship';

  let tags: string[] = [];
  if (Array.isArray(row.tags)) {
    tags = safeStringArray(row.tags, 15, 50);
  } else if (typeof row.tags === 'string' && row.tags.trim()) {
    tags = row.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);
  }

  // Build helpful tags from actual Supabase columns when row.tags is absent
  if (tags.length === 0) {
    tags.push(matchedType);
    if (row.online === true) tags.push('Remote');
    if (row.cost === 0) tags.push('Free');
    const expLevel = safeString(row.experience_level, 50);
    if (expLevel && !/^(not specified|any|n\/a|none)$/i.test(expLevel)) {
      tags.push(expLevel);
    }
    const sourceTag = safeString(row.source, 40);
    if (sourceTag) tags.push(sourceTag);
  }

  const rawLink = safeString(row.link || row.url || row.application_url, 500);
  const safeLink = rawLink ? safeHttpUrl(rawLink.startsWith('http') ? rawLink : `https://${rawLink}`) : '#';
  const rawSourceUrl = safeString(row.sourceUrl || row.source_url, 500);
  const safeSourceUrl = rawSourceUrl
    ? safeHttpUrl(rawSourceUrl.startsWith('http') ? rawSourceUrl : `https://${rawSourceUrl}`)
    : (safeLink !== '#' ? safeLink : undefined);

  const idValue = row.id !== undefined && row.id !== null && String(row.id).trim() !== ''
    ? String(row.id).trim()
    : `db-${index}-${Date.now()}`;

  // Build concise eligibility text from eligibility / eligibility_requirements / age / experience columns
  const rawEligibility = stripExcessiveHtml(
    safeString(row.eligibility || row.eligibility_requirements, 1200),
    360
  );
  const eligibilityParts: string[] = [];
  if (rawEligibility && !/^(not specified|n\/a|none|age requirement not specified)$/i.test(rawEligibility)) {
    eligibilityParts.push(rawEligibility);
  } else {
    const minAge = typeof row.min_age === 'number' && Number.isFinite(row.min_age) ? row.min_age : null;
    const maxAge = typeof row.max_age === 'number' && Number.isFinite(row.max_age) ? row.max_age : null;
    if (minAge !== null && maxAge !== null) {
      eligibilityParts.push(`Ages ${minAge}-${maxAge}`);
    } else if (minAge !== null) {
      eligibilityParts.push(`Ages ${minAge}+`);
    } else if (maxAge !== null) {
      eligibilityParts.push(`Up to age ${maxAge}`);
    }
    const expLevel = safeString(row.experience_level, 80);
    if (expLevel && !/^(not specified|any|n\/a|none)$/i.test(expLevel)) {
      eligibilityParts.push(`Experience: ${expLevel}`);
    }
  }
  const eligibility = eligibilityParts.join(' • ') || 'Open to eligible applicants';

  const summary = stripExcessiveHtml(safeString(row.summary || row.description, 4000), 1200);
  const rawLocation = safeString(row.location, 160);
  const location = rawLocation || (row.online === true ? 'Remote / Online' : 'Worldwide');

  return {
    id: idValue,
    title: safeString(row.title || row.name, 240) || 'Untitled Opportunity',
    organization: safeString(row.organization || row.org || row.company, 180) || 'Organization',
    type: matchedType,
    summary,
    eligibility,
    deadline: safeString(row.deadline, 140) || 'Ongoing',
    link: safeLink,
    location,
    tags: Array.from(new Set(tags)).slice(0, 10),
    isScouted: Boolean(row.isScouted ?? row.is_scouted ?? false),
    sourceUrl: safeSourceUrl !== '#' ? safeSourceUrl : undefined,
    sourceTitle: safeString(row.sourceTitle || row.source_title || row.source, 120) || 'Official Website',
  };
}

app.get('/api/opportunities', async (_req: Request, res: Response) => {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();

  const { origin: cleanUrl, strippedTrailingHyphen } = cleanSupabaseOrigin(supabaseUrl);
  if (!cleanUrl || !isValidSupabaseKey(supabaseKey)) {
    res.json({ configured: false, opportunities: [] });
    return;
  }

  try {
    const client = createClient(cleanUrl, supabaseKey);
    const pageSize = 1000;
    let from = 0;
    const allRows: Array<Record<string, unknown>> = [];

    while (true) {
      const { data, error } = await client
        .from('opportunities')
        .select('*')
        .range(from, from + pageSize - 1);

      if (error) {
        console.error('[Supabase opportunities error]:', error.message, 'hint:', error.hint);
        res.status(502).json({
          configured: true,
          opportunities: [],
          error: error.message,
        });
        return;
      }

      if (!data || data.length === 0) break;
      allRows.push(...(data as Array<Record<string, unknown>>));
      if (data.length < pageSize) break;
      from += pageSize;
    }

    const opportunities = allRows.map((row, i) => normalizeSupabaseOpportunity(row, i));
    res.json({
      configured: true,
      count: opportunities.length,
      ...(strippedTrailingHyphen ? { urlNormalized: true } : {}),
      opportunities,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[Supabase opportunities fetch failed]:', message);
    res.status(502).json({
      configured: true,
      opportunities: [],
      error: 'Unable to reach Supabase right now. Please verify SUPABASE_URL in Settings > Secrets.',
    });
  }
});

// Return public Supabase config (URL + anon/publishable key only, NEVER service_role key)
app.get('/api/supabase/config', (_req: Request, res: Response) => {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();

  const { origin: cleanUrl } = cleanSupabaseOrigin(rawUrl);
  if (!cleanUrl || !isValidSupabaseKey(anonKey)) {
    res.json({ configured: false, url: null, anonKey: null });
    return;
  }

  res.json({
    configured: true,
    url: cleanUrl,
    anonKey,
  });
});

// Health & server-side Gemini availability check (never exposes the key value)
app.get('/api/gemini/status', (_req: Request, res: Response) => {
  const apiKey = getApiKey();
  const configured = apiKey.length > 10 && apiKey !== 'your_gemini_api_key_here';
  res.json({ configured });
});

// Test server-side Gemini connection
app.post('/api/gemini/test', async (_req: Request, res: Response) => {
  try {
    const ai = getAI();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: 'Respond with exactly one word: "Connected!".',
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    res.json({ result: interaction.output_text?.trim() || 'Connected!' });
  } catch (error) {
    handleGeminiError(res, error, 'Failed to connect to Gemini.');
  }
});

// Validate whether a location string is a real place
app.post('/api/gemini/validate-location', async (req: Request, res: Response) => {
  const location = safeString(req.body?.location, 120);
  if (!location || location.length < 2) {
    res.json({ valid: false });
    return;
  }

  try {
    const ai = getAI();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Is "${location}" a real city, country, or geographical region? Answer only "yes" or "no".`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    const valid = interaction.output_text?.toLowerCase().includes('yes') ?? false;
    res.json({ valid });
  } catch (error) {
    handleGeminiError(res, error, 'Location validation unavailable.');
  }
});

// Scout live opportunities using Google Search grounding + structured JSON extraction
app.post('/api/gemini/scout', async (req: Request, res: Response) => {
  const profile = req.body?.profile;
  const language: 'en' | 'ar' = req.body?.language === 'ar' ? 'ar' : 'en';

  if (!profile || typeof profile !== 'object') {
    res.status(400).json({ error: 'Valid profile data is required.' });
    return;
  }

  const desiredTypes = safeStringArray(profile.desiredTypes, 10, 40);
  const ageNum = Number(profile.age);
  const age = Number.isFinite(ageNum) && ageNum > 0 && ageNum < 120 ? Math.round(ageNum) : 18;
  const location = safeString(profile.location, 120) || 'Worldwide';
  const rawInterests = Array.isArray(profile.interests) && profile.interests.length > 0
    ? profile.interests
    : profile.hobbies;
  const interests = safeStringArray(rawInterests, 15, 60);
  const currentYear = new Date().getFullYear();

  try {
    const ai = getAI();

    const searchPrompt = `SEARCH FOR LIVE OPPORTUNITIES:
Find 6 CURRENTLY OPEN ${desiredTypes.join(' or ') || 'opportunities'} for a ${age}-year-old student.
Location: Available to people in ${location}.
Interests: ${interests.join(', ') || 'technology, education, leadership'}.
CRITICAL: Prioritize currently open or upcoming opportunities (${currentYear} - ${currentYear + 1}).
Ensure the links provided are direct application pages, not homepages.`;

    const searchInteraction = await ai.interactions.create({
      model: MODEL,
      input: searchPrompt,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const searchText = searchInteraction.output_text || '';
    const langRule =
      language === 'ar'
        ? '4. Write ALL text fields (title, organization, summary, eligibility, deadline, location, tags) in clear, natural Modern Standard Arabic (العربية الفصحى). Keep the "type" field in English using ONLY one of the exact allowed values above.'
        : '4. Write all text fields in English.';

    const extractionPrompt = `Based on these search results:
"""
${searchText}
"""
Extract a valid JSON array of opportunities.
RULES:
1. Links must be absolute (start with https://).
2. Type must be one of: Internship, Scholarship, Competition, Volunteer, Job, Workshop, Course, Fellowship, Mentorship.
3. Keep deadlines accurate and up to date.
${langRule}`;

    const extractionInteraction = await ai.interactions.create({
      model: MODEL,
      input: extractionPrompt,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              organization: { type: 'string' },
              type: { type: 'string' },
              summary: { type: 'string' },
              eligibility: { type: 'string' },
              deadline: { type: 'string' },
              link: { type: 'string' },
              location: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'title', 'organization', 'type', 'summary', 'eligibility', 'deadline', 'link', 'location', 'tags'],
          },
        },
      },
    });

    const items = parseJsonSafe<Array<Record<string, unknown>>>(extractionInteraction.output_text, []);
    const opportunities = items
      .filter((item) => item && typeof item === 'object')
      .map((item) => {
        const rawType = safeString(item.type, 40);
        const type = ALLOWED_OPPORTUNITY_TYPES.has(rawType) ? rawType : 'Internship';
        const link = safeHttpUrl(item.link);
        return {
          id: `ai-${Math.random().toString(36).slice(2, 11)}`,
          title: safeString(item.title, 200) || (language === 'ar' ? 'فرصة مميزة' : 'Opportunity'),
          organization: safeString(item.organization, 160) || (language === 'ar' ? 'غير محدد' : 'Organization'),
          type,
          summary: safeString(item.summary, 1200),
          eligibility: safeString(item.eligibility, 300),
          deadline: safeString(item.deadline, 120) || (language === 'ar' ? 'متاح حالياً' : 'Active'),
          link,
          location: safeString(item.location, 140) || (language === 'ar' ? 'عن بُعد' : 'Remote'),
          tags: safeStringArray(item.tags, 10, 40),
          isScouted: true,
          sourceUrl: link !== '#' ? link : undefined,
          sourceTitle: language === 'ar' ? 'نتيجة ويب موثقة' : 'Verified Web Result',
        };
      });

    res.json({ opportunities });
  } catch (error) {
    handleGeminiError(res, error, 'Unable to discover fresh opportunities right now.');
  }
});

// Personalized opportunity recommendations
app.post('/api/gemini/recommendations', async (req: Request, res: Response) => {
  const profile = req.body?.profile;
  const opportunities = req.body?.opportunities;
  const language: 'en' | 'ar' = req.body?.language === 'ar' ? 'ar' : 'en';

  if (!profile || typeof profile !== 'object' || !Array.isArray(opportunities)) {
    res.status(400).json({ error: 'Valid profile and opportunities array are required.' });
    return;
  }

  const trimmedOpps = opportunities.slice(0, 60).map((o: Record<string, unknown>) => ({
    id: safeString(o?.id, 500),
    title: safeString(o?.title, 200),
    type: safeString(o?.type, 40),
    summary: stripExcessiveHtml(safeString(o?.summary, 600), 280),
    location: safeString(o?.location, 120),
    tags: safeStringArray(o?.tags, 8, 40),
  })).filter((o) => Boolean(o.id));

  if (trimmedOpps.length === 0) {
    res.json({ recommendedIds: [], explanation: '' });
    return;
  }

  const rawInterests = Array.isArray(profile.interests) && profile.interests.length > 0
    ? profile.interests
    : profile.hobbies;
  const userInterests = safeStringArray(rawInterests, 25, 60);
  const userTypes = safeStringArray(profile.desiredTypes, 12, 40);
  const qualText = Array.isArray(profile.qualifications)
    ? safeStringArray(profile.qualifications, 10, 400).join('. ')
    : safeString(profile.qualifications, 1500);
  const name = safeString(profile.name, 100);
  const age = Number.isFinite(Number(profile.age)) ? Number(profile.age) : 18;
  const location = safeString(profile.location, 120);

  try {
    const ai = getAI();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Analyze the candidate profile and select the most relevant opportunity IDs.

Candidate Profile:
- Name: ${name}
- Age: ${age}
- Location: ${location}
- Focus Interests: ${userInterests.join(', ')}
- Preferred Opportunity Types: ${userTypes.join(', ')}
- Qualifications & Experience Paragraph: "${qualText}"

Available Opportunities:
${JSON.stringify(trimmedOpps)}

Return the top 4-8 recommended opportunity IDs matching their qualifications and interests, and a 1-sentence explanation summarizing why these fit their background.
${language === 'ar' ? 'IMPORTANT: Write the "explanation" field in clear, natural Modern Standard Arabic.' : 'Write the "explanation" field in English.'}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendedIds: { type: 'array', items: { type: 'string' } },
            explanation: { type: 'string' },
          },
          required: ['recommendedIds', 'explanation'],
        },
      },
    });

    const validIds = new Set(trimmedOpps.map((o) => o.id));
    const parsed = parseJsonSafe<{ recommendedIds?: unknown; explanation?: unknown }>(
      interaction.output_text,
      {}
    );
    const recommendedIds = safeStringArray(parsed.recommendedIds, 12, 500).filter((id) =>
      validIds.has(id)
    );
    const explanation = safeString(parsed.explanation, 400);

    res.json({ recommendedIds, explanation });
  } catch (error) {
    handleGeminiError(res, error, 'Unable to generate recommendations right now.');
  }
});

// Single-opportunity personalized insight
app.post('/api/gemini/insight', async (req: Request, res: Response) => {
  const profile = req.body?.profile;
  const opportunity = req.body?.opportunity;
  const language: 'en' | 'ar' = req.body?.language === 'ar' ? 'ar' : 'en';

  if (!profile || typeof profile !== 'object' || !opportunity || typeof opportunity !== 'object') {
    res.status(400).json({ error: 'Valid profile and opportunity data are required.' });
    return;
  }

  const rawInterests = Array.isArray(profile.interests) && profile.interests.length > 0
    ? profile.interests
    : profile.hobbies;
  const userInterests = safeStringArray(rawInterests, 20, 60);
  const qualText = Array.isArray(profile.qualifications)
    ? safeStringArray(profile.qualifications, 10, 300).join('. ')
    : safeString(profile.qualifications, 1000);
  const name = safeString(profile.name, 100);
  const title = safeString(opportunity.title, 200);
  const type = safeString(opportunity.type, 50);

  try {
    const ai = getAI();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Why is "${title}" (${type}) a great match for ${name}?
Their background: "${qualText}".
Their interests: ${userInterests.join(', ')}.
Max 15 words concise summary.
${language === 'ar' ? 'Respond ONLY in clear, natural Modern Standard Arabic.' : 'Respond in English.'}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const insight = interaction.output_text?.trim() || (
      language === 'ar'
        ? 'تناسب أهدافك في النمو والتطوّر وخلفيتك الحالية.'
        : 'Matches your growth goals and background.'
    );
    res.json({ insight });
  } catch (error) {
    handleGeminiError(res, error, 'Unable to generate insight right now.');
  }
});

// Lightweight server-side caches so already-translated previews & details return instantaneously
const serverPreviewCache = new Map<string, { id: string; title: string; summary: string }>();
const serverDetailCache = new Map<string, Record<string, unknown>>();
const MAX_PREVIEW_CACHE = 4000;
const MAX_DETAIL_CACHE = 1000;
let translationRateLimitedUntil = 0;

function setCacheEntry<T>(cache: Map<string, T>, max: number, id: string, value: T) {
  if (!id) return;
  if (cache.size >= max && !cache.has(id)) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(id, value);
}

// Optional dedicated translation APIs (separate from Gemini quota; all offer free monthly tiers)
async function translateTextsWithDedicatedProvider(texts: string[]): Promise<{ provider: string; texts: string[] } | null> {
  if (texts.length === 0) return { provider: 'none', texts: [] };

  // Keep empty strings untouched so array indices always stay aligned
  const nonEmptyIndices: number[] = [];
  const nonEmptyTexts: string[] = [];
  texts.forEach((t, idx) => {
    if (typeof t === 'string' && t.trim().length > 0) {
      nonEmptyIndices.push(idx);
      nonEmptyTexts.push(t);
    }
  });

  if (nonEmptyTexts.length === 0) {
    return { provider: 'none', texts: [...texts] };
  }

  const rebuild = (translatedNonEmpty: string[]) => {
    const out = [...texts];
    nonEmptyIndices.forEach((origIdx, i) => {
      out[origIdx] = translatedNonEmpty[i] || texts[origIdx];
    });
    return out;
  };

  // 1. DeepL API (500,000 chars/month free for keys ending in ":fx")
  const deeplKey = (process.env.DEEPL_API_KEY || '').trim();
  if (deeplKey && !deeplKey.includes('your_deepl_')) {
    const endpoint = deeplKey.endsWith(':fx')
      ? 'https://api-free.deepl.com/v2/translate'
      : 'https://api.deepl.com/v2/translate';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${deeplKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: nonEmptyTexts,
          source_lang: 'EN',
          target_lang: 'AR',
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { translations?: Array<{ text?: string }> };
        const results = Array.isArray(data.translations)
          ? data.translations.map((t) => (typeof t?.text === 'string' ? t.text : ''))
          : [];
        if (results.length === nonEmptyTexts.length) {
          return { provider: 'deepl', texts: rebuild(results) };
        }
      } else {
        console.warn('[DeepL translate error]: HTTP', res.status);
      }
    } catch (err) {
      console.warn('[DeepL translate failed]:', err instanceof Error ? err.message : String(err));
    }
  }

  // 2. Azure AI Translator (2,000,000 chars/month free on F0 tier)
  const azureKey = (process.env.AZURE_TRANSLATOR_KEY || '').trim();
  const azureRegion = (process.env.AZURE_TRANSLATOR_REGION || '').trim();
  if (azureKey && !azureKey.includes('your_azure_')) {
    try {
      const headers: Record<string, string> = {
        'Ocp-Apim-Subscription-Key': azureKey,
        'Content-Type': 'application/json',
      };
      if (azureRegion && !azureRegion.includes('your_azure_')) {
        headers['Ocp-Apim-Subscription-Region'] = azureRegion;
      }
      const res = await fetch(
        'https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=en&to=ar',
        {
          method: 'POST',
          headers,
          body: JSON.stringify(nonEmptyTexts.map((text) => ({ text }))),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as Array<{ translations?: Array<{ text?: string }> }>;
        const results = Array.isArray(data)
          ? data.map((item) => item?.translations?.[0]?.text || '')
          : [];
        if (results.length === nonEmptyTexts.length) {
          return { provider: 'azure', texts: rebuild(results) };
        }
      } else {
        console.warn('[Azure Translator error]: HTTP', res.status);
      }
    } catch (err) {
      console.warn('[Azure Translator failed]:', err instanceof Error ? err.message : String(err));
    }
  }

  // 3. Google Cloud Translation Basic v2 (500,000 chars/month free)
  const googleTranslateKey = (process.env.GOOGLE_TRANSLATE_API_KEY || '').trim();
  if (googleTranslateKey && !googleTranslateKey.includes('your_google_translate_')) {
    try {
      const res = await fetch(
        `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(googleTranslateKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            q: nonEmptyTexts,
            source: 'en',
            target: 'ar',
            format: 'text',
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          data?: { translations?: Array<{ translatedText?: string }> };
        };
        const results = Array.isArray(data?.data?.translations)
          ? data.data.translations.map((t) => (typeof t?.translatedText === 'string' ? t.translatedText : ''))
          : [];
        if (results.length === nonEmptyTexts.length) {
          return { provider: 'google', texts: rebuild(results) };
        }
      } else {
        console.warn('[Google Translate error]: HTTP', res.status);
      }
    } catch (err) {
      console.warn('[Google Translate failed]:', err instanceof Error ? err.message : String(err));
    }
  }

  return null;
}

// Translate opportunities into Modern Standard Arabic
// Uses a dedicated free-tier translation API when configured (DEEPL_API_KEY, AZURE_TRANSLATOR_KEY, or GOOGLE_TRANSLATE_API_KEY),
// otherwise falls back to Gemini.
// - mode: 'preview' (default): ultra-fast card preview only (title + 1 short line summary)
// - mode: 'detail': full summary, eligibility, deadline, location, and tags when user opens a card
app.post('/api/gemini/translate', async (req: Request, res: Response) => {
  const opportunities = req.body?.opportunities;
  const mode: 'preview' | 'detail' = req.body?.mode === 'detail' ? 'detail' : 'preview';

  if (!Array.isArray(opportunities) || opportunities.length === 0) {
    res.status(400).json({ error: 'A non-empty opportunities array is required.' });
    return;
  }

  if (mode === 'preview') {
    const incoming = opportunities.slice(0, 12).map((opp: Record<string, unknown>) => ({
      id: safeString(opp?.id, 500),
      title: safeString(opp?.title, 180),
      summary: stripExcessiveHtml(safeString(opp?.summary, 400), 140),
    })).filter((o) => Boolean(o.id));

    if (incoming.length === 0) {
      res.json({ translated: [], mode: 'preview' });
      return;
    }

    const cachedResults: Array<{ id: string; title: string; summary: string }> = [];
    const payload: typeof incoming = [];
    for (const item of incoming) {
      const hit = serverPreviewCache.get(item.id);
      if (hit) {
        cachedResults.push(hit);
      } else {
        payload.push(item);
      }
    }

    if (payload.length === 0) {
      res.json({ translated: cachedResults, mode: 'preview', cached: true });
      return;
    }

    // Try dedicated translation API first (fast, separate from Gemini quota)
    const flatPreviewTexts: string[] = [];
    payload.forEach((item) => {
      flatPreviewTexts.push(item.title, item.summary);
    });
    const dedicated = await translateTextsWithDedicatedProvider(flatPreviewTexts);
    if (dedicated) {
      const fresh = payload.map((item, idx) => {
        const entry = {
          id: item.id,
          title: dedicated.texts[idx * 2] || item.title,
          summary: dedicated.texts[idx * 2 + 1] || item.summary,
        };
        setCacheEntry(serverPreviewCache, MAX_PREVIEW_CACHE, item.id, entry);
        return entry;
      });
      res.json({ translated: [...cachedResults, ...fresh], mode: 'preview', provider: dedicated.provider });
      return;
    }

    if (Date.now() < translationRateLimitedUntil) {
      res.status(429).json({
        translated: cachedResults,
        mode: 'preview',
        error: 'Translation quota temporarily busy. Please try again in a moment.',
        code: 'RESOURCE_EXHAUSTED',
      });
      return;
    }

    try {
      const ai = getAI();
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: `Translate each opportunity's title and a short 1-line summary (max 15 words) into clear Modern Standard Arabic. Keep "id" exact. Return JSON array only.

${JSON.stringify(payload)}`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                summary: { type: 'string' },
              },
              required: ['id', 'title', 'summary'],
            },
          },
        },
      });

      const fresh = parseJsonSafe<Array<{ id: string; title: string; summary: string }>>(interaction.output_text, []);
      for (const item of fresh) {
        if (item && typeof item.id === 'string' && typeof item.title === 'string') {
          setCacheEntry(serverPreviewCache, MAX_PREVIEW_CACHE, item.id, {
            id: item.id,
            title: item.title,
            summary: typeof item.summary === 'string' ? item.summary : '',
          });
        }
      }

      res.json({ translated: [...cachedResults, ...fresh], mode: 'preview', provider: 'gemini' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        translationRateLimitedUntil = Date.now() + 15_000;
      }
      if (cachedResults.length > 0) {
        res.json({ translated: cachedResults, mode: 'preview' });
        return;
      }
      handleGeminiError(res, error, 'Unable to translate opportunity previews right now.');
    }
    return;
  }

  // mode === 'detail': full details for opened opportunity modal
  const incomingDetail = opportunities.slice(0, 3).map((opp: Record<string, unknown>) => ({
    id: safeString(opp?.id, 500),
    title: safeString(opp?.title, 240),
    summary: stripExcessiveHtml(safeString(opp?.summary, 2500), 1200),
    eligibility: stripExcessiveHtml(safeString(opp?.eligibility, 600), 400),
    deadline: safeString(opp?.deadline, 120),
    location: safeString(opp?.location, 120),
    tags: safeStringArray(opp?.tags, 10, 40),
  })).filter((o) => Boolean(o.id));

  if (incomingDetail.length === 0) {
    res.json({ translated: [], mode: 'detail' });
    return;
  }

  const cachedDetails: Array<Record<string, unknown>> = [];
  const detailPayload: typeof incomingDetail = [];
  for (const item of incomingDetail) {
    const hit = serverDetailCache.get(item.id);
    if (hit) {
      cachedDetails.push(hit);
    } else {
      detailPayload.push(item);
    }
  }

  if (detailPayload.length === 0) {
    res.json({ translated: cachedDetails, mode: 'detail', cached: true });
    return;
  }

  // Try dedicated translation API first for full details
  const flatDetailTexts: string[] = [];
  const detailRanges: Array<{ start: number; tagCount: number }> = [];
  detailPayload.forEach((item) => {
    const start = flatDetailTexts.length;
    flatDetailTexts.push(item.title, item.summary, item.eligibility, item.deadline, item.location, ...item.tags);
    detailRanges.push({ start, tagCount: item.tags.length });
  });
  const dedicatedDetail = await translateTextsWithDedicatedProvider(flatDetailTexts);
  if (dedicatedDetail) {
    const freshDetails = detailPayload.map((item, idx) => {
      const { start, tagCount } = detailRanges[idx];
      const entry = {
        id: item.id,
        title: dedicatedDetail.texts[start] || item.title,
        summary: dedicatedDetail.texts[start + 1] || item.summary,
        eligibility: dedicatedDetail.texts[start + 2] || item.eligibility,
        deadline: dedicatedDetail.texts[start + 3] || item.deadline,
        location: dedicatedDetail.texts[start + 4] || item.location,
        tags: tagCount > 0
          ? dedicatedDetail.texts.slice(start + 5, start + 5 + tagCount)
          : item.tags,
      };
      setCacheEntry(serverDetailCache, MAX_DETAIL_CACHE, item.id, entry);
      setCacheEntry(serverPreviewCache, MAX_PREVIEW_CACHE, item.id, {
        id: item.id,
        title: entry.title,
        summary: entry.summary.slice(0, 140),
      });
      return entry;
    });
    res.json({ translated: [...cachedDetails, ...freshDetails], mode: 'detail', provider: dedicatedDetail.provider });
    return;
  }

  if (Date.now() < translationRateLimitedUntil) {
    res.status(429).json({
      translated: cachedDetails,
      mode: 'detail',
      error: 'Translation quota temporarily busy. Please try again in a moment.',
      code: 'RESOURCE_EXHAUSTED',
    });
    return;
  }

  try {
    const ai = getAI();
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Translate these full opportunity details into clear, natural Modern Standard Arabic (العربية الفصحى). Keep every "id" exact. Return JSON array only.

${JSON.stringify(detailPayload)}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              summary: { type: 'string' },
              eligibility: { type: 'string' },
              deadline: { type: 'string' },
              location: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'title', 'summary', 'eligibility', 'deadline', 'location', 'tags'],
          },
        },
      },
    });

    const freshDetails = parseJsonSafe<Array<Record<string, unknown>>>(interaction.output_text, []);
    for (const item of freshDetails) {
      if (item && typeof item === 'object' && typeof item.id === 'string') {
        setCacheEntry(serverDetailCache, MAX_DETAIL_CACHE, item.id, item);
        setCacheEntry(serverPreviewCache, MAX_PREVIEW_CACHE, item.id, {
          id: item.id,
          title: typeof item.title === 'string' ? item.title : '',
          summary: typeof item.summary === 'string' ? item.summary.slice(0, 140) : '',
        });
      }
    }

    res.json({ translated: [...cachedDetails, ...freshDetails], mode: 'detail', provider: 'gemini' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      translationRateLimitedUntil = Date.now() + 15_000;
    }
    if (cachedDetails.length > 0) {
      res.json({ translated: cachedDetails, mode: 'detail' });
      return;
    }
    handleGeminiError(res, error, 'Unable to translate opportunity details right now.');
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bloom Opportunities server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
