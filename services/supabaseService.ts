import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppLanguage, Opportunity, OpportunityType, UserProfile } from '../types';

const VALID_TYPES = new Set<string>(Object.values(OpportunityType));
const VALID_THEMES = new Set<string>(['pastel-mix', 'warm', 'cool']);
const VALID_GENDERS = new Set<string>(['Female', 'Male']);

function isValidUrl(urlString: string): boolean {
  if (!urlString) return false;
  if (urlString.includes('your_supabase_project_url_here') || urlString.includes('your_supabase_')) return false;
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidKey(keyString: string): boolean {
  if (!keyString) return false;
  if (keyString.includes('your_supabase_anon_key_here') || keyString.includes('your_supabase_')) return false;
  return keyString.length > 10;
}

function sanitizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    let hostname = parsed.hostname;
    if (/\.supabase\.co-+$/i.test(hostname)) {
      hostname = hostname.replace(/-+$/, '');
    }
    return `${parsed.protocol}//${hostname}${parsed.port ? `:${parsed.port}` : ''}`;
  } catch {
    return rawUrl;
  }
}

function getBuildTimeSupabaseConfig(): { url: string; key: string } {
  let url = '';
  let key = '';

  try {
    // @ts-ignore
    url = (typeof process !== 'undefined' && process.env) ? (process.env.SUPABASE_URL || '') : '';
  } catch {
    // ignore
  }

  try {
    // @ts-ignore
    key = (typeof process !== 'undefined' && process.env) ? (process.env.SUPABASE_ANON_KEY || '') : '';
  } catch {
    // ignore
  }

  if (!url) {
    try {
      // @ts-ignore
      url = (import.meta.env.VITE_SUPABASE_URL as string) || '';
    } catch {
      // ignore
    }
  }
  if (!key) {
    try {
      // @ts-ignore
      key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';
    } catch {
      // ignore
    }
  }

  return { url: url.trim(), key: key.trim() };
}

const buildTimeConfig = getBuildTimeSupabaseConfig();

