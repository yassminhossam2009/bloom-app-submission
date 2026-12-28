
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Sparkles, Bookmark, Search, BookOpen, Clock, ArrowRight, ArrowLeft, X, Languages } from 'lucide-react';
import { AppLanguage, UserProfile, Opportunity, OpportunityType } from './types';
import {
  getPersonalizedRecommendations,
  scoutOpportunities,
  translateOpportunitiesPreview,
  getArabicOpportunityCache,
  getArabicDetailTranslatedIds,
  isMostlyArabic
} from './services/geminiService';
import { fetchFindworkJobs, fetchRemotiveJobs } from './services/externalApiService';
import {
  fetchOpportunitiesFromDB,
  syncAndMigrateUserData,
  syncProfileToDB,
  syncLanguageToDB,
  saveOpportunityBookmarkToDB,
  removeOpportunityBookmarkFromDB,
  saveResourceBookmarkToDB,
  removeResourceBookmarkFromDB,
  upsertCustomOpportunitiesToDB,
} from './services/supabaseService';
import {
  UI_TEXT,
  translateOpportunityType,
  getLocalizedResource,
  localizeOpportunityFallback
} from './i18n';
import LanguageSelector from './components/LanguageSelector';
import Header from './components/Header';
import OpportunityCard from './components/OpportunityCard';
import ProfileSection from './components/ProfileSection';
import OpportunityModal from './components/OpportunityModal';
import OnboardingFlow from './components/OnboardingFlow';
import ResourcesSection, { RESOURCES_LIST } from './components/ResourcesSection';

const LANG_STORAGE_KEY = 'bloom_language';

