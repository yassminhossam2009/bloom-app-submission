import { AppLanguage, UserProfile, Opportunity, RecommendationResponse } from "../types";
import { localizeOpportunityFallback } from "../i18n";

const AR_CACHE_KEY = 'bloom_ar_opp_cache_v1';
const AR_DETAIL_CACHE_KEY = 'bloom_ar_opp_detail_v2';

function readJsonCache<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeJsonCache<T>(key: string, cache: Record<string, T>, maxEntries: number) {
  try {
    const entries = Object.entries(cache);
    const trimmed = entries.length > maxEntries ? Object.fromEntries(entries.slice(-maxEntries)) : cache;
    localStorage.setItem(key, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export function getArabicOpportunityCache(): Record<string, Opportunity> {
  const preview = readJsonCache<Opportunity>(AR_CACHE_KEY);
  const detail = readJsonCache<Opportunity>(AR_DETAIL_CACHE_KEY);
  return { ...preview, ...detail };
}

export function getArabicDetailTranslatedIds(): Set<string> {
  return new Set(Object.keys(readJsonCache<Opportunity>(AR_DETAIL_CACHE_KEY)));
}

function saveArabicOpportunityCache(cache: Record<string, Opportunity>) {
  writeJsonCache(AR_CACHE_KEY, cache, 800);
}

function saveArabicDetailCache(cache: Record<string, Opportunity>) {
  writeJsonCache(AR_DETAIL_CACHE_KEY, cache, 300);
}

/**
 * Checks if a string already contains predominantly Arabic script.
 */
export function isMostlyArabic(text: string): boolean {
  if (!text) return false;
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (text.match(/[A-Za-z]/g) || []).length;
  return arabicChars > 0 && arabicChars >= latinChars * 0.5;
}

/**
 * Checks whether the server has Gemini configured.
 */
export async function checkServerGeminiStatus(): Promise<boolean> {
  try {
    const response = await fetch('/api/gemini/status');
    if (!response.ok) return false;
    const data = await response.json();
    return Boolean(data?.configured);
  } catch {
    return false;
  }
}

export interface PreviewTranslationResult {
  translatedMap: Record<string, Opportunity>;
  rateLimited: boolean;
  succeededIds: string[];
}

/**
 * Fast card-preview translation: translates ONLY title + a short 1-line summary snippet.
 * Metadata (type, location, deadline, tags) is localized immediately via dictionary fallback.
 */
export async function translateOpportunitiesPreview(
  opportunities: Opportunity[],
  onBatchTranslated?: (translatedMap: Record<string, Opportunity>) => void
): Promise<PreviewTranslationResult> {
  const previewCache = readJsonCache<Opportunity>(AR_CACHE_KEY);
  const detailCache = readJsonCache<Opportunity>(AR_DETAIL_CACHE_KEY);
  const mergedCache: Record<string, Opportunity> = { ...previewCache, ...detailCache };

  const toTranslate = opportunities.filter(
    (opp) => !mergedCache[opp.id] && !isMostlyArabic(opp.title)
  );

  if (toTranslate.length === 0) {
    return { translatedMap: mergedCache, rateLimited: false, succeededIds: [] };
  }

  const batchSize = 12;
  const updatedPreviewCache: Record<string, Opportunity> = { ...previewCache };
  const succeededIds: string[] = [];
  let rateLimited = false;

  for (let i = 0; i < toTranslate.length; i += batchSize) {
    const batch = toTranslate.slice(i, i + batchSize);
    const payload = batch.map((opp) => ({
      id: opp.id,
      title: opp.title,
      summary: opp.summary,
    }));

    try {
      const response = await fetch('/api/gemini/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'preview', opportunities: payload }),
      });

      const data = await response.json().catch(() => ({}));
      const translatedItems = Array.isArray(data?.translated) ? data.translated : [];
      if (translatedItems.length > 0) {
        const batchById = new Map(batch.map((o) => [o.id, o]));
        const freshChunk: Record<string, Opportunity> = {};
        for (const item of translatedItems) {
          const original = batchById.get(item.id);
          if (!original) continue;
          const fallback = localizeOpportunityFallback(original);
          const localized: Opportunity = {
            ...fallback,
            title: item.title || fallback.title,
            summary: item.summary || fallback.summary,
          };
          updatedPreviewCache[item.id] = localized;
          mergedCache[item.id] = localized;
          freshChunk[item.id] = localized;
          succeededIds.push(item.id);
        }
        saveArabicOpportunityCache(updatedPreviewCache);
        if (onBatchTranslated && Object.keys(freshChunk).length > 0) {
          onBatchTranslated(freshChunk);
        }
      }

      if (!response.ok) {
        console.warn('Arabic preview translation failed with status:', response.status);
        if (response.status === 429) {
          rateLimited = true;
          break;
        }
        if (response.status === 503) {
          break;
        }
      }
    } catch (error) {
      console.warn('Arabic preview translation failed, using fallback metadata:', error);
    }
  }

  return { translatedMap: mergedCache, rateLimited, succeededIds };
}

/**
 * Full-detail translation triggered when a user opens an opportunity card in Arabic.
 * Translates full summary, eligibility, deadline, location, and tags and caches permanently.
 */
export async function translateOpportunityDetail(
  opportunity: Opportunity
): Promise<Opportunity | null> {
  const detailCache = readJsonCache<Opportunity>(AR_DETAIL_CACHE_KEY);
  if (detailCache[opportunity.id]) {
    return detailCache[opportunity.id];
  }
  if (isMostlyArabic(opportunity.title) && isMostlyArabic(opportunity.summary)) {
    return opportunity;
  }

  try {
    const response = await fetch('/api/gemini/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'detail',
        opportunities: [
          {
            id: opportunity.id,
            title: opportunity.title,
            summary: opportunity.summary,
            eligibility: opportunity.eligibility,
            deadline: opportunity.deadline,
            location: opportunity.location,
            tags: opportunity.tags || [],
          },
        ],
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const item = Array.isArray(data?.translated) ? data.translated[0] : null;
    if (!item || typeof item !== 'object') {
      return null;
    }

    const fallback = localizeOpportunityFallback(opportunity);
    const fullLocalized: Opportunity = {
      ...fallback,
      title: item.title || fallback.title,
      summary: item.summary || fallback.summary,
      eligibility: item.eligibility || fallback.eligibility,
      deadline: item.deadline || fallback.deadline,
      location: item.location || fallback.location,
      tags: Array.isArray(item.tags) && item.tags.length > 0 ? item.tags : fallback.tags,
    };

    const nextDetail = { ...detailCache, [opportunity.id]: fullLocalized };
    saveArabicDetailCache(nextDetail);

    const nextPreview = { ...readJsonCache<Opportunity>(AR_CACHE_KEY), [opportunity.id]: fullLocalized };
    saveArabicOpportunityCache(nextPreview);

    return fullLocalized;
  } catch (error) {
    console.warn('Arabic detail translation failed:', error);
    return null;
  }
}

/**
 * Backwards-compatible helper pointing to fast preview translation.
 */
export async function translateOpportunitiesToArabic(
  opportunities: Opportunity[],
  onBatchTranslated?: (translatedMap: Record<string, Opportunity>) => void
): Promise<Record<string, Opportunity>> {
  const result = await translateOpportunitiesPreview(opportunities, onBatchTranslated);
  return result.translatedMap;
}

export async function testConnection(): Promise<string> {
  try {
    const response = await fetch('/api/gemini/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (data?.code === 'GEMINI_API_KEY_MISSING' || data?.code === 'API_KEY_INVALID') {
        return 'Invalid Key';
      }
      return 'Error: ' + (data?.error || 'Unknown error');
    }
    return typeof data?.result === 'string' && data.result.trim() ? data.result.trim() : 'Connected!';
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return 'Error: ' + message;
  }
}

export async function validateLocation(location: string): Promise<boolean> {
  if (!location || location.length < 2) return false;
  try {
    const response = await fetch('/api/gemini/validate-location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location }),
    });
    if (!response.ok) return true;
    const data = await response.json();
    return Boolean(data?.valid);
  } catch {
    return true;
  }
}

export async function scoutOpportunities(
  profile: UserProfile,
  language: AppLanguage = 'en'
): Promise<Opportunity[]> {
  try {
    const response = await fetch('/api/gemini/scout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, language }),
    });

    if (!response.ok) {
      console.error('Scouting request failed with status:', response.status);
      return [];
    }

    const data = await response.json();
    const mapped: Opportunity[] = Array.isArray(data?.opportunities) ? data.opportunities : [];

    if (language === 'ar') {
      const cache = getArabicOpportunityCache();
      mapped.forEach((opp) => {
        if (isMostlyArabic(opp.title)) {
          cache[opp.id] = opp;
        }
      });
      saveArabicOpportunityCache(cache);
      return mapped.map((opp) => (isMostlyArabic(opp.title) ? opp : localizeOpportunityFallback(opp)));
    }

    return mapped;
  } catch (error) {
    console.error('Scouting Error:', error);
    return [];
  }
}

