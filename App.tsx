
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Sparkles, Bookmark, Search, BookOpen, Clock, ArrowRight, X, ExternalLink } from 'lucide-react';
import { UserProfile, Opportunity, OpportunityType } from './types';
import { getPersonalizedRecommendations, scoutOpportunities } from './services/geminiService';
import { fetchFindworkJobs, fetchRemotiveJobs } from './services/externalApiService';
import { fetchOpportunitiesFromDB, addOpportunityToDB } from './services/supabaseService';
import Header from './components/Header';
import OpportunityCard from './components/OpportunityCard';
import ProfileSection from './components/ProfileSection';
import OpportunityModal from './components/OpportunityModal';
import OnboardingFlow from './components/OnboardingFlow';
import ResourcesSection, { RESOURCES_LIST, ResourceItem } from './components/ResourcesSection';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'feed' | 'discover' | 'bookmarks' | 'resources' | 'profile'>('feed');
  const [allOpportunities, setAllOpportunities] = useState<Opportunity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isScouting, setIsScouting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<OpportunityType | 'All'>('All');
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [selectedResource, setSelectedResource] = useState<ResourceItem | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('bloom_profile');
    return saved ? JSON.parse(saved) : null;
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    const saved = localStorage.getItem('bloom_bookmarks');
    return saved ? JSON.parse(saved) : [];
  });

  const [bookmarkedResourceIds, setBookmarkedResourceIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('bloom_bookmarked_resources');
    return saved ? JSON.parse(saved) : [];
  });

  const [recommendedIds, setRecommendedIds] = useState<string[]>([]);
  const [recommendationReason, setRecommendationReason] = useState<string>('');

  const hasApiKey = process.env.API_KEY && process.env.API_KEY !== 'undefined' && process.env.API_KEY.length > 10;

  // Persist Profile
  useEffect(() => {
    if (profile) localStorage.setItem('bloom_profile', JSON.stringify(profile));
  }, [profile]);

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

  // Persist Bookmarks
  useEffect(() => {
    localStorage.setItem('bloom_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  // Persist Bookmarked Resources
  useEffect(() => {
    localStorage.setItem('bloom_bookmarked_resources', JSON.stringify(bookmarkedResourceIds));
  }, [bookmarkedResourceIds]);

  const toggleBookmarkResource = (id: string) => {
    setBookmarkedResourceIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  /**
   * Loads custom opportunities from LocalStorage and Supabase DB
   */
  const loadCustomAndDBOpportunities = useCallback(async () => {
    let customList: Opportunity[] = [];
    
    // 1. Fetch from LocalStorage
    const savedCustom = localStorage.getItem('bloom_custom_opportunities');
    if (savedCustom) {
      try {
        customList = JSON.parse(savedCustom);
      } catch (err) {
        console.error("Error parsing local custom opportunities:", err);
      }
    }

    // 2. Fetch from Supabase Table (if configured and populated)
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

  // Initial Load
  useEffect(() => {
    if (profile?.onboardingComplete) {
      loadCustomAndDBOpportunities().then(() => {
        syncExternalData(profile);
      });
    }
  }, [profile?.onboardingComplete, loadCustomAndDBOpportunities, syncExternalData]);

  // Recalculate AI recommendations whenever profile or opportunities change
  const refreshRecommendations = useCallback(async (currProfile: UserProfile, opps: Opportunity[]) => {
    if (opps.length === 0) return;
    try {
      const res = await getPersonalizedRecommendations(currProfile, opps);
      setRecommendedIds(res.recommendedIds);
      setRecommendationReason(res.explanation);
    } catch {
      setRecommendationReason("Curated matches based on your latest profile and interests.");
    }
  }, []);

  useEffect(() => {
    if (profile && allOpportunities.length > 0) {
      refreshRecommendations(profile, allOpportunities);
    }
  }, [allOpportunities, profile, refreshRecommendations]);

  /**
   * Manual Scout: "Discover fresh results"
   */
  const handleScoutNew = async () => {
    if (!profile) return;
    setIsScouting(true);
    setApiError(null);
    try {
      const aiItems = await scoutOpportunities(profile);
      if (aiItems.length > 0) {
        setAllOpportunities(prev => {
          const combined = [...aiItems, ...prev];
          return Array.from(new Map(combined.map(o => [o.id, o])).values());
        });
      } else {
        // If scout had no results, trigger external API sync
        await syncExternalData(profile);
      }
    } catch (err) {
      setApiError("Search is refreshing with best matches!");
      await syncExternalData(profile);
    } finally {
      setIsScouting(false);
    }
  };

  /**
   * Matched opportunities for "For You" screen:
   * strictly tailored to user's profile, interests, desired types, and qualifications
   */
  const forYouOpportunities = useMemo(() => {
    if (!profile) return allOpportunities;

    const userInterests = (profile.interests && profile.interests.length > 0) 
      ? profile.interests 
      : (profile.hobbies || []);
    const userTypes = profile.desiredTypes || [];
    const qualText = Array.isArray(profile.qualifications) 
      ? profile.qualifications.join(' ').toLowerCase() 
      : (profile.qualifications || '').toLowerCase();

    // Priority 1: Specifically recommended by Gemini
    const recommended = allOpportunities.filter(o => recommendedIds.includes(o.id));

    // Priority 2: Matches desired types or interests or qualifications keywords
    const otherMatches = allOpportunities.filter(o => {
      if (recommendedIds.includes(o.id)) return false;
      const typeMatch = userTypes.length === 0 || userTypes.includes(o.type);
      const interestMatch = userInterests.length === 0 || userInterests.some(i => 
        o.tags.some(t => t.toLowerCase().includes(i.toLowerCase())) ||
        o.title.toLowerCase().includes(i.toLowerCase()) ||
        o.summary.toLowerCase().includes(i.toLowerCase())
      );
      const qualMatch = qualText.length > 5 && qualText.split(/\W+/).filter(w => w.length > 3).some(kw => 
        o.title.toLowerCase().includes(kw) || o.summary.toLowerCase().includes(kw) || o.tags.some(t => t.toLowerCase().includes(kw))
      );

      return (typeMatch && interestMatch) || (typeMatch && qualMatch) || interestMatch;
    });

    const combined = [...recommended, ...otherMatches];
    // If user has specific filter criteria, show all matching; if empty, show all available
    return combined.length > 0 ? combined : allOpportunities;
  }, [allOpportunities, profile, recommendedIds]);

  /**
   * Filtered opportunities for "Discover" screen:
   * allows search across all opportunities by keyword, type, title, etc.
   */
  const discoverOpportunities = useMemo(() => {
    let list = allOpportunities;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(o => 
        o.title.toLowerCase().includes(q) || 
        o.organization.toLowerCase().includes(q) ||
        o.summary.toLowerCase().includes(q) ||
        o.tags.some(t => t.toLowerCase().includes(q)) ||
        o.location.toLowerCase().includes(q)
      );
    }
    if (filterType !== 'All') {
      list = list.filter(o => o.type === filterType);
    }
    return list;
  }, [allOpportunities, searchQuery, filterType]);

  /**
   * Saved opportunities for "Saved" screen
   */
  const savedOpportunities = useMemo(() => {
    return allOpportunities.filter(o => bookmarks.includes(o.id));
  }, [allOpportunities, bookmarks]);

  /**
   * Saved resources for "Saved" screen
   */
  const savedResources = useMemo(() => {
    return RESOURCES_LIST.filter(r => bookmarkedResourceIds.includes(r.id));
  }, [bookmarkedResourceIds]);

  if (!profile || !profile.onboardingComplete) {
    return <OnboardingFlow onComplete={setProfile} />;
  }

  const textColor = profile.darkMode ? 'text-white' : 'text-slate-900';

  return (
    <div className={`min-h-screen ${profile.darkMode ? 'bg-slate-900' : 'bg-[#fdfaf6]'} flex flex-col font-['Outfit'] transition-colors duration-500`}>
      {/* Top Banner Navigation Header (Visible across Phone, Tablet, Laptop) */}
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userName={profile.name} 
        darkMode={profile.darkMode} 
      />

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 md:px-8 py-8 md:py-12">
        {/* ==================== 1. FOR YOU SCREEN ==================== */}
        {activeTab === 'feed' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom duration-500">
            {/* Screen Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <h1 className={`text-4xl sm:text-5xl md:text-6xl font-black ${textColor} tracking-tight mb-2`}>
                  For You
                </h1>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
                  Matched opportunities according to your profile & interests
                </p>
              </div>

              {/* Action Button: Renamed to "Discover fresh results" (No Add Opportunity, No Search) */}
              <div>
                <button 
                  onClick={handleScoutNew}
                  disabled={isScouting}
                  className={`w-full sm:w-auto px-6 sm:px-8 py-4 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2.5 shadow-lg ${
                    isScouting
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed' 
                    : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-violet-500/25 hover:-translate-y-0.5 cursor-pointer'
                  }`}
                >
                  <Sparkles className={`h-4 w-4 ${isScouting ? 'animate-spin' : ''}`} />
                  <span>{isScouting ? 'Discovering...' : 'Discover fresh results'}</span>
                </button>
              </div>
            </div>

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
                <p className="mt-6 text-slate-400 font-bold uppercase tracking-widest text-xs animate-pulse">
                  Finding matched opportunities...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {forYouOpportunities.map((opp, i) => (
                  <OpportunityCard 
                    key={opp.id} 
                    opportunity={opp} 
                    isBookmarked={bookmarks.includes(opp.id)} 
                    onToggleBookmark={id => setBookmarks(b => b.includes(id) ? b.filter(x => x !== id) : [...b, id])} 
                    onClick={setSelectedOpp} 
                    index={i} 
                    darkMode={profile.darkMode} 
                  />
                ))}

                {forYouOpportunities.length === 0 && (
                  <div className="col-span-full text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2.5rem]">
                    <Sparkles className="h-10 w-10 text-violet-400 mx-auto mb-3" />
                    <h3 className={`text-lg font-bold ${textColor} mb-1`}>No specific matches found yet</h3>
                    <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto mb-6">
                      Click "Discover fresh results" above or refine your interests and qualifications in your Profile.
                    </p>
                    <button
                      onClick={handleScoutNew}
                      className="px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl text-xs font-bold transition-colors"
                    >
                      Discover fresh results
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== 2. DISCOVER SCREEN ==================== */}
        {activeTab === 'discover' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom duration-500">
            {/* Screen Header */}
            <div>
              <h1 className={`text-4xl sm:text-5xl md:text-6xl font-black ${textColor} tracking-tight mb-2`}>
                Discover
              </h1>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
                Search and explore all verified opportunities worldwide
              </p>
            </div>

            {/* ONLY Search Function (No Discover fresh ai results button) */}
            <div className="space-y-4">
              <div className="relative w-full">
                <input 
                  type="text" 
                  placeholder="Search opportunities by title, field, company, keyword, or city..." 
                  className={`pl-14 pr-6 py-4 sm:py-5 ${profile.darkMode ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'} border-2 rounded-2xl w-full shadow-sm outline-none font-semibold text-sm sm:text-base focus:border-violet-500 transition-all`} 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                />
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <Search className="h-5 w-5" />
                </div>
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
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
                      onClick={() => setFilterType(type as any)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-violet-600 text-white shadow-sm'
                          : `${profile.darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Results Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {discoverOpportunities.map((opp, i) => (
                <OpportunityCard 
                  key={opp.id} 
                  opportunity={opp} 
                  isBookmarked={bookmarks.includes(opp.id)} 
                  onToggleBookmark={id => setBookmarks(b => b.includes(id) ? b.filter(x => x !== id) : [...b, id])} 
                  onClick={setSelectedOpp} 
                  index={i} 
                  darkMode={profile.darkMode} 
                />
              ))}

              {discoverOpportunities.length === 0 && (
                <div className="col-span-full text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2.5rem]">
                  <Search className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                  <h3 className={`text-lg font-bold ${textColor} mb-1`}>No opportunities found</h3>
                  <p className="text-slate-400 text-xs font-medium max-w-sm mx-auto">
                    Try searching for different keywords, clear your query, or switch filters.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== 3. SAVED SCREEN ==================== */}
        {activeTab === 'bookmarks' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom duration-500">
            {/* Screen Header with Simple Bookmark Icon */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Bookmark className="w-8 h-8 sm:w-10 sm:h-10 text-amber-500 fill-amber-500 shrink-0" />
                <h1 className={`text-4xl sm:text-5xl md:text-6xl font-black ${textColor} tracking-tight`}>
                  Saved
                </h1>
              </div>
              <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
                All your saved opportunities and bookmarked resource guides
              </p>
            </div>

            {/* Section 1: Saved Opportunities */}
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
                <h2 className={`text-xl sm:text-2xl font-black ${textColor}`}>
                  Saved Opportunities ({savedOpportunities.length})
                </h2>
              </div>

              {savedOpportunities.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {savedOpportunities.map((opp, i) => (
                    <OpportunityCard 
                      key={opp.id} 
                      opportunity={opp} 
                      isBookmarked={true} 
                      onToggleBookmark={id => setBookmarks(b => b.filter(x => x !== id))} 
                      onClick={setSelectedOpp} 
                      index={i} 
                      darkMode={profile.darkMode} 
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
                  <Bookmark className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <p className="text-slate-400 font-medium text-xs sm:text-sm">
                    No opportunities saved yet. Tap the bookmark icon on any opportunity card to save it here.
                  </p>
                </div>
              )}
            </div>

            {/* Section 2: Saved Resources */}
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
                <h2 className={`text-xl sm:text-2xl font-black ${textColor}`}>
                  Saved Guides & Resources ({savedResources.length})
                </h2>
              </div>

              {savedResources.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {savedResources.map((res) => (
                    <div 
                      key={res.id}
                      onClick={() => setSelectedResource(res)}
                      className={`${profile.darkMode ? 'bg-slate-800/90 border-slate-700' : 'bg-white border-slate-100'} p-7 rounded-3xl border shadow-sm hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${res.badgeBg} ${res.badgeText}`}>
                            {res.category}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmarkResource(res.id);
                            }}
                            className="p-2 text-amber-500 hover:text-slate-400 transition-colors"
                            aria-label="Remove saved resource"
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
                        <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {res.readTime} read</span>
                        <span className="text-violet-500 flex items-center gap-1">Read Guide <ArrowRight className="w-3.5 h-3.5" /></span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
                  <BookOpen className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                  <p className="text-slate-400 font-medium text-xs sm:text-sm">
                    No guides saved yet. Browse the "Resources" tab and click the bookmark button on any guide to save it here.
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
          />
        )}

        {/* ==================== 5. PROFILE SCREEN ==================== */}
        {activeTab === 'profile' && (
          <ProfileSection 
            profile={profile} 
            darkMode={profile.darkMode} 
            onSave={(updatedProfile) => {
              setProfile(updatedProfile);
              localStorage.setItem('bloom_profile', JSON.stringify(updatedProfile));
              // Trigger refreshed matching with the updated qualifications & interests
              refreshRecommendations(updatedProfile, allOpportunities);
              // Switch to "For You" page to see immediate updated recommendations
              setActiveTab('feed');
            }} 
          />
        )}
      </main>

      {/* Opportunity Detail Modal */}
      {selectedOpp && (
        <OpportunityModal 
          opportunity={selectedOpp} 
          onClose={() => setSelectedOpp(null)} 
          isBookmarked={bookmarks.includes(selectedOpp.id)} 
          onToggleBookmark={id => setBookmarks(b => b.includes(id) ? b.filter(x => x !== id) : [...b, id])} 
          userProfile={profile} 
        />
      )}

      {/* Resource Guide Reader Modal (Available from Saved screen) */}
      {selectedResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setSelectedResource(null)}
          />
          <div className={`${profile.darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-900'} w-full max-w-2xl rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[88vh] border p-6 sm:p-10 animate-in fade-in zoom-in duration-200 z-10`}>
            <div className="flex items-center justify-between mb-6">
              <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${selectedResource.badgeBg} ${selectedResource.badgeText}`}>
                {selectedResource.category} • {selectedResource.readTime}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleBookmarkResource(selectedResource.id)}
                  className={`p-2.5 rounded-2xl border transition-all ${
                    bookmarkedResourceIds.includes(selectedResource.id)
                    ? 'bg-amber-100 text-amber-600 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700'
                    : 'text-slate-400 hover:text-amber-500 border-slate-200 dark:border-slate-700'
                  }`}
                  aria-label="Save to bookmarks"
                >
                  <Bookmark className={`h-5 w-5 ${bookmarkedResourceIds.includes(selectedResource.id) ? 'fill-amber-500 text-amber-500' : ''}`} />
                </button>
                <button 
                  onClick={() => setSelectedResource(null)}
                  className={`p-2.5 rounded-2xl ${profile.darkMode ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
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

            <div className="overflow-y-auto space-y-6 pr-2">
              <div className={`p-5 rounded-2xl ${profile.darkMode ? 'bg-slate-800/80' : 'bg-slate-50'} border ${profile.darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                <h4 className="text-xs font-black uppercase tracking-wider text-violet-500 mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> Core Methodology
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
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
                  Pro Tips For Success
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
                onClick={() => setSelectedResource(null)}
                className="px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-2xl text-sm transition-all"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
