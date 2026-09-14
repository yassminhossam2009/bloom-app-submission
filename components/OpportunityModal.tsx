
import React, { useState, useEffect } from 'react';
import { Opportunity, UserProfile } from '../types';
import { getPersonalizedInsight } from '../services/geminiService';

interface OpportunityModalProps {
  opportunity: Opportunity;
  onClose: () => void;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  userProfile: UserProfile;
}

const OpportunityModal: React.FC<OpportunityModalProps> = ({ 
  opportunity, 
  onClose, 
  isBookmarked,
  onToggleBookmark,
  userProfile
}) => {
  const [insight, setInsight] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const darkMode = userProfile.darkMode;

  useEffect(() => {
    if (userProfile.name && process.env.API_KEY) {
      setLoadingInsight(true);
      getPersonalizedInsight(userProfile, opportunity)
        .then(setInsight)
        .finally(() => setLoadingInsight(false));
    }
  }, [opportunity, userProfile]);

  const copyPitch = () => {
    const pitch = `Hi! I'm ${userProfile.name}. I'm very interested in the ${opportunity.title} role at ${opportunity.organization}. My background in ${userProfile.hobbies.join(', ')} makes me a great fit for your goals. Looking forward to hearing from you!`;
    navigator.clipboard.writeText(pitch);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper to determine if content is HTML
  const isHtml = (str: string) => /<[a-z][\s\S]*>/i.test(str);

  const modalBg = darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-100';
  const textColor = darkMode ? 'text-slate-100' : 'text-slate-800';
  const subTextColor = darkMode ? 'text-slate-400' : 'text-slate-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={onClose}></div>
      
      <div className={`${modalBg} w-full max-w-3xl rounded-[3rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in duration-300 border`}>
        <button 
          onClick={onClose}
          className={`absolute top-6 right-6 p-2 rounded-full transition-colors z-20 ${darkMode ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l18 18" /></svg>
        </button>

        <div className="p-8 md:p-12 overflow-y-auto custom-scrollbar">
          <div className="flex items-center gap-6 mb-8">
            <div className={`${darkMode ? 'bg-sky-900/40' : 'bg-sky-50'} p-5 rounded-[2.5rem] shrink-0 shadow-sm`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sky-600 font-black tracking-widest uppercase text-[10px] mb-1">{opportunity.type}</p>
              <h2 className={`text-3xl font-black ${textColor} leading-tight mb-1`}>{opportunity.title}</h2>
              <p className="text-slate-500 font-bold">{opportunity.organization}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
            <div className={`${darkMode ? 'bg-slate-800' : 'bg-slate-50/80'} p-5 rounded-3xl flex items-center gap-4`}>
              <div className="text-slate-400"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Timeframe</p>
                <p className={`text-sm font-black ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{opportunity.deadline}</p>
              </div>
            </div>
            <div className={`${darkMode ? 'bg-slate-800' : 'bg-slate-50/80'} p-5 rounded-3xl flex items-center gap-4`}>
              <div className="text-slate-400"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg></div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Location</p>
                <p className={`text-sm font-black ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{opportunity.location}</p>
              </div>
            </div>
            <div className={`${darkMode ? 'bg-slate-800' : 'bg-slate-50/80'} p-5 rounded-3xl flex items-center gap-4`}>
              <div className="text-slate-400"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg></div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Source</p>
                <p className={`text-sm font-black ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{opportunity.sourceTitle || 'Web Result'}</p>
              </div>
            </div>
          </div>

          <div className="space-y-10">
            {loadingInsight ? (
              <div className="animate-pulse space-y-2">
                <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                <div className="h-4 bg-slate-100 rounded w-3/4"></div>
              </div>
            ) : insight && (
              <section className={`p-6 rounded-3xl border ${darkMode ? 'bg-violet-900/10 border-violet-900/50 text-violet-300' : 'bg-violet-50 border-violet-100 text-violet-700'}`}>
                <h4 className="text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 bg-violet-500 rounded-full"></span> Bloom Insight
                </h4>
                <p className="font-bold leading-relaxed">{insight}</p>
              </section>
            )}

            <section>
              <h4 className={`text-xl font-black ${textColor} mb-6 pb-2 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>Detailed Requirements</h4>
              <div className={`${darkMode ? 'text-slate-300' : 'text-slate-600'} leading-relaxed text-lg prose ${darkMode ? 'prose-invert' : ''} max-w-none`}>
                {isHtml(opportunity.summary) ? (
                  <div 
                    className="remotive-description" 
                    dangerouslySetInnerHTML={{ __html: opportunity.summary }} 
                  />
                ) : (
                  <p>{opportunity.summary}</p>
                )}
              </div>
            </section>

            <section className={`p-8 rounded-[2rem] ${darkMode ? 'bg-sky-900/10 border-sky-900/50' : 'bg-sky-50 border-sky-100'} border-2`}>
              <h4 className={`text-xl font-black ${darkMode ? 'text-sky-300' : 'text-sky-800'} mb-2 flex items-center justify-between`}>
                Application Tools
                <button 
                  onClick={copyPitch}
                  className={`text-xs px-4 py-2 rounded-xl transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-white text-sky-600 shadow-sm hover:shadow-md font-black uppercase'}`}
                >
                  {copied ? 'Copied Pitch!' : 'Copy Quick Pitch'}
                </button>
              </h4>
              <p className="text-xs text-slate-400 font-bold uppercase mb-4 tracking-widest">Eligibility: {opportunity.eligibility}</p>
              <div className={`p-4 rounded-xl font-medium text-sm italic ${darkMode ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600 shadow-inner'}`}>
                "Hi! I'm {userProfile.name}. I'm very interested in the {opportunity.title} role..."
              </div>
            </section>
          </div>
        </div>

        <div className={`p-8 border-t flex items-center gap-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
          <button 
            onClick={() => onToggleBookmark(opportunity.id)} 
            className={`p-5 rounded-3xl transition-all border ${isBookmarked ? 'bg-pink-100 border-pink-200 text-pink-600 shadow-inner' : `${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} text-slate-300`}`}
          >
            <svg className="h-6 w-6" fill={isBookmarked ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364" /></svg>
          </button>
          <a href={opportunity.link} target="_blank" rel="noopener noreferrer" className="flex-grow py-5 bg-sky-500 hover:bg-sky-600 text-white font-black text-lg rounded-[2rem] shadow-xl transition-all flex items-center justify-center gap-3">
            Open Official Application
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
          </a>
        </div>
      </div>
      <style>{`
        .remotive-description ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1rem; }
        .remotive-description p { margin-bottom: 1rem; }
        .remotive-description strong { font-weight: 800; color: inherit; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default OpportunityModal;
