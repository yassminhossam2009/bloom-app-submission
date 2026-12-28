
import React, { useState, useEffect } from 'react';
import { Bookmark, ExternalLink } from 'lucide-react';
import { AppLanguage, Opportunity, UserProfile } from '../types';
import { getPersonalizedInsight, isMostlyArabic, translateOpportunityDetail } from '../services/geminiService';
import { translateInterest, translateOpportunityType, UI_TEXT } from '../i18n';

interface OpportunityModalProps {
  opportunity: Opportunity;
  rawOpportunity?: Opportunity;
  isFullArabicTranslated?: boolean;
  onFullTranslated?: (translated: Opportunity) => void;
  onClose: () => void;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  userProfile: UserProfile;
  language?: AppLanguage;
}

const OpportunityModal: React.FC<OpportunityModalProps> = ({ 
  opportunity, 
  rawOpportunity,
  isFullArabicTranslated = false,
  onFullTranslated,
  onClose, 
  isBookmarked,
  onToggleBookmark,
  userProfile,
  language = 'en' as AppLanguage
}) => {
  const [insight, setInsight] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [loadingFullTranslation, setLoadingFullTranslation] = useState(false);
  const darkMode = userProfile.darkMode;
  const t = UI_TEXT[language].modal;
  const isRTL = language === 'ar';

  useEffect(() => {
    if (userProfile.name) {
      setLoadingInsight(true);
      getPersonalizedInsight(userProfile, opportunity, language)
        .then(setInsight)
        .finally(() => setLoadingInsight(false));
    }
  }, [opportunity.id, userProfile, language]);

  // Translate full summary & eligibility lazily when the user opens a card in Arabic
  useEffect(() => {
    if (language !== 'ar') return;
    const sourceOpp = rawOpportunity || opportunity;
    if (isFullArabicTranslated || isMostlyArabic(sourceOpp.summary)) return;

    let cancelled = false;
    setLoadingFullTranslation(true);
    translateOpportunityDetail(sourceOpp)
      .then((translated) => {
        if (!cancelled && translated && onFullTranslated) {
          onFullTranslated(translated);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingFullTranslation(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [language, opportunity.id, rawOpportunity, isFullArabicTranslated, onFullTranslated]);

  const copyPitch = () => {
    const hobbies = (userProfile.interests && userProfile.interests.length > 0
      ? userProfile.interests
      : userProfile.hobbies || []
    )
      .map(h => translateInterest(h, language))
      .join(isRTL ? '، ' : ', ');
    const pitch = t.buildPitch(userProfile.name, opportunity.title, opportunity.organization, hobbies);
    navigator.clipboard.writeText(pitch);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper to determine if content is HTML
  const isHtml = (str: string) => /<[a-z][\s\S]*>/i.test(str);

  const modalBg = darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-100';
  const textColor = darkMode ? 'text-slate-100' : 'text-slate-800';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={onClose}></div>
      
      <div className={`${modalBg} w-full max-w-3xl rounded-[3rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in duration-300 border`}>
        <button 
          onClick={onClose}
          className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} p-2 rounded-full transition-colors z-20 cursor-pointer ${darkMode ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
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
            <div className={isRTL ? 'pl-10' : 'pr-10'}>
              <p className={`text-sky-600 font-black ${isRTL ? '' : 'tracking-widest uppercase'} text-[10px] mb-1`}>
                {translateOpportunityType(opportunity.type, language)}
              </p>
              <h2 className={`text-3xl font-black ${textColor} leading-tight mb-1`}>{opportunity.title}</h2>
              <p className="text-slate-500 font-bold">{opportunity.organization}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
            <div className={`${darkMode ? 'bg-slate-800' : 'bg-slate-50/80'} p-5 rounded-3xl flex items-center gap-4`}>
              <div className="text-slate-400 shrink-0"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
              <div className="min-w-0">
                <p className={`text-[10px] ${isRTL ? '' : 'uppercase'} font-bold text-slate-400`}>{t.timeframe}</p>
                <p className={`text-sm font-black truncate ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{opportunity.deadline}</p>
              </div>
            </div>
            <div className={`${darkMode ? 'bg-slate-800' : 'bg-slate-50/80'} p-5 rounded-3xl flex items-center gap-4`}>
              <div className="text-slate-400 shrink-0"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg></div>
              <div className="min-w-0">
                <p className={`text-[10px] ${isRTL ? '' : 'uppercase'} font-bold text-slate-400`}>{t.location}</p>
                <p className={`text-sm font-black truncate ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{opportunity.location}</p>
              </div>
            </div>
            <div className={`${darkMode ? 'bg-slate-800' : 'bg-slate-50/80'} p-5 rounded-3xl flex items-center gap-4`}>
              <div className="text-slate-400 shrink-0"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg></div>
              <div className="min-w-0">
                <p className={`text-[10px] ${isRTL ? '' : 'uppercase'} font-bold text-slate-400`}>{t.source}</p>
                <p className={`text-sm font-black truncate ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}>{opportunity.sourceTitle || t.webResult}</p>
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
                <h4 className={`text-xs font-black ${isRTL ? '' : 'uppercase tracking-widest'} mb-2 flex items-center gap-2`}>
                  <span className="w-2 h-2 bg-violet-500 rounded-full"></span> {t.bloomInsight}
                </h4>
                <p className="font-bold leading-relaxed">{insight}</p>
              </section>
            )}

            <section>
              <div className={`flex flex-wrap items-center justify-between gap-2 mb-6 pb-2 border-b ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                <h4 className={`text-xl font-black ${textColor}`}>
                  {t.detailedRequirements}
                </h4>
                {language === 'ar' && loadingFullTranslation && (
                  <span className={`text-xs font-bold px-3 py-1 rounded-full animate-pulse ${darkMode ? 'bg-emerald-950/40 text-emerald-300' : 'bg-emerald-50 text-emerald-700'}`}>
                    {t.translatingDetails}
                  </span>
                )}
              </div>
              <div className={`${darkMode ? 'text-slate-300' : 'text-slate-600'} leading-relaxed text-lg prose ${darkMode ? 'prose-invert' : ''} max-w-none`}>
                {isHtml(opportunity.summary) ? (
                  <div 
                    className={`remotive-description ${isRTL ? 'remotive-rtl' : ''}`}
                    dangerouslySetInnerHTML={{ __html: opportunity.summary }} 
                  />
                ) : (
                  <p className="whitespace-pre-line">{opportunity.summary}</p>
                )}
              </div>
            </section>

            <section className={`p-8 rounded-[2rem] ${darkMode ? 'bg-sky-900/10 border-sky-900/50' : 'bg-sky-50 border-sky-100'} border-2`}>
              <h4 className={`text-xl font-black ${darkMode ? 'text-sky-300' : 'text-sky-800'} mb-2 flex flex-wrap items-center justify-between gap-3`}>
                <span>{t.applicationTools}</span>
                <button 
                  onClick={copyPitch}
                  className={`text-xs px-4 py-2 rounded-xl transition-all cursor-pointer ${copied ? 'bg-emerald-500 text-white' : 'bg-white text-sky-600 shadow-sm hover:shadow-md font-black'} ${isRTL ? '' : 'uppercase'}`}
                >
                  {copied ? t.copiedPitch : t.copyPitch}
                </button>
              </h4>
              <p className={`text-xs text-slate-400 font-bold ${isRTL ? '' : 'uppercase tracking-widest'} mb-4`}>
                {t.eligibility}: {opportunity.eligibility}
              </p>
              <div className={`p-4 rounded-xl font-medium text-sm italic ${darkMode ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600 shadow-inner'}`}>
                {t.pitchPreview(userProfile.name, opportunity.title)}
              </div>
            </section>
          </div>
        </div>

        <div className={`p-6 sm:p-8 border-t flex items-center gap-4 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
          <button 
            onClick={() => onToggleBookmark(opportunity.id)} 
            aria-label={isBookmarked ? t.removeBookmark : t.saveBookmark}
            className={`p-5 rounded-3xl transition-all border cursor-pointer ${isBookmarked ? 'bg-amber-100 border-amber-300 text-amber-600 dark:bg-amber-950/40 dark:border-amber-700' : `${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} text-slate-400 hover:text-amber-500`}`}
          >
            <Bookmark className={`h-6 w-6 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
          </button>
          <a href={opportunity.link} target="_blank" rel="noopener noreferrer" className="flex-grow py-5 bg-violet-600 hover:bg-violet-700 text-white font-black text-lg rounded-[2rem] shadow-xl transition-all flex items-center justify-center gap-3">
            {t.openApplication}
            <ExternalLink className="h-5 w-5" />
          </a>
        </div>
      </div>
      <style>{`
        .remotive-description ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1rem; }
        .remotive-rtl ul { padding-left: 0; padding-right: 1.5rem; }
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

