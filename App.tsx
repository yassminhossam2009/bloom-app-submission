
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { UserProfile, Opportunity, OpportunityType } from './types';
import { getPersonalizedRecommendations, scoutOpportunities } from './services/geminiService';
import { fetchFindworkJobs, fetchRemotiveJobs } from './services/externalApiService';
import { fetchOpportunitiesFromDB, addOpportunityToDB } from './services/supabaseService';
import Header from './components/Header';
import OpportunityCard from './components/OpportunityCard';
import ProfileSection from './components/ProfileSection';
import OpportunityModal from './components/OpportunityModal';
import OnboardingFlow from './components/OnboardingFlow';
import SettingsSection from './components/SettingsSection';
import ResourcesSection from './components/ResourcesSection';
import AddOpportunityModal from './components/AddOpportunityModal';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'feed' | 'discover' | 'bookmarks' | 'profile' | 'settings' | 'resources'>('feed');
  const [allOpportunities, setAllOpportunities] = useState<Opportunity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isScouting, setIsScouting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<OpportunityType | 'All'>('All');
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('bloom_profile');
    return saved ? JSON.parse(saved) : null;
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    const saved = localStorage.getItem('bloom_bookmarks');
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
   * Saves a newly created custom opportunity locally and remotely (if possible)
   */
  const handleAddCustomOpportunity = async (newOpp: Opportunity) => {
    // 1. Try to save to Supabase DB remotely if credentials are live
    try {
      await addOpportunityToDB(newOpp);
    } catch (err) {
      console.warn("Could not save to remote Supabase, falling back to local storage.", err);
    }

    // 2. Save locally so it is guaranteed to persist even without a database setup
    const savedCustom = localStorage.getItem('bloom_custom_opportunities');
    const customList: Opportunity[] = savedCustom ? JSON.parse(savedCustom) : [];
    const updatedList = [newOpp, ...customList];
    localStorage.setItem('bloom_custom_opportunities', JSON.stringify(updatedList));

    // 3. Immediately inject it into the active list so the user sees it in their feed right away!
    setAllOpportunities(prev => {
      const combined = [newOpp, ...prev];
      return Array.from(new Map(combined.map(o => [o.id, o])).values());
    });
  };

  /**
   * Syncs data from external APIs (Remotive, Findwork)
   */
  const syncExternalData = useCallback(async (userProfile: UserProfile) => {
    setIsLoading(true);
    setApiError(null);
    try {
      // Use profile hobbies for targeted search, fallback to internship
      const searchTerms = userProfile.hobbies.length > 0 ? userProfile.hobbies : ['internship'];
      const term = searchTerms[0];

      // Fetch from both in parallel for speed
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

      // Check if both were blocked by CORS (common in local dev without proxy)
      const corsBlocked = [findwork, remotive].every(r => r.status === 'rejected' && (r.reason as Error).message === 'CORS_BLOCK');
      if (corsBlocked) {
        setApiError("Browser security is blocking direct API access. Please use the 'Find Web Results' button to use our AI proxy scout instead.");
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

  // Get AI recommendations whenever data changes
  useEffect(() => {
    if (profile && allOpportunities.length > 0 && hasApiKey) {
      getPersonalizedRecommendations(profile, allOpportunities).then(res => {
        setRecommendedIds(res.recommendedIds);
        setRecommendationReason(res.explanation);
      }).catch(() => {
        setRecommendationReason("I've analyzed the live feeds for matches!");
      });
    }
  }, [allOpportunities, profile, hasApiKey]);

  /**
   * Manual AI Scouting (Fallback for CORS or niche results)
   */
  const handleScoutNew = async () => {
    if (!profile || !hasApiKey) return;
    setIsScouting(true);
    try {
      const aiItems = await scoutOpportunities(profile);
      if (aiItems.length > 0) {
        setAllOpportunities(prev => {
          const combined = [...aiItems, ...prev];
          return Array.from(new Map(combined.map(o => [o.id, o])).values());
        });
      }
    } catch (err) {
      setApiError("Niche search failed. Try broader interests!");
    } finally {
      setIsScouting(false);
    }
  };

  const filteredOpportunities = useMemo(() => {
    let list = allOpportunities;
    
    if (activeTab === 'feed') {
      // Priority: AI Recommended -> Profile Match -> Latest
      const recommended = list.filter(o => recommendedIds.includes(o.id));
      if (recommended.length > 0) return recommended;
      
      // Fallback: Filter by profile preferences
      return list.filter(o => profile?.desiredTypes.includes(o.type));
    } else if (activeTab === 'bookmarks') {
      list = allOpportunities.filter(o => bookmarks.includes(o.id));
    }

    if (searchQuery) {
      list = list.filter(o => 
        o.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        o.organization.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    if (filterType !== 'All') list = list.filter(o => o.type === filterType);
    
    return list;
  }, [activeTab, recommendedIds, bookmarks, searchQuery, filterType, profile, allOpportunities]);

  if (!profile || !profile.onboardingComplete) {
    return <OnboardingFlow onComplete={setProfile} />;
  }

  const textColor = profile.darkMode ? 'text-slate-100' : 'text-slate-800';

  return (
    <div className={`min-h-screen ${profile.darkMode ? 'bg-slate-900' : 'bg-[#fdfaf6]'} flex flex-col pb-24 md:pb-0 font-['Outfit'] transition-colors duration-500`}>
      <Header activeTab={activeTab === 'settings' || activeTab === 'resources' ? 'profile' : activeTab as any} setActiveTab={setActiveTab as any} userName={profile.name} darkMode={profile.darkMode} />

      <main className="flex-grow max-w-7xl mx-auto w-full px-6 py-12">
        {activeTab === 'profile' ? (
          <ProfileSection profile={profile} darkMode={profile.darkMode} onSave={p => { setProfile(p); setActiveTab('feed'); }} />
        ) : activeTab === 'settings' ? (
          <SettingsSection profile={profile} onUpdate={setProfile} onReset={() => { localStorage.clear(); window.location.reload(); }} />
        ) : activeTab === 'resources' ? (
          <ResourcesSection darkMode={profile.darkMode} />
        ) : (
          <>
            <div className="mb-12 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div>
                  <h1 className={`text-6xl font-black ${textColor} tracking-tighter mb-2`}>
                    {activeTab === 'feed' ? 'For You' : activeTab === 'discover' ? 'Explore' : 'Saved'}
                  </h1>
                  <p className="text-slate-400 font-black text-xs uppercase tracking-[0.3em] ml-1">
                    {activeTab === 'feed' ? 'Real-time matches' : activeTab === 'discover' ? 'Live Global Feed' : 'Your Picks'}
                  </p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                  <button 
                    onClick={() => setIsAddModalOpen(true)}
                    className={`px-8 py-5 rounded-[2.5rem] font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-lg ${
                      profile.darkMode 
                      ? 'bg-slate-800 text-violet-400 hover:bg-slate-700 hover:text-white border border-violet-500/30' 
                      : 'bg-violet-50 hover:bg-violet-100 text-violet-600 border border-violet-100'
                    }`}
                  >
                    <Plus className="h-4 w-4" /> Add Opportunity
                  </button>
                  <button 
                    onClick={handleScoutNew}
                    disabled={isScouting || !hasApiKey}
                    className={`px-8 py-5 rounded-[2.5rem] font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-lg ${
                      isScouting || !hasApiKey
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                      : 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white hover:shadow-violet-200 hover:-translate-y-1'
                    }`}
                  >
                    {isScouting ? 'AI Scanning...' : 'Discover Fresh AI Results'}
                  </button>
                  <div className="relative group w-full md:w-[350px]">
                    <input 
                      type="text" 
                      placeholder="Search roles..." 
                      className={`pl-16 pr-8 py-5 ${profile.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-50'} border-2 rounded-[2.5rem] w-full shadow-sm outline-none font-bold transition-all`} 
                      value={searchQuery} 
                      onChange={(e) => setSearchQuery(e.target.value)} 
                    />
                    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                  </div>
                </div>
              </div>

              {apiError && (
                <div className={`p-6 rounded-[2rem] border-2 border-dashed ${profile.darkMode ? 'bg-sky-900/10 border-sky-900/50 text-sky-300' : 'bg-sky-50 border-sky-100 text-sky-600'} flex items-center gap-4`}>
                  <svg className="h-6 w-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <p className="text-sm font-bold">{apiError}</p>
                </div>
              )}

              {activeTab === 'feed' && recommendationReason && (
                <div className={`${profile.darkMode ? 'bg-slate-800 border-emerald-900/50' : 'bg-white border-emerald-50'} border-2 p-8 rounded-[3rem] flex items-center gap-6 shadow-xl`}>
                  <div className="bg-emerald-500 p-4 rounded-2xl text-white shrink-0">
                    <svg className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" /></svg>
                  </div>
                  <p className={`${profile.darkMode ? 'text-slate-300' : 'text-slate-600'} font-bold`}>{recommendationReason}</p>
                </div>
              )}
            </div>

            {isLoading && allOpportunities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-40">
                <div className="animate-spin rounded-full h-24 w-24 border-t-4 border-violet-500"></div>
                <p className="mt-8 text-slate-400 font-black uppercase tracking-widest animate-pulse">Syncing APIs...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                {filteredOpportunities.map((opp, i) => (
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
                {filteredOpportunities.length === 0 && (
                  <div className="col-span-full text-center py-20 border-2 border-dashed border-slate-200 rounded-[3rem]">
                    <p className="text-slate-400 font-bold">No results found for these preferences.</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {selectedOpp && <OpportunityModal opportunity={selectedOpp} onClose={() => setSelectedOpp(null)} isBookmarked={bookmarks.includes(selectedOpp.id)} onToggleBookmark={id => setBookmarks(b => b.includes(id) ? b.filter(x => x !== id) : [...b, id])} userProfile={profile} />}
      {isAddModalOpen && <AddOpportunityModal onClose={() => setIsAddModalOpen(false)} onSave={handleAddCustomOpportunity} darkMode={profile.darkMode} />}
    </div>
  );
};

export default App;
