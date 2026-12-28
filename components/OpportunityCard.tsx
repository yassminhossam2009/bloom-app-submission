
import React from 'react';
import { Bookmark } from 'lucide-react';
import { AppLanguage, Opportunity } from '../types';
import { getTypeStyles } from '../constants';
import { translateOpportunityType, UI_TEXT } from '../i18n';

interface OpportunityCardProps {
  opportunity: Opportunity;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onClick: (opportunity: Opportunity) => void;
  index: number;
  darkMode?: boolean;
  language?: AppLanguage;
}

const stripHtmlPreview = (html: string): string => {
  if (!html) return '';
  if (!/<[a-z][\s\S]*>/i.test(html)) return html;
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
};

const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity,
  isBookmarked,
  onToggleBookmark,
  onClick,
  index,
  darkMode,
  language = 'en' as AppLanguage
}) => {
  const styles = getTypeStyles(opportunity.type);
  const t = UI_TEXT[language].card;
  const isRTL = language === 'ar';

  return (
    <div 
      className={`group ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-50'} rounded-[2.5rem] p-8 shadow-sm hover:shadow-2xl transition-all duration-500 border cursor-pointer flex flex-col h-full relative`}
      onClick={() => onClick(opportunity)}
    >
      <div className={`absolute top-6 ${isRTL ? 'right-6' : 'left-6'} w-8 h-8 rounded-full ${styles.bg} ${styles.text} flex items-center justify-center font-black text-xs z-20 shadow-sm transition-transform group-hover:scale-110`}>
        {index + 1}
      </div>

      <div className={`flex justify-between items-start mb-6 ${isRTL ? 'pr-10' : 'pl-10'} relative z-10`}>
        <div className="flex flex-wrap gap-2">
          <span className={`px-5 py-2 rounded-2xl text-[10px] font-black ${isRTL ? '' : 'uppercase tracking-widest'} ${styles.bg} ${styles.text}`}>
            {translateOpportunityType(opportunity.type, language)}
          </span>
          {opportunity.isScouted && (
            <span className={`px-5 py-2 rounded-2xl text-[10px] font-black ${isRTL ? '' : 'uppercase tracking-widest'} bg-amber-100 text-amber-600 border border-amber-200`}>
              {t.freshMatch}
            </span>
          )}
        </div>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(opportunity.id);
          }}
          aria-label={isBookmarked ? t.removeBookmark : t.saveBookmark}
          className={`p-3 rounded-2xl transition-all ${isBookmarked ? 'text-amber-500 bg-amber-50 dark:bg-amber-900/30 shadow-inner' : 'text-slate-300 hover:text-amber-500 dark:hover:text-amber-400'}`}
        >
          <Bookmark className={`h-5 w-5 ${isBookmarked ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
        </button>
      </div>

      <h3 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'} mb-2 leading-tight group-hover:text-violet-500 transition-colors`}>
        {opportunity.title}
      </h3>
      <p className={`text-sm font-bold text-slate-400 mb-6 ${isRTL ? '' : 'uppercase tracking-wider'}`}>{opportunity.organization}</p>
      
      <p className={`${darkMode ? 'text-slate-400' : 'text-slate-500'} text-sm leading-relaxed line-clamp-3 mb-8 flex-grow font-medium`}>
        {stripHtmlPreview(opportunity.summary)}
      </p>

      {opportunity.sourceUrl && (
        <a 
          href={opportunity.sourceUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`mb-6 flex items-center gap-2 text-[10px] font-black ${isRTL ? '' : 'uppercase'} text-sky-500 hover:underline`}
        >
          <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
          {opportunity.sourceTitle || t.officialWebsite}
        </a>
      )}

      <div className={`pt-6 border-t ${darkMode ? 'border-slate-700' : 'border-slate-50'} flex items-center justify-between gap-2 text-slate-400 text-[10px] font-black ${isRTL ? '' : 'uppercase tracking-widest'}`}>
        <span className="flex items-center gap-1.5 min-w-0 truncate">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
           <span className="truncate">{opportunity.deadline}</span>
        </span>
        <span className="flex items-center gap-1.5 min-w-0 truncate">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
           <span className="truncate">{opportunity.location}</span>
        </span>
      </div>
    </div>
  );
};

export default OpportunityCard;