export async function getPersonalizedRecommendations(
  profile: UserProfile,
  opportunities: Opportunity[],
  language: AppLanguage = 'en'
): Promise<RecommendationResponse> {
  const userInterests = (profile.interests && profile.interests.length > 0)
    ? profile.interests
    : (profile.hobbies || []);
  const userTypes = profile.desiredTypes || [];
  const qualText = Array.isArray(profile.qualifications)
    ? profile.qualifications.join('. ')
    : (profile.qualifications || '');

  // Local scoring fallback so recommendations still order sensibly if the server call fails
  const scored = opportunities.map((opp) => {
    let score = 0;
    if (userTypes.length > 0 && userTypes.includes(opp.type)) {
      score += 5;
    }
    userInterests.forEach((interest) => {
      const lower = interest.toLowerCase();
      if (opp.tags.some((t) => t.toLowerCase().includes(lower))) score += 3;
      if (opp.title.toLowerCase().includes(lower)) score += 3;
      if (opp.summary.toLowerCase().includes(lower)) score += 2;
    });
    if (qualText) {
      const keywords = qualText.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
      keywords.forEach((kw) => {
        if (opp.title.toLowerCase().includes(kw)) score += 2;
        if (opp.summary.toLowerCase().includes(kw)) score += 1.5;
        if (opp.eligibility.toLowerCase().includes(kw)) score += 1.5;
        if (opp.tags.some((t) => t.toLowerCase().includes(kw))) score += 2;
      });
    }
    if (profile.location && opp.location.toLowerCase().includes(profile.location.toLowerCase())) {
      score += 3;
    }
    return { opp, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const fallbackRecommendedIds = scored.slice(0, 6).map((s) => s.opp.id);
  const fallbackExplanation = language === 'ar'
    ? (qualText.trim()
        ? 'تم اختيار هذه الفرص بناءً على خلفيتك ومؤهلاتك الفريدة واهتماماتك.'
        : 'تم تخصيص هذه التوصيات لتناسب اهتماماتك وأهدافك للنمو والتطوّر.')
    : (qualText.trim()
        ? `Curated based on your background in ${userInterests.slice(0, 3).join(', ')} and your unique qualifications.`
        : `Tailored for your interest in ${userInterests.slice(0, 3).join(', ') || 'personal growth'}.`);

  // Send only the top 60 pre-scored, compact candidates (keeps payload ~25 KB instead of multi-MB)
  const compactCandidates = scored.slice(0, 60).map(({ opp }) => ({
    id: opp.id,
    title: opp.title,
    type: opp.type,
    summary: typeof opp.summary === 'string' ? opp.summary.slice(0, 300) : '',
    location: opp.location,
    tags: Array.isArray(opp.tags) ? opp.tags.slice(0, 8) : [],
  }));

  try {
    const response = await fetch('/api/gemini/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, opportunities: compactCandidates, language }),
    });

    if (!response.ok) {
      return { recommendedIds: fallbackRecommendedIds, explanation: fallbackExplanation };
    }

    const parsed = await response.json();
    if (Array.isArray(parsed?.recommendedIds) && parsed.recommendedIds.length > 0) {
      return {
        recommendedIds: parsed.recommendedIds,
        explanation: typeof parsed.explanation === 'string' && parsed.explanation.trim()
          ? parsed.explanation
          : fallbackExplanation,
      };
    }
    return { recommendedIds: fallbackRecommendedIds, explanation: fallbackExplanation };
  } catch {
    return {
      recommendedIds: fallbackRecommendedIds,
      explanation: fallbackExplanation,
    };
  }
}

export async function getPersonalizedInsight(
  profile: UserProfile,
  opportunity: Opportunity,
  language: AppLanguage = 'en'
): Promise<string> {
  try {
    const response = await fetch('/api/gemini/insight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, opportunity, language }),
    });

    if (!response.ok) {
      return language === 'ar'
        ? 'خيار ممتاز يتوافق مع مهاراتك وطموحاتك.'
        : 'Great fit for your skills and aspirations.';
    }

    const data = await response.json();
    return typeof data?.insight === 'string' && data.insight.trim()
      ? data.insight.trim()
      : (language === 'ar'
          ? 'تناسب أهدافك في النمو والتطوّر وخلفيتك الحالية.'
          : 'Matches your growth goals and background.');
  } catch {
    return language === 'ar'
      ? 'خيار ممتاز يتوافق مع مهاراتك وطموحاتك.'
      : 'Great fit for your skills and aspirations.';
  }
}