const App: React.FC = () => {
  const isFreshSession = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('new') === '1';
    } catch {
      return false;
    }
  }, []);

  const [language, setLanguage] = useState<AppLanguage | null>(() => {
    if (isFreshSession) return null;
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
    return null;
  });

  const [activeTab, setActiveTab] = useState<'feed' | 'discover' | 'bookmarks' | 'resources' | 'profile'>('feed');
  const [allOpportunities, setAllOpportunities] = useState<Opportunity[]>([]);
  const [arabicOppMap, setArabicOppMap] = useState<Record<string, Opportunity>>(() => getArabicOpportunityCache());
  const [fullArabicIds, setFullArabicIds] = useState<Set<string>>(() => getArabicDetailTranslatedIds());
  const [isTranslatingOpps, setIsTranslatingOpps] = useState(false);
  const [translationRetryTick, setTranslationRetryTick] = useState(0);
  const attemptedTranslationIdsRef = useRef<Set<string>>(new Set());
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isScouting, setIsScouting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<OpportunityType | 'All'>('All');
  const [feedLimit, setFeedLimit] = useState(24);
  const [discoverLimit, setDiscoverLimit] = useState(24);
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    if (isFreshSession) return null;
    const saved = localStorage.getItem('bloom_profile');
    return saved ? JSON.parse(saved) : null;
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    if (isFreshSession) return [];
    const saved = localStorage.getItem('bloom_bookmarks');
    return saved ? JSON.parse(saved) : [];
  });

  const [bookmarkedResourceIds, setBookmarkedResourceIds] = useState<string[]>(() => {
    if (isFreshSession) return [];
    const saved = localStorage.getItem('bloom_bookmarked_resources');
    return saved ? JSON.parse(saved) : [];
  });

  const [recommendedIds, setRecommendedIds] = useState<string[]>([]);
  const [recommendationReason, setRecommendationReason] = useState<string>('');
  const [customOpportunities, setCustomOpportunities] = useState<Opportunity[]>(() => {
    if (isFreshSession) return [];
    try {
      const saved = localStorage.getItem('bloom_custom_opportunities');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const hasSyncedUserRef = useRef(false);

  const activeLang: AppLanguage = language || 'en';
  const t = UI_TEXT[activeLang];
  const isRTL = activeLang === 'ar';

  const handleSelectLanguage = useCallback((lang: AppLanguage) => {
    setLanguage(lang);
    if (!isFreshSession) {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
    if (profile) {
      const updated: UserProfile = { ...profile, language: lang };
      setProfile(updated);
      if (!isFreshSession) {
        void syncProfileToDB(updated);
      }
    } else if (!isFreshSession) {
      void syncLanguageToDB(lang);
    }
    setApiError(null);
  }, [profile, isFreshSession]);

  const handleToggleLanguage = useCallback(() => {
    const next: AppLanguage = activeLang === 'en' ? 'ar' : 'en';
    handleSelectLanguage(next);
  }, [activeLang, handleSelectLanguage]);

  // Apply RTL/LTR direction, HTML lang attribute, and document title
  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language === 'ar' ? 'ar' : 'en';
    document.title = language === 'ar' ? 'فرص بلوم' : 'Bloom Opportunities';
  }, [language]);

  // Persist Profile to localStorage cache
  useEffect(() => {
    if (!isFreshSession && profile) localStorage.setItem('bloom_profile', JSON.stringify(profile));
  }, [profile, isFreshSession]);

  // Handle Dark Mode
  useEffect(() => {
    if (profile?.darkMode) {
      document.documentElement.classList.add('dark');
      document.body.style.backgroundColor = '#0f172a';
    } else {
      document.documentElement.classList.remove('dark');
      document.body.style.backgroundColor = '#fdfaf6';
    }
  }, [profile?.darkMode]);

  // Persist Bookmarks to localStorage cache
  useEffect(() => {
    if (!isFreshSession) localStorage.setItem('bloom_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks, isFreshSession]);

  // Persist Bookmarked Resources to localStorage cache
  useEffect(() => {
    if (!isFreshSession) localStorage.setItem('bloom_bookmarked_resources', JSON.stringify(bookmarkedResourceIds));
  }, [bookmarkedResourceIds, isFreshSession]);

  // Persist Custom Opportunities to localStorage cache
  useEffect(() => {
    if (!isFreshSession) localStorage.setItem('bloom_custom_opportunities', JSON.stringify(customOpportunities));
  }, [customOpportunities, isFreshSession]);

  // Automatically authenticate anonymously with Supabase & migrate any existing localStorage data once on startup
  useEffect(() => {
    if (isFreshSession || hasSyncedUserRef.current) return;
    hasSyncedUserRef.current = true;

    const readJson = <T,>(key: string, fallback: T): T => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
      } catch {
        return fallback;
      }
    };

    const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
    const localLang: AppLanguage | null = savedLang === 'en' || savedLang === 'ar' ? savedLang : null;

    void syncAndMigrateUserData({
      profile: readJson<UserProfile | null>('bloom_profile', null),
      language: localLang,
      savedOpportunityIds: readJson<string[]>('bloom_bookmarks', []),
      savedResourceIds: readJson<string[]>('bloom_bookmarked_resources', []),
      customOpportunities: readJson<Opportunity[]>('bloom_custom_opportunities', []),
    }).then((merged) => {
      if (!merged) return;

      if (merged.language) {
        setLanguage(merged.language);
        localStorage.setItem(LANG_STORAGE_KEY, merged.language);
      }
      if (merged.profile) {
        setProfile(merged.profile);
        localStorage.setItem('bloom_profile', JSON.stringify(merged.profile));
      }
      setBookmarks(merged.savedOpportunityIds);
      localStorage.setItem('bloom_bookmarks', JSON.stringify(merged.savedOpportunityIds));

      setBookmarkedResourceIds(merged.savedResourceIds);
      localStorage.setItem('bloom_bookmarked_resources', JSON.stringify(merged.savedResourceIds));

      if (merged.customOpportunities.length > 0) {
        setCustomOpportunities(merged.customOpportunities);
        localStorage.setItem('bloom_custom_opportunities', JSON.stringify(merged.customOpportunities));
        setAllOpportunities((prev) => {
          const combined = [...merged.customOpportunities, ...prev];
          return Array.from(new Map(combined.map((o) => [o.id, o])).values());
        });
      }
    });
  }, []);

  const toggleBookmarkOpportunity = useCallback((id: string) => {
    const exists = bookmarks.includes(id);
    if (exists) {
      setBookmarks((prev) => prev.filter((x) => x !== id));
      if (!isFreshSession) void removeOpportunityBookmarkFromDB(id);
    } else {
      setBookmarks((prev) => (prev.includes(id) ? prev : [...prev, id]));
      if (!isFreshSession) void saveOpportunityBookmarkToDB(id);
    }
  }, [bookmarks, isFreshSession]);

  const toggleBookmarkResource = useCallback((id: string) => {
    const exists = bookmarkedResourceIds.includes(id);
    if (exists) {
      setBookmarkedResourceIds((prev) => prev.filter((x) => x !== id));
      if (!isFreshSession) void removeResourceBookmarkFromDB(id);
    } else {
      setBookmarkedResourceIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      if (!isFreshSession) void saveResourceBookmarkToDB(id);
    }
  }, [bookmarkedResourceIds, isFreshSession]);

  /**
   * Loads custom opportunities from LocalStorage and Supabase DB
   */
  const loadCustomAndDBOpportunities = useCallback(async () => {
    let customList: Opportunity[] = [];
    
    const savedCustom = isFreshSession ? null : localStorage.getItem('bloom_custom_opportunities');
    if (savedCustom) {
      try {
        customList = JSON.parse(savedCustom);
      } catch (err) {
        console.error("Error parsing local custom opportunities:", err);
      }
    }

    try {
      const dbOpps = await fetchOpportunitiesFromDB();
      if (dbOpps && dbOpps.length > 0) {
        const combined = [...dbOpps, ...customList];
        customList = Array.from(new Map(combined.map(o => [o.id, o])).values());
      }
    } catch (err) {
      console.warn("Supabase load not configured or table has not been initialized yet.", err);
    }

    if (customList.length > 0) {
      setAllOpportunities(prev => {
        const combined = [...customList, ...prev];
        return Array.from(new Map(combined.map(o => [o.id, o])).values());
      });
    }
  }, []);

  /**
   * Syncs data from external APIs (Remotive, Findwork)
   */
  const syncExternalData = useCallback(async (userProfile: UserProfile) => {
    setIsLoading(true);
    setApiError(null);
    try {
      const searchTerms = (userProfile.interests && userProfile.interests.length > 0) 
        ? userProfile.interests 
        : (userProfile.hobbies.length > 0 ? userProfile.hobbies : ['internship']);
      const term = searchTerms[0] || 'internship';

      const [findwork, remotive] = await Promise.allSettled([
        fetchFindworkJobs(term),
        fetchRemotiveJobs(term)
      ]);

      const freshResults: Opportunity[] = [];
      if (findwork.status === 'fulfilled') freshResults.push(...findwork.value);
      if (remotive.status === 'fulfilled') freshResults.push(...remotive.value);

      if (freshResults.length > 0) {
        setAllOpportunities(prev => {
          const combined = [...freshResults, ...prev];
          const unique = Array.from(new Map(combined.map(o => [o.id, o])).values());
          return unique;
        });
      }
    } catch (err) {
      console.error("Sync error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial Load (only after user has chosen a language and finished onboarding)
  useEffect(() => {
    if (language && profile?.onboardingComplete) {
      loadCustomAndDBOpportunities().then(() => {
        syncExternalData(profile);
      });
    }
  }, [language, profile?.onboardingComplete, loadCustomAndDBOpportunities, syncExternalData]);

  // (Arabic translation runs dynamically for the currently visible slice below to support large Supabase datasets)

  // Reset Discover pagination whenever search or filter changes
  useEffect(() => {
    setDiscoverLimit(24);
  }, [searchQuery, filterType]);

  // Recalculate AI recommendations whenever profile, language, or opportunities change
  const refreshRecommendations = useCallback(async (currProfile: UserProfile, opps: Opportunity[], lang: AppLanguage) => {
    if (opps.length === 0) return;
    try {
      const res = await getPersonalizedRecommendations(currProfile, opps, lang);
      setRecommendedIds(res.recommendedIds);
      setRecommendationReason(res.explanation);
    } catch {
      setRecommendationReason(UI_TEXT[lang].forYou.fallbackReason);
    }
  }, []);

  useEffect(() => {
    if (language && profile && allOpportunities.length > 0) {
      refreshRecommendations(profile, allOpportunities, language);
    }
  }, [allOpportunities, profile, language, refreshRecommendations]);

  /**
   * Manual Scout: "Discover fresh results" / "اكتشف نتائج جديدة"
   */
  const handleScoutNew = async () => {
    if (!profile) return;
    setIsScouting(true);
    setApiError(null);
    try {
      const aiItems = await scoutOpportunities(profile, activeLang);
      if (aiItems.length > 0) {
        if (activeLang === 'ar') {
          setArabicOppMap(prev => {
            const next = { ...prev };
            aiItems.forEach(item => {
              if (isMostlyArabic(item.title)) {
                next[item.id] = item;
              }
            });
            return next;
          });
        }
        setCustomOpportunities(prev => {
          const combined = [...aiItems, ...prev];
          return Array.from(new Map(combined.map(o => [o.id, o])).values());
        });
        if (!isFreshSession) void upsertCustomOpportunitiesToDB(aiItems);
        setAllOpportunities(prev => {
          const combined = [...aiItems, ...prev];
          return Array.from(new Map(combined.map(o => [o.id, o])).values());
        });
      } else {
        await syncExternalData(profile);
      }
    } catch {
      setApiError(t.forYou.refreshNotice);
      await syncExternalData(profile);
    } finally {
      setIsScouting(false);
    }
  };

  /**
   * Localized opportunities array:
   * - In English: returns original items
   * - In Arabic: returns AI-translated Arabic items (or metadata fallback while translating)
   */
  const displayOpportunities = useMemo(() => {
    if (activeLang === 'en') return allOpportunities;
    return allOpportunities.map((opp) => {
      if (arabicOppMap[opp.id]) return arabicOppMap[opp.id];
      if (isMostlyArabic(opp.title)) return opp;
      return localizeOpportunityFallback(opp);
    });
  }, [allOpportunities, activeLang, arabicOppMap]);

  const rawById = useMemo(() => {
    return new Map(allOpportunities.map(o => [o.id, o]));
  }, [allOpportunities]);

  /**
   * Matched opportunities for "For You" screen
   */
  const forYouOpportunities = useMemo(() => {
    if (!profile) return displayOpportunities;

    const userInterests = (profile.interests && profile.interests.length > 0) 
      ? profile.interests 
      : (profile.hobbies || []);
    const userTypes = profile.desiredTypes || [];
    const qualText = Array.isArray(profile.qualifications) 
      ? profile.qualifications.join(' ').toLowerCase() 
      : (profile.qualifications || '').toLowerCase();

    const recommended = displayOpportunities.filter(o => recommendedIds.includes(o.id));

    const otherMatches = displayOpportunities.filter(o => {
      if (recommendedIds.includes(o.id)) return false;
      const raw = rawById.get(o.id) || o;
      const typeMatch = userTypes.length === 0 || userTypes.includes(raw.type);
      const interestMatch = userInterests.length === 0 || userInterests.some(i => {
        const q = i.toLowerCase();
        return (
          raw.tags.some(tag => tag.toLowerCase().includes(q)) ||
          raw.title.toLowerCase().includes(q) ||
          raw.summary.toLowerCase().includes(q) ||
          o.tags.some(tag => tag.toLowerCase().includes(q)) ||
          o.title.toLowerCase().includes(q) ||
          o.summary.toLowerCase().includes(q)
        );
      });
      const qualMatch = qualText.length > 3 && qualText.split(/[\s,.;:!؟،]+/).filter(w => w.length > 2).some(kw =>
        raw.title.toLowerCase().includes(kw) ||
        raw.summary.toLowerCase().includes(kw) ||
        raw.tags.some(tag => tag.toLowerCase().includes(kw)) ||
        o.title.toLowerCase().includes(kw) ||
        o.summary.toLowerCase().includes(kw) ||
        o.tags.some(tag => tag.toLowerCase().includes(kw))
      );

      return (typeMatch && interestMatch) || (typeMatch && qualMatch) || interestMatch;
    });

    const combined = [...recommended, ...otherMatches];
    return combined.length > 0 ? combined : displayOpportunities;
  }, [displayOpportunities, rawById, profile, recommendedIds]);

  /**
   * Filtered opportunities for "Discover" screen (searches both localized Arabic and original English text)
   */
  const discoverOpportunities = useMemo(() => {
    let list = displayOpportunities;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(o => {
        const raw = rawById.get(o.id);
        const matchesLocalized =
          o.title.toLowerCase().includes(q) ||
          o.organization.toLowerCase().includes(q) ||
          o.summary.toLowerCase().includes(q) ||
          o.tags.some(tag => tag.toLowerCase().includes(q)) ||
          o.location.toLowerCase().includes(q);
        const matchesRaw = raw
          ? (
              raw.title.toLowerCase().includes(q) ||
              raw.organization.toLowerCase().includes(q) ||
              raw.summary.toLowerCase().includes(q) ||
              raw.tags.some(tag => tag.toLowerCase().includes(q)) ||
              raw.location.toLowerCase().includes(q)
            )
          : false;
        return matchesLocalized || matchesRaw;
      });
    }
    if (filterType !== 'All') {
      list = list.filter(o => o.type === filterType);
    }
    return list;
  }, [displayOpportunities, rawById, searchQuery, filterType]);

  /**
   * Saved opportunities for "Saved" screen
   */
  const savedOpportunities = useMemo(() => {
    return displayOpportunities.filter(o => bookmarks.includes(o.id));
  }, [displayOpportunities, bookmarks]);

  /**
   * Saved resources for "Saved" screen (localized)
   */
  const savedResources = useMemo(() => {
    return RESOURCES_LIST
      .filter(r => bookmarkedResourceIds.includes(r.id))
      .map(r => getLocalizedResource(r, activeLang));
  }, [bookmarkedResourceIds, activeLang]);

  const visibleForYouOpportunities = useMemo(
    () => forYouOpportunities.slice(0, feedLimit),
    [forYouOpportunities, feedLimit]
  );

  const visibleDiscoverOpportunities = useMemo(
    () => discoverOpportunities.slice(0, discoverLimit),
    [discoverOpportunities, discoverLimit]
  );

  // Fast preview translation for visible cards (title + 1-line summary only).
  // Full summary & eligibility translate lazily when the user clicks a card to open it.
  useEffect(() => {
    if (language !== 'ar') return;

    const targetList = activeTab === 'discover'
      ? visibleDiscoverOpportunities
      : activeTab === 'bookmarks'
      ? savedOpportunities
      : visibleForYouOpportunities;

    const pending = targetList
      .map(opp => rawById.get(opp.id) || opp)
      .filter(
        (opp) =>
          !arabicOppMap[opp.id] &&
          !isMostlyArabic(opp.title) &&
          !attemptedTranslationIdsRef.current.has(opp.id)
      );

    if (pending.length === 0) return;

    pending.forEach((o) => attemptedTranslationIdsRef.current.add(o.id));
    setIsTranslatingOpps(true);

    translateOpportunitiesPreview(pending, (freshChunk) => {
      setArabicOppMap(prev => ({ ...prev, ...freshChunk }));
    })
      .then((result) => {
        if (result.rateLimited) {
          // Release failed IDs so they can retry automatically once Gemini cooldown finishes
          const succeededSet = new Set(result.succeededIds);
          pending.forEach((o) => {
            if (!succeededSet.has(o.id)) {
              attemptedTranslationIdsRef.current.delete(o.id);
            }
          });
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            setTranslationRetryTick((n) => n + 1);
          }, 18_000);
        }
      })
      .finally(() => {
        setIsTranslatingOpps(false);
      });
  }, [
    language,
    activeTab,
    visibleForYouOpportunities,
    visibleDiscoverOpportunities,
    savedOpportunities,
    rawById,
    arabicOppMap,
    translationRetryTick
  ]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const handleFullOppTranslated = useCallback((translated: Opportunity) => {
    setArabicOppMap((prev) => ({ ...prev, [translated.id]: translated }));
    setFullArabicIds((prev) => {
      if (prev.has(translated.id)) return prev;
      const next = new Set(prev);
      next.add(translated.id);
      return next;
    });
  }, []);

  const selectedOpp = useMemo(() => {
    if (!selectedOppId) return null;
    return displayOpportunities.find(o => o.id === selectedOppId) || null;
  }, [selectedOppId, displayOpportunities]);

  const selectedRawOpp = useMemo(() => {
    if (!selectedOppId) return undefined;
    return rawById.get(selectedOppId);
  }, [selectedOppId, rawById]);

  const selectedResource = useMemo(() => {
    if (!selectedResourceId) return null;
    const found = RESOURCES_LIST.find(r => r.id === selectedResourceId);
    return found ? getLocalizedResource(found, activeLang) : null;
  }, [selectedResourceId, activeLang]);

  // Step 1: First-time language selection screen (English or Arabic)
  if (!language) {
    return <LanguageSelector onSelect={handleSelectLanguage} />;
  }

  // Step 2: Onboarding flow in the selected language
  if (!profile || !profile.onboardingComplete) {
    return (
      <OnboardingFlow
        language={language}
        onChangeLanguage={() => setLanguage(null)}
        onComplete={(completedProfile) => {
          const withLang: UserProfile = { ...completedProfile, language };
          setProfile(withLang);
          if (!isFreshSession) {
            localStorage.setItem('bloom_profile', JSON.stringify(withLang));
            void syncProfileToDB(withLang);
          }
        }}
      />
    );
  }

  const textColor = profile.darkMode ? 'text-white' : 'text-slate-900';

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`min-h-screen ${profile.darkMode ? 'bg-slate-900' : 'bg-[#fdfaf6]'} flex flex-col transition-colors duration-500`}
    >
      {/* Top Banner Navigation Header */}
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userName={profile.name} 
        darkMode={profile.darkMode}
        language={language}
        onToggleLanguage={handleToggleLanguage}
      />

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 py-8 md:py-12">
        {/* ==================== 1. FOR YOU SCREEN ==================== */}
        {activeTab === 'feed' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom duration-500">
            {/* Screen Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <h1 className={`text-4xl sm:text-5xl md:text-6xl font-black ${textColor} tracking-tight mb-2`}>
                  {t.forYou.title}
                </h1>
                <p className={`text-slate-400 font-bold ${isRTL ? '' : 'uppercase tracking-widest'} text-xs`}>
                  {t.forYou.subtitle}
                </p>
              </div>

              <div className="flex flex-col sm:items-end gap-2">
                <button 
                  onClick={handleScoutNew}
                  disabled={isScouting}
                  className={`w-full sm:w-auto px-6 sm:px-8 py-4 rounded-2xl font-black text-xs sm:text-sm ${isRTL ? '' : 'uppercase tracking-wider'} transition-all flex items-center justify-center gap-2.5 shadow-lg ${
                    isScouting
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-violet-500/25 hover:-translate-y-0.5 cursor-pointer'
                  }`}
                >
                  <Sparkles className={`h-4 w-4 ${isScouting ? 'animate-spin' : ''}`} />
                  <span>{isScouting ? t.forYou.refreshingBtn : t.forYou.refreshBtn}</span>
                </button>
              </div>
            </div>

            {/* Subtle Arabic translation progress indicator when translating fresh opportunities */}
            {language === 'ar' && isTranslatingOpps && (
              <div className={`${profile.darkMode ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'} border px-5 py-3 rounded-2xl flex items-center gap-3 text-xs font-bold`}>
                <Languages className="h-4 w-4 animate-pulse shrink-0" />
                <span>{t.forYou.translatingBadge}</span>
              </div>
            )}

            {/* AI Recommendation Explanation Banner */}
            {recommendationReason && (
              <div className={`${profile.darkMode ? 'bg-slate-800/90 border-violet-900/40 text-slate-200' : 'bg-white border-violet-100 text-slate-700'} border p-5 sm:p-6 rounded-3xl flex items-center gap-4 shadow-sm`}>
                <div className="bg-violet-600 p-3 rounded-2xl text-white shrink-0 shadow-md">
                  <Sparkles className="h-5 w-5" />
                </div>
                <p className="text-xs sm:text-sm font-semibold leading-relaxed">
                  {recommendationReason}
                </p>
              </div>
            )}

            {apiError && (
              <div className={`p-4 rounded-2xl border ${profile.darkMode ? 'bg-sky-950/20 border-sky-900 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-700'} text-xs font-bold`}>
                {apiError}
              </div>
            )}

            {/* Opportunities Feed Grid */}
            {isLoading && allOpportunities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-violet-600"></div>
                <p className={`mt-6 text-slate-400 font-bold ${isRTL ? '' : 'uppercase tracking-widest'} text-xs animate-pulse`}>
                  {t.forYou.loadingText}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {visibleForYouOpportunities.map((opp, i) => (
                    <OpportunityCard 
                      key={opp.id} 
                      opportunity={opp} 
                      isBookmarked={bookmarks.includes(opp.id)} 
                      onToggleBookmark={toggleBookmarkOpportunity} 
                      onClick={o => setSelectedOppId(o.id)} 
                      index={i} 
                      darkMode={profile.darkMode}
                      language={language}
                    />
                  ))}

                  {forYouOpportunities.length === 0 && (
                    <div className="col-span-full text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2.5rem]">
                      <Sparkles className="h-10 w-10 text-violet-400 mx-auto mb-3" />
                      <h3 className={`text-lg font-bold ${textColor} mb-1`}>{t.forYou.emptyTitle}</h3>
                      <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto mb-6">
                        {t.forYou.emptyDesc}
                      </p>
                      <button
                        onClick={handleScoutNew}
                        className="px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        {t.forYou.refreshBtn}
                      </button>
                    </div>
                  )}
                </div>

                {forYouOpportunities.length > 0 && (
                  <div className="flex flex-col items-center gap-3 pt-4">
                    <p className="text-xs font-bold text-slate-400">
                      {t.forYou.showingCount(visibleForYouOpportunities.length, forYouOpportunities.length)}
                    </p>
                    {visibleForYouOpportunities.length < forYouOpportunities.length && (
                      <button
                        onClick={() => setFeedLimit(prev => prev + 24)}
                        className={`px-8 py-3.5 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
                          profile.darkMode
                            ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-violet-400 hover:text-violet-600'
                        }`}
                      >
                        {t.forYou.showMore(forYouOpportunities.length - visibleForYouOpportunities.length)}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ==================== 2. DISCOVER SCREEN ==================== */}
        {activeTab === 'discover' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom duration-500">
            {/* Screen Header */}
            <div>
              <h1 className={`text-4xl sm:text-5xl md:text-6xl font-black ${textColor} tracking-tight mb-2`}>
                {t.discover.title}
              </h1>
              <p className={`text-slate-400 font-bold ${isRTL ? '' : 'uppercase tracking-widest'} text-xs`}>
                {t.discover.subtitle}
              </p>
            </div>

            {language === 'ar' && isTranslatingOpps && (
              <div className={`${profile.darkMode ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'} border px-5 py-3 rounded-2xl flex items-center gap-3 text-xs font-bold`}>
                <Languages className="h-4 w-4 animate-pulse shrink-0" />
                <span>{t.forYou.translatingBadge}</span>
              </div>
            )}

            {/* Search Bar & Filters */}
            <div className="space-y-4">
              <div className="relative w-full">
                <input 
                  type="text" 
                  placeholder={t.discover.searchPlaceholder}
                  className={`${isRTL ? 'pr-14 pl-10' : 'pl-14 pr-10'} py-4 sm:py-5 ${profile.darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'} border-2 rounded-2xl w-full shadow-sm outline-none font-semibold text-sm sm:text-base focus:border-violet-500 transition-all`} 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                />
                <div className={`absolute ${isRTL ? 'right-5' : 'left-5'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none`}>
                  <Search className="h-5 w-5" />
                </div>
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className={`absolute ${isRTL ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Quick Type Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {(['All', ...Object.values(OpportunityType)] as const).map((type) => {
                  const isActive = filterType === type;
                  return (
                    <button
                      key={type}
                      onClick={() => setFilterType(type as OpportunityType | 'All')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-violet-600 text-white shadow-sm'
                          : `${profile.darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`
                      }`}
                    >
                      {translateOpportunityType(type, language)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Results Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {visibleDiscoverOpportunities.map((opp, i) => (
                <OpportunityCard 
                  key={opp.id} 
                  opportunity={opp} 
                  isBookmarked={bookmarks.includes(opp.id)} 
                  onToggleBookmark={toggleBookmarkOpportunity} 
                  onClick={o => setSelectedOppId(o.id)} 
                  index={i} 
                  darkMode={profile.darkMode}
                  language={language}
                />
              ))}

              {discoverOpportunities.length === 0 && (
                <div className="col-span-full text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2.5rem]">
                  <Search className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                  <h3 className={`text-lg font-bold ${textColor} mb-1`}>{t.discover.emptyTitle}</h3>
                  <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto">
                    {t.discover.emptyDesc}
                  </p>
                </div>
              )}
            </div>

            {discoverOpportunities.length > 0 && (
              <div className="flex flex-col items-center gap-3 pt-4">
                <p className="text-xs font-bold text-slate-400">
                  {t.discover.showingCount(visibleDiscoverOpportunities.length, discoverOpportunities.length)}
                </p>
                {visibleDiscoverOpportunities.length < discoverOpportunities.length && (
                  <button
                    onClick={() => setDiscoverLimit(prev => prev + 24)}
                    className={`px-8 py-3.5 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
                      profile.darkMode
                        ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-violet-400 hover:text-violet-600'
                    }`}
                  >
                    {t.discover.showMore(discoverOpportunities.length - visibleDiscoverOpportunities.length)}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== 3. SAVED SCREEN ==================== */}
        {activeTab === 'bookmarks' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom duration-500">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Bookmark className="w-8 h-8 sm:w-10 sm:h-10 text-amber-500 fill-amber-500 shrink-0" />
                <h1 className={`text-4xl sm:text-5xl md:text-6xl font-black ${textColor} tracking-tight`}>
                  {t.saved.title}
                </h1>
              </div>
              <p className={`text-slate-400 font-bold ${isRTL ? '' : 'uppercase tracking-widest'} text-xs`}>
                {t.saved.subtitle}
              </p>
            </div>

            {/* Section 1: Saved Opportunities */}
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
                <h2 className={`text-xl sm:text-2xl font-black ${textColor}`}>
                  {t.saved.oppsHeading} ({savedOpportunities.length})
                </h2>
              </div>

              {savedOpportunities.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {savedOpportunities.map((opp, i) => (
                    <OpportunityCard 
                      key={opp.id} 
                      opportunity={opp} 
                      isBookmarked={true} 
                      onToggleBookmark={toggleBookmarkOpportunity} 
                      onClick={o => setSelectedOppId(o.id)} 
                      index={i} 
                      darkMode={profile.darkMode}
                      language={language}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
                  <Bookmark className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <p className="text-slate-400 font-medium text-xs sm:text-sm">
                    {t.saved.oppsEmpty}
                  </p>
                </div>
              )}
            </div>

            {/* Section 2: Saved Resources */}
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
                <h2 className={`text-xl sm:text-2xl font-black ${textColor}`}>
                  {t.saved.resourcesHeading} ({savedResources.length})
                </h2>
              </div>

              {savedResources.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {savedResources.map((res) => (
                    <div 
                      key={res.id}
                      onClick={() => setSelectedResourceId(res.id)}
                      className={`${profile.darkMode ? 'bg-slate-800/90 border-slate-700' : 'bg-white border-slate-100'} p-7 rounded-3xl border shadow-sm hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black ${isRTL ? '' : 'uppercase tracking-widest'} ${res.badgeBg} ${res.badgeText}`}>
                            {res.category}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmarkResource(res.id);
                            }}
                            className="p-2 text-amber-500 hover:text-slate-400 transition-colors cursor-pointer"
                            aria-label={t.saved.removeSavedResource}
                          >
                            <Bookmark className="h-5 w-5 fill-amber-500 text-amber-500" />
                          </button>
                        </div>
                        <h3 className={`text-xl font-black ${profile.darkMode ? 'text-white' : 'text-slate-800'} mb-2 group-hover:text-violet-500 transition-colors`}>
                          {res.title}
                        </h3>
                        <p className={`text-xs font-medium ${profile.darkMode ? 'text-slate-300' : 'text-slate-500'} line-clamp-2 mb-4`}>
                          {res.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs font-bold text-slate-400 pt-3 border-t dark:border-slate-700">
                        <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {res.readTime} {t.saved.readSuffix}</span>
                        <span className="text-violet-500 flex items-center gap-1">
                          {t.saved.readGuide} {isRTL ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
                  <BookOpen className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <p className="text-slate-400 font-medium text-xs sm:text-sm">
                    {t.saved.resourcesEmpty}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== 4. RESOURCES SCREEN ==================== */}
        {activeTab === 'resources' && (
          <ResourcesSection 
            darkMode={profile.darkMode} 
            bookmarkedResourceIds={bookmarkedResourceIds}
            onToggleBookmarkResource={toggleBookmarkResource}
            language={language}
          />
        )}

        {/* ==================== 5. PROFILE SCREEN ==================== */}
        {activeTab === 'profile' && (
          <ProfileSection 
            profile={profile} 
            darkMode={profile.darkMode}
            language={language}
            onLanguageChange={handleSelectLanguage}
            onSave={(updatedProfile) => {
              setProfile(updatedProfile);
              if (!isFreshSession) {
                localStorage.setItem('bloom_profile', JSON.stringify(updatedProfile));
                void syncProfileToDB(updatedProfile);
              }
              refreshRecommendations(updatedProfile, allOpportunities, language);
              setActiveTab('feed');
            }} 
          />
        )}
      </main>

      {/* Opportunity Detail Modal */}
      {selectedOpp && (
        <OpportunityModal 
          opportunity={selectedOpp}
          rawOpportunity={selectedRawOpp}
          isFullArabicTranslated={fullArabicIds.has(selectedOpp.id)}
          onFullTranslated={handleFullOppTranslated}
          onClose={() => setSelectedOppId(null)} 
          isBookmarked={bookmarks.includes(selectedOpp.id)} 
          onToggleBookmark={toggleBookmarkOpportunity} 
          userProfile={profile}
          language={language}
        />
      )}

      {/* Resource Guide Reader Modal (Available from Saved screen) */}
      {selectedResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir={isRTL ? 'rtl' : 'ltr'}>
          <div 
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setSelectedResourceId(null)}
          />
          <div className={`${profile.darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-900'} w-full max-w-2xl rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[88vh] border p-6 sm:p-10 animate-in fade-in zoom-in duration-200 z-10`}>
            <div className="flex items-center justify-between mb-6">
              <span className={`px-4 py-1.5 rounded-full text-[10px] font-black ${isRTL ? '' : 'uppercase tracking-widest'} ${selectedResource.badgeBg} ${selectedResource.badgeText}`}>
                {selectedResource.category} • {selectedResource.readTime}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleBookmarkResource(selectedResource.id)}
                  className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                    bookmarkedResourceIds.includes(selectedResource.id)
                    ? 'bg-amber-100 text-amber-600 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700'
                    : 'text-slate-400 hover:text-amber-500 border-slate-200 dark:border-slate-700'
                  }`}
                  aria-label={t.resources.saveToBookmarks}
                >
                  <Bookmark className={`h-5 w-5 ${bookmarkedResourceIds.includes(selectedResource.id) ? 'fill-amber-500 text-amber-500' : ''}`} />
                </button>
                <button 
                  onClick={() => setSelectedResourceId(null)}
                  className={`p-2.5 rounded-2xl cursor-pointer ${profile.darkMode ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black mb-4 leading-tight">
              {selectedResource.title}
            </h2>
            <p className={`text-sm sm:text-base font-medium mb-6 ${profile.darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              {selectedResource.description}
            </p>

            <div className={`overflow-y-auto space-y-6 ${isRTL ? 'pl-2' : 'pr-2'}`}>
              <div className={`p-5 rounded-2xl ${profile.darkMode ? 'bg-slate-800/80' : 'bg-slate-50'} border ${profile.darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                <h4 className={`text-xs font-black ${isRTL ? '' : 'uppercase tracking-wider'} text-violet-500 mb-3 flex items-center gap-2`}>
                  <Sparkles className="w-4 h-4" /> {t.resources.coreMethodology}
                </h4>
                <ul className="space-y-2.5 text-sm font-medium">
                  {selectedResource.fullContent.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-2 shrink-0" />
                      <span className={profile.darkMode ? 'text-slate-200' : 'text-slate-700'}>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`p-5 rounded-2xl ${profile.darkMode ? 'bg-emerald-950/20 border-emerald-900/50' : 'bg-emerald-50/70 border-emerald-100'} border`}>
                <h4 className={`text-xs font-black ${isRTL ? '' : 'uppercase tracking-wider'} text-emerald-600 dark:text-emerald-400 mb-3`}>
                  {t.resources.proTips}
                </h4>
                <ul className="space-y-2 text-sm font-medium">
                  {selectedResource.keyTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-emerald-800 dark:text-emerald-300">
                      <span>✓</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-6 mt-4 border-t flex justify-end">
              <button
                onClick={() => setSelectedResourceId(null)}
                className="px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-2xl text-sm transition-all cursor-pointer"
              >
                {t.resources.closeGuide}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