function createConfiguredClient(url: string, key: string): SupabaseClient {
  return createClient(sanitizeUrl(url), key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

let supabaseClient: SupabaseClient | null =
  isValidUrl(buildTimeConfig.url) && isValidKey(buildTimeConfig.key)
    ? createConfiguredClient(buildTimeConfig.url, buildTimeConfig.key)
    : null;

// Backwards-compatible export for any callers checking synchronously
export const supabase = supabaseClient;

let clientPromise: Promise<SupabaseClient | null> | null = null;
let authPromise: Promise<{ client: SupabaseClient; userId: string } | null> | null = null;
let ensuredProfileUserId: string | null = null;

/**
 * Resolves the browser Supabase client using runtime Secrets via /api/supabase/config
 * (returns only URL + public anon/publishable key, never service_role key).
 */
export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (supabaseClient) return supabaseClient;
  if (clientPromise) return clientPromise;

  clientPromise = (async () => {
    try {
      const res = await fetch('/api/supabase/config');
      if (res.ok) {
        const cfg = await res.json();
        if (cfg?.configured && isValidUrl(String(cfg.url || '')) && isValidKey(String(cfg.anonKey || ''))) {
          supabaseClient = createConfiguredClient(String(cfg.url), String(cfg.anonKey));
          return supabaseClient;
        }
      }
    } catch (err) {
      console.warn('Unable to load runtime Supabase config:', err);
    }
    return null;
  })();

  const resolved = await clientPromise;
  if (!resolved) {
    clientPromise = null;
  }
  return resolved;
}

/**
 * Ensures the visitor has a unique Supabase Anonymous Auth session (no login UI).
 * Deduplicates concurrent calls so React StrictMode never creates duplicate users.
 */
export async function ensureAnonymousUser(): Promise<{ client: SupabaseClient; userId: string } | null> {
  if (authPromise) return authPromise;

  authPromise = (async () => {
    const client = await getSupabaseClient();
    if (!client) return null;

    try {
      const { data: sessionData, error: sessionErr } = await client.auth.getSession();
      if (!sessionErr && sessionData.session?.user?.id) {
        return { client, userId: sessionData.session.user.id };
      }

      const { data: anonData, error: anonErr } = await client.auth.signInAnonymously();
      if (anonErr || !anonData.user?.id) {
        console.warn('Supabase anonymous sign-in unavailable:', anonErr?.message);
        return null;
      }

      return { client, userId: anonData.user.id };
    } catch (err) {
      console.warn('Supabase anonymous auth failed:', err);
      return null;
    }
  })();

  const result = await authPromise;
  if (!result) {
    authPromise = null;
  }
  return result;
}

function safeOpportunityLink(raw: unknown): string {
  if (typeof raw !== 'string') return '#';
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

function normalizeRow(row: Record<string, unknown>, index: number): Opportunity {
  const rawType = typeof row.type === 'string' ? row.type.trim() : '';
  const type = (Array.from(VALID_TYPES).find(
    (t) => t.toLowerCase() === rawType.toLowerCase()
  ) || OpportunityType.INTERNSHIP) as Opportunity['type'];

  let tags: string[] = [];
  if (Array.isArray(row.tags)) {
    tags = row.tags
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      .map((t) => t.trim());
  } else if (typeof row.tags === 'string' && row.tags.trim()) {
    tags = row.tags.split(',').map((t) => t.trim()).filter(Boolean);
  }

  const link = safeOpportunityLink(row.link || row.url || row.application_url);
  const rawSourceUrl = row.sourceUrl || row.source_url;
  const sourceUrlCandidate = rawSourceUrl ? safeOpportunityLink(rawSourceUrl) : link;

  const idValue = row.id !== undefined && row.id !== null && String(row.id).trim() !== ''
    ? String(row.id).trim()
    : `db-${index}-${Date.now()}`;

  return {
    id: idValue,
    title: String(row.title || row.name || 'Untitled Opportunity'),
    organization: String(row.organization || row.org || row.company || 'Organization'),
    type,
    summary: String(row.summary || row.description || ''),
    eligibility: String(row.eligibility || row.eligibility_requirements || 'Open to eligible applicants'),
    deadline: String(row.deadline || 'Ongoing'),
    link,
    location: String(row.location || (row.online === true ? 'Remote / Online' : 'Worldwide')),
    tags: tags.length > 0 ? tags : [type],
    isScouted: Boolean(row.isScouted ?? row.is_scouted ?? false),
    sourceUrl: sourceUrlCandidate !== '#' ? sourceUrlCandidate : undefined,
    sourceTitle: String(row.sourceTitle || row.source_title || row.source || 'Official Website'),
  };
}

function profileToRow(userId: string, profile: UserProfile) {
  const ageNum = Number(profile.age);
  const age = Number.isFinite(ageNum) && ageNum > 0 && ageNum < 120 ? Math.round(ageNum) : null;
  const gender = VALID_GENDERS.has(profile.gender) ? profile.gender : null;
  const theme = VALID_THEMES.has(profile.theme) ? profile.theme : 'pastel-mix';
  const language: AppLanguage = profile.language === 'ar' ? 'ar' : 'en';
  const desiredTypes = Array.isArray(profile.desiredTypes)
    ? profile.desiredTypes.filter((t) => VALID_TYPES.has(t))
    : [];

  return {
    id: userId,
    name: typeof profile.name === 'string' ? profile.name : '',
    age,
    gender,
    location: typeof profile.location === 'string' ? profile.location : '',
    qualifications: Array.isArray(profile.qualifications) ? profile.qualifications : [],
    hobbies: Array.isArray(profile.hobbies) ? profile.hobbies : [],
    other_interests: typeof profile.otherInterests === 'string' ? profile.otherInterests : '',
    interests: Array.isArray(profile.interests) ? profile.interests : [],
    extracurriculars: Array.isArray(profile.extracurriculars) ? profile.extracurriculars : [],
    desired_types: desiredTypes,
    notifications_enabled: Boolean(profile.notificationsEnabled),
    onboarding_complete: Boolean(profile.onboardingComplete),
    theme,
    dark_mode: Boolean(profile.darkMode),
    privacy_mode: Boolean(profile.privacyMode),
    language,
    data: {
      ...profile,
      gender: gender || '',
      theme,
      language,
      desiredTypes,
    },
    updated_at: new Date().toISOString(),
  };
}

function rowToProfile(row: Record<string, unknown>): UserProfile | null {
  const rawData = row.data && typeof row.data === 'object' ? (row.data as Record<string, unknown>) : {};
  const onboardingComplete = Boolean(row.onboarding_complete ?? rawData.onboardingComplete ?? false);
  const name = typeof row.name === 'string' && row.name.trim()
    ? row.name
    : (typeof rawData.name === 'string' ? rawData.name : '');
  const language: AppLanguage =
    row.language === 'ar' || rawData.language === 'ar' ? 'ar' : 'en';

  // If the row is only an empty placeholder created before onboarding, treat as no completed profile
  if (!onboardingComplete && !name && Object.keys(rawData).length === 0) {
    return null;
  }

  const rawGender = typeof row.gender === 'string' ? row.gender : (typeof rawData.gender === 'string' ? rawData.gender : '');
  const gender = VALID_GENDERS.has(rawGender) ? rawGender : '';

  const rawTheme = typeof row.theme === 'string' ? row.theme : (typeof rawData.theme === 'string' ? rawData.theme : 'pastel-mix');
  const theme = (VALID_THEMES.has(rawTheme) ? rawTheme : 'pastel-mix') as UserProfile['theme'];

  const rawDesired = Array.isArray(row.desired_types) && row.desired_types.length > 0
    ? row.desired_types
    : (Array.isArray(rawData.desiredTypes) ? rawData.desiredTypes : []);
  const desiredTypes = rawDesired.filter((t): t is OpportunityType => typeof t === 'string' && VALID_TYPES.has(t));

  const asStringArray = (colVal: unknown, dataVal: unknown): string[] => {
    if (Array.isArray(colVal) && colVal.length > 0) {
      return colVal.filter((item): item is string => typeof item === 'string');
    }
    if (Array.isArray(dataVal)) {
      return dataVal.filter((item): item is string => typeof item === 'string');
    }
    return [];
  };

  const ageRaw = typeof row.age === 'number' ? row.age : Number(rawData.age);
  const age = Number.isFinite(ageRaw) && ageRaw > 0 ? Math.round(ageRaw) : 18;

  return {
    name,
    age,
    gender,
    location: typeof row.location === 'string' ? row.location : (typeof rawData.location === 'string' ? rawData.location : ''),
    qualifications: asStringArray(row.qualifications, rawData.qualifications),
    hobbies: asStringArray(row.hobbies, rawData.hobbies),
    otherInterests: typeof row.other_interests === 'string'
      ? row.other_interests
      : (typeof rawData.otherInterests === 'string' ? rawData.otherInterests : ''),
    interests: asStringArray(row.interests, rawData.interests),
    extracurriculars: asStringArray(row.extracurriculars, rawData.extracurriculars),
    desiredTypes,
    notificationsEnabled: typeof row.notifications_enabled === 'boolean'
      ? row.notifications_enabled
      : Boolean(rawData.notificationsEnabled ?? true),
    onboardingComplete,
    theme,
    darkMode: typeof row.dark_mode === 'boolean' ? row.dark_mode : Boolean(rawData.darkMode ?? false),
    privacyMode: typeof row.privacy_mode === 'boolean' ? row.privacy_mode : Boolean(rawData.privacyMode ?? false),
    language,
  };
}

function customOpportunityToRow(userId: string, opp: Opportunity) {
  const link = safeOpportunityLink(opp.link);
  const sourceUrl = opp.sourceUrl ? safeOpportunityLink(opp.sourceUrl) : null;
  return {
    user_id: userId,
    id: String(opp.id),
    title: opp.title || 'Untitled Opportunity',
    organization: opp.organization || 'Organization',
    type: VALID_TYPES.has(opp.type) ? opp.type : OpportunityType.INTERNSHIP,
    summary: opp.summary || '',
    eligibility: opp.eligibility || 'Open to eligible applicants',
    deadline: opp.deadline || 'Ongoing',
    link,
    location: opp.location || 'Worldwide',
    tags: Array.isArray(opp.tags) ? opp.tags : [],
    is_scouted: Boolean(opp.isScouted),
    source_url: sourceUrl && sourceUrl !== '#' ? sourceUrl : null,
    source_title: opp.sourceTitle || 'Official Website',
    updated_at: new Date().toISOString(),
  };
}

function rowToCustomOpportunity(row: Record<string, unknown>, index: number): Opportunity {
  return normalizeRow(row, index);
}

/**
 * Ensures a row exists in `public.profiles` for the current anonymous user
 * so foreign keys from saved_opportunities, saved_resources, and custom_opportunities always succeed.
 */
async function ensureProfileRowExists(client: SupabaseClient, userId: string, language?: AppLanguage): Promise<boolean> {
  if (ensuredProfileUserId === userId) return true;

  const { data: existing, error: selectErr } = await client
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (!selectErr && existing?.id) {
    ensuredProfileUserId = userId;
    return true;
  }

  const { error: insertErr } = await client
    .from('profiles')
    .upsert(
      {
        id: userId,
        language: language === 'ar' ? 'ar' : 'en',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );

  if (insertErr) {
    console.warn('Could not initialize Supabase profile row:', insertErr.message);
    return false;
  }

  ensuredProfileUserId = userId;
  return true;
}

export interface RemoteUserData {
  userId: string;
  profile: UserProfile | null;
  language: AppLanguage | null;
  savedOpportunityIds: string[];
  savedResourceIds: string[];
  customOpportunities: Opportunity[];
}

export interface LocalUserData {
  profile: UserProfile | null;
  language: AppLanguage | null;
  savedOpportunityIds: string[];
  savedResourceIds: string[];
  customOpportunities: Opportunity[];
}

/**
 * Loads the current anonymous user's profile, saved opportunities, saved resources,
 * and custom opportunities from Supabase (all protected by RLS auth.uid()).
 */
export async function fetchUserDataFromDB(): Promise<RemoteUserData | null> {
  const auth = await ensureAnonymousUser();
  if (!auth) return null;

  const { client, userId } = auth;
  const [profileRes, savedOppsRes, savedResRes, customOppsRes] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client.from('saved_opportunities').select('opportunity_id').eq('user_id', userId),
    client.from('saved_resources').select('resource_id').eq('user_id', userId),
    client.from('custom_opportunities').select('*').eq('user_id', userId),
  ]);

  if (profileRes.data) {
    ensuredProfileUserId = userId;
  }

  const profileRow = profileRes.data as Record<string, unknown> | null;
  const remoteLanguage: AppLanguage | null =
    profileRow && (profileRow.language === 'ar' || profileRow.language === 'en')
      ? profileRow.language
      : null;

  const profile = profileRow ? rowToProfile(profileRow) : null;
  const savedOpportunityIds = Array.isArray(savedOppsRes.data)
    ? savedOppsRes.data
        .map((r) => String(r.opportunity_id || '').trim())
        .filter(Boolean)
    : [];
  const savedResourceIds = Array.isArray(savedResRes.data)
    ? savedResRes.data
        .map((r) => String(r.resource_id || '').trim())
        .filter(Boolean)
    : [];
  const customOpportunities = Array.isArray(customOppsRes.data)
    ? customOppsRes.data.map((row, idx) => rowToCustomOpportunity(row as Record<string, unknown>, idx))
    : [];

  return {
    userId,
    profile,
    language: remoteLanguage,
    savedOpportunityIds,
    savedResourceIds,
    customOpportunities,
  };
}

/**
 * Merges existing localStorage data with Supabase on startup so no visitor data is lost.
 */
export async function syncAndMigrateUserData(local: LocalUserData): Promise<RemoteUserData | null> {
  const remote = await fetchUserDataFromDB();
  if (!remote) return null;

  const auth = await ensureAnonymousUser();
  if (!auth) return null;
  const { client, userId } = auth;

  // Choose profile: prefer remote if completed; otherwise push local profile to Supabase
  let mergedProfile: UserProfile | null = remote.profile;
  const mergedLanguage: AppLanguage | null = local.language || remote.language || remote.profile?.language || null;

  if (local.profile && (!remote.profile || (!remote.profile.onboardingComplete && local.profile.onboardingComplete))) {
    const profileToSave: UserProfile = {
      ...local.profile,
      language: mergedLanguage || local.profile.language || 'en',
    };
    const { error } = await client
      .from('profiles')
      .upsert(profileToRow(userId, profileToSave), { onConflict: 'id' });
    if (!error) {
      ensuredProfileUserId = userId;
      mergedProfile = profileToSave;
    } else {
      console.warn('Error migrating local profile to Supabase:', error.message);
      mergedProfile = profileToSave;
    }
  } else if (mergedProfile && mergedLanguage && mergedProfile.language !== mergedLanguage) {
    mergedProfile = { ...mergedProfile, language: mergedLanguage };
  }

  // Ensure profile row exists before writing child records (FK constraint)
  const hasChildLocalData =
    local.savedOpportunityIds.length > 0 ||
    local.savedResourceIds.length > 0 ||
    local.customOpportunities.length > 0;

  if (hasChildLocalData || (mergedLanguage && !remote.profile)) {
    const ok = await ensureProfileRowExists(client, userId, mergedLanguage || 'en');
    if (!ok) return remote;
  }

  // Merge saved opportunity IDs
  const remoteOppSet = new Set(remote.savedOpportunityIds);
  const missingOppIds = Array.from(new Set(local.savedOpportunityIds)).filter((id) => id && !remoteOppSet.has(id));
  if (missingOppIds.length > 0) {
    const { error } = await client
      .from('saved_opportunities')
      .upsert(
        missingOppIds.map((opportunity_id) => ({ user_id: userId, opportunity_id })),
        { onConflict: 'user_id,opportunity_id', ignoreDuplicates: true }
      );
    if (error) {
      console.warn('Error migrating saved opportunities to Supabase:', error.message);
    }
  }
  const mergedSavedOppIds = Array.from(new Set([...remote.savedOpportunityIds, ...local.savedOpportunityIds]));

  // Merge saved resource IDs
  const remoteResSet = new Set(remote.savedResourceIds);
  const missingResIds = Array.from(new Set(local.savedResourceIds)).filter((id) => id && !remoteResSet.has(id));
  if (missingResIds.length > 0) {
    const { error } = await client
      .from('saved_resources')
      .upsert(
        missingResIds.map((resource_id) => ({ user_id: userId, resource_id })),
        { onConflict: 'user_id,resource_id', ignoreDuplicates: true }
      );
    if (error) {
      console.warn('Error migrating saved resources to Supabase:', error.message);
    }
  }
  const mergedSavedResIds = Array.from(new Set([...remote.savedResourceIds, ...local.savedResourceIds]));

  // Merge custom opportunities
  const remoteCustomMap = new Map(remote.customOpportunities.map((o) => [o.id, o]));
  const missingCustomOpps = local.customOpportunities.filter((o) => o?.id && !remoteCustomMap.has(o.id));
  if (missingCustomOpps.length > 0) {
    const { error } = await client
      .from('custom_opportunities')
      .upsert(
        missingCustomOpps.map((opp) => customOpportunityToRow(userId, opp)),
        { onConflict: 'user_id,id' }
      );
    if (error) {
      console.warn('Error migrating custom opportunities to Supabase:', error.message);
    }
  }
  const mergedCustomOpps = Array.from(
    new Map([...remote.customOpportunities, ...local.customOpportunities].map((o) => [o.id, o])).values()
  );

  return {
    userId,
    profile: mergedProfile,
    language: mergedLanguage,
    savedOpportunityIds: mergedSavedOppIds,
    savedResourceIds: mergedSavedResIds,
    customOpportunities: mergedCustomOpps,
  };
}

/**
 * Syncs the visitor's profile to `public.profiles` using their anonymous auth ID.
 */
export async function syncProfileToDB(profileOrUserId: UserProfile | string, maybeProfile?: UserProfile): Promise<void> {
  const profile = typeof profileOrUserId === 'string' ? maybeProfile : profileOrUserId;
  if (!profile) return;

  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const { error } = await client
    .from('profiles')
    .upsert(profileToRow(userId, profile), { onConflict: 'id' });

  if (error) {
    console.warn('Error syncing profile to Supabase:', error.message);
    return;
  }
  ensuredProfileUserId = userId;
}

/**
 * Persists only the visitor's preferred language before onboarding completes.
 */
export async function syncLanguageToDB(language: AppLanguage): Promise<void> {
  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const { error } = await client
    .from('profiles')
    .upsert(
      { id: userId, language, updated_at: new Date().toISOString() },
      { onConflict: 'id' }
    );

  if (error) {
    console.warn('Error syncing language to Supabase:', error.message);
    return;
  }
  ensuredProfileUserId = userId;
}

/**
 * Backwards-compatible profile retrieval using the current anonymous user.
 */
export async function getProfileFromDB(_userId?: string): Promise<UserProfile | null> {
  const data = await fetchUserDataFromDB();
  return data?.profile ?? null;
}

export async function saveOpportunityBookmarkToDB(opportunityId: string): Promise<void> {
  if (!opportunityId) return;
  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const ready = await ensureProfileRowExists(client, userId);
  if (!ready) return;

  const { error } = await client
    .from('saved_opportunities')
    .upsert(
      { user_id: userId, opportunity_id: opportunityId },
      { onConflict: 'user_id,opportunity_id', ignoreDuplicates: true }
    );

  if (error) {
    console.warn('Error saving opportunity bookmark:', error.message);
  }
}

export async function removeOpportunityBookmarkFromDB(opportunityId: string): Promise<void> {
  if (!opportunityId) return;
  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const { error } = await client
    .from('saved_opportunities')
    .delete()
    .eq('user_id', userId)
    .eq('opportunity_id', opportunityId);

  if (error) {
    console.warn('Error removing opportunity bookmark:', error.message);
  }
}

export async function saveResourceBookmarkToDB(resourceId: string): Promise<void> {
  if (!resourceId) return;
  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const ready = await ensureProfileRowExists(client, userId);
  if (!ready) return;

  const { error } = await client
    .from('saved_resources')
    .upsert(
      { user_id: userId, resource_id: resourceId },
      { onConflict: 'user_id,resource_id', ignoreDuplicates: true }
    );

  if (error) {
    console.warn('Error saving resource bookmark:', error.message);
  }
}

export async function removeResourceBookmarkFromDB(resourceId: string): Promise<void> {
  if (!resourceId) return;
  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const { error } = await client
    .from('saved_resources')
    .delete()
    .eq('user_id', userId)
    .eq('resource_id', resourceId);

  if (error) {
    console.warn('Error removing resource bookmark:', error.message);
  }
}

/**
 * Saves one or more user-custom opportunities to `public.custom_opportunities` (linked to auth.uid()).
 */
export async function upsertCustomOpportunitiesToDB(opportunities: Opportunity[]): Promise<void> {
  if (!opportunities || opportunities.length === 0) return;
  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const ready = await ensureProfileRowExists(client, userId);
  if (!ready) return;

  const { error } = await client
    .from('custom_opportunities')
    .upsert(
      opportunities.map((opp) => customOpportunityToRow(userId, opp)),
      { onConflict: 'user_id,id' }
    );

  if (error) {
    console.warn('Error saving custom opportunities to Supabase:', error.message);
  }
}

export async function deleteCustomOpportunityFromDB(opportunityId: string): Promise<void> {
  if (!opportunityId) return;
  const auth = await ensureAnonymousUser();
  if (!auth) return;

  const { client, userId } = auth;
  const { error } = await client
    .from('custom_opportunities')
    .delete()
    .eq('user_id', userId)
    .eq('id', opportunityId);

  if (error) {
    console.warn('Error deleting custom opportunity from Supabase:', error.message);
  }
}

/**
 * Fetches ALL opportunities from Supabase table 'opportunities'.
 * Uses the server endpoint /api/opportunities first (so runtime Secrets work immediately),
 * then falls back to the browser client if configured.
 */
export async function fetchOpportunitiesFromDB(): Promise<Opportunity[]> {
  try {
    const res = await fetch('/api/opportunities');
    if (res.ok) {
      const payload = await res.json();
      if (payload?.configured) {
        return Array.isArray(payload.opportunities) ? (payload.opportunities as Opportunity[]) : [];
      }
    }
  } catch (err) {
    console.warn('Server /api/opportunities endpoint unavailable, checking browser client:', err);
  }

  const client = await getSupabaseClient();
  if (!client) {
    console.warn('Supabase is not configured (set SUPABASE_URL and SUPABASE_ANON_KEY in Settings > Secrets).');
    return [];
  }

  const pageSize = 1000;
  let from = 0;
  const allRows: Record<string, unknown>[] = [];

  while (true) {
    const { data, error } = await client
      .from('opportunities')
      .select('*')
      .range(from, from + pageSize - 1);

    if (error) {
      console.error('Error fetching opportunities from DB:', error);
      return allRows.map((row, idx) => normalizeRow(row, idx));
    }

    if (!data || data.length === 0) break;
    allRows.push(...(data as Record<string, unknown>[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return allRows.map((row, idx) => normalizeRow(row, idx));
}

/**
 * Saves a new custom opportunity to the current user's `public.custom_opportunities` table.
 */
export async function addOpportunityToDB(opportunity: Opportunity): Promise<boolean> {
  const auth = await ensureAnonymousUser();
  if (!auth) return false;

  const { client, userId } = auth;
  const ready = await ensureProfileRowExists(client, userId);
  if (!ready) return false;

  const { error } = await client
    .from('custom_opportunities')
    .upsert(customOpportunityToRow(userId, opportunity), { onConflict: 'user_id,id' });

  if (error) {
    console.error('Error saving custom opportunity to Supabase:', error);
    throw new Error(error.message || 'Failed saving to database table.');
  }
  return true;
}
