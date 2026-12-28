
import React, { useState } from 'react';
import { Bookmark, Clock, ArrowRight, ArrowLeft, X, Sparkles, BookOpen } from 'lucide-react';
import { AppLanguage } from '../types';
import { getLocalizedResource, UI_TEXT } from '../i18n';

export interface ResourceItem {
  id: string;
  title: string;
  category: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  readTime: string;
  description: string;
  fullContent: string[];
  keyTips: string[];
}

export const RESOURCES_LIST: ResourceItem[] = [
  { 
    id: 'res-cv',
    title: "Writing a Killer CV for Internships & Scholarships", 
    category: "Career", 
    color: "emerald",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/40",
    badgeText: "text-emerald-600 dark:text-emerald-400",
    readTime: "5 min",
    description: "Learn how to format, structure, and quantify your achievements to stand out to global recruiters.",
    fullContent: [
      "Keep it strictly to one page for early career and academic applications.",
      "Use the X-Y-Z formula: Accomplished [X], as measured by [Y], by doing [Z].",
      "Tailor your keywords directly from the opportunity or job description.",
      "Highlight leadership roles, independent coding projects, research, and hackathons."
    ],
    keyTips: [
      "Quantify results with real numbers and metrics.",
      "Export as a clean PDF without fancy graphics that break ATS systems.",
      "Double-check spelling and grammar before hitting submit."
    ]
  },
  { 
    id: 'res-scholarships',
    title: "How to Win Competitive International Scholarships", 
    category: "Education", 
    color: "violet",
    badgeBg: "bg-violet-50 dark:bg-violet-950/40",
    badgeText: "text-violet-600 dark:text-violet-400",
    readTime: "8 min",
    description: "The definitive guide to writing personal essays, securing strong recommendation letters, and acing interviews.",
    fullContent: [
      "Start preparing 6 to 9 months before scholarship deadlines open.",
      "Identify the specific scholarship mission: what type of change-makers are they seeking?",
      "Craft a personal narrative that connects your past experiences with your future vision.",
      "Ask mentors for recommendations early and provide them with a concise brag-sheet."
    ],
    keyTips: [
      "Never submit a generic personal statement.",
      "Focus on impact: what will you do for your community?",
      "Demonstrate resilience in the face of setbacks."
    ]
  },
  { 
    id: 'res-branding',
    title: "Personal Branding 101 for Young Innovators", 
    category: "Growth", 
    color: "rose",
    badgeBg: "bg-rose-50 dark:bg-rose-950/40",
    badgeText: "text-rose-600 dark:text-rose-400",
    readTime: "4 min",
    description: "Build an authentic online presence on LinkedIn and GitHub that attracts high-value opportunities.",
    fullContent: [
      "Write a clear headline stating what you do, who you help, and what you are curious about.",
      "Document your learning journey publicly: share lessons from side projects and books.",
      "Keep your GitHub pinned repositories well-documented with live demo links and clean READMEs."
    ],
    keyTips: [
      "Consistency beats perfection: share once or twice a week.",
      "Engage genuinely with peers and creators in your domain.",
      "Add a professional, friendly profile picture and banner."
    ]
  },
  { 
    id: 'res-interview',
    title: "Mastering Behavioral & Technical Interviews", 
    category: "Career", 
    color: "amber",
    badgeBg: "bg-amber-50 dark:bg-amber-950/40",
    badgeText: "text-amber-600 dark:text-amber-400",
    readTime: "6 min",
    description: "How to use the STAR method to answer challenging behavioral questions with poise and confidence.",
    fullContent: [
      "Structure every behavioral answer using STAR: Situation, Task, Action, Result.",
      "Prepare 4-5 versatile stories covering conflict resolution, technical hurdles, and leadership.",
      "Always ask 2-3 thoughtful questions at the end to show genuine curiosity."
    ],
    keyTips: [
      "Speak 70% about your actions and outcomes.",
      "Practice mock interviews out loud or record yourself.",
      "Send a brief, polite thank-you email within 24 hours."
    ]
  },
  { 
    id: 'res-volunteering',
    title: "Volunteering & Community Impact Playbook", 
    category: "Impact", 
    color: "sky",
    badgeBg: "bg-sky-50 dark:bg-sky-950/40",
    badgeText: "text-sky-600 dark:text-sky-400",
    readTime: "7 min",
    description: "Find meaningful local and remote NGO initiatives that match your passions and expand your leadership.",
    fullContent: [
      "Align volunteering with skills you want to strengthen (e.g., teaching, event planning, data analysis).",
      "Look for student-led chapters of global organizations (UN Youth, Rotary, Red Cross).",
      "Track your verified volunteer hours and request letters of recognition."
    ],
    keyTips: [
      "Commit consistently for at least 3-6 months for lasting impact.",
      "Take initiative to propose solutions to community problems.",
      "Reflect regularly on what the experience has taught you."
    ]
  },
  { 
    id: 'res-cold-email',
    title: "Cold Emailing Professors & Founders for Mentorship", 
    category: "Networking", 
    color: "indigo",
    badgeBg: "bg-indigo-50 dark:bg-indigo-950/40",
    badgeText: "text-indigo-600 dark:text-indigo-400",
    readTime: "5 min",
    description: "The 3-paragraph email framework that gets 60%+ response rates from busy leaders.",
    fullContent: [
      "Paragraph 1: Specific compliment on a recent paper, project, or podcast they produced.",
      "Paragraph 2: One concise sentence introducing yourself and your relevant background.",
      "Paragraph 3: Low-friction ask: 10-15 minute virtual coffee or advice on one specific question."
    ],
    keyTips: [
      "Keep the total email under 120 words.",
      "Never ask for a job in the first email.",
      "Follow up politely once after 5 business days."
    ]
  }
];

interface ResourcesSectionProps {
  darkMode?: boolean;
  bookmarkedResourceIds?: string[];
  onToggleBookmarkResource?: (id: string) => void;
  language?: AppLanguage;
}

const ResourcesSection: React.FC<ResourcesSectionProps> = ({ 
  darkMode,
  bookmarkedResourceIds = [],
  onToggleBookmarkResource = (_id: string) => {},
  language = 'en' as AppLanguage
}) => {
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const t = UI_TEXT[language].resources;
  const isRTL = language === 'ar';

  const localizedList = RESOURCES_LIST.map(res => getLocalizedResource(res, language));
  const selectedResource = selectedResourceId
    ? localizedList.find(r => r.id === selectedResourceId) || null
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className={`text-4xl sm:text-5xl font-black ${darkMode ? 'text-white' : 'text-slate-900'} tracking-tight mb-2`}>
            {t.title}
          </h2>
          <p className={`text-slate-400 font-bold ${isRTL ? '' : 'uppercase tracking-widest'} text-xs`}>
            {t.subtitle}
          </p>
        </div>
        <div className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
          <BookOpen className="w-4 h-4 text-violet-500" />
          <span>{RESOURCES_LIST.length} {t.guidesAvailable}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {localizedList.map((res) => {
          const isSaved = bookmarkedResourceIds.includes(res.id);

          return (
            <div 
              key={res.id}
              onClick={() => setSelectedResourceId(res.id)}
              className={`${darkMode ? 'bg-slate-800/90 border-slate-700 hover:border-violet-500/50' : 'bg-white border-slate-100 hover:border-violet-200'} p-7 rounded-[2.5rem] border shadow-sm hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between relative`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black ${isRTL ? '' : 'uppercase tracking-widest'} ${res.badgeBg} ${res.badgeText}`}>
                    {res.category}
                  </span>
                  
                  {/* Bookmark Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmarkResource(res.id);
                    }}
                    aria-label={isSaved ? t.removeResource : t.saveResource}
                    className={`p-2.5 rounded-2xl transition-all border cursor-pointer ${
                      isSaved 
                      ? 'bg-amber-100 text-amber-600 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700' 
                      : 'text-slate-400 hover:text-amber-500 border-transparent hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Bookmark className={`h-5 w-5 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
                  </button>
                </div>

                <h3 className={`text-xl sm:text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'} mb-3 group-hover:text-violet-500 transition-colors leading-tight`}>
                  {res.title}
                </h3>
                
                <p className={`text-xs sm:text-sm font-medium ${darkMode ? 'text-slate-300' : 'text-slate-500'} line-clamp-2 leading-relaxed mb-6`}>
                  {res.description}
                </p>
              </div>

              <div className={`pt-4 border-t ${darkMode ? 'border-slate-700/60' : 'border-slate-100'} flex items-center justify-between text-xs font-bold text-slate-400`}>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{res.readTime} {t.readSuffix}</span>
                </div>
                <span className={`text-violet-500 ${isRTL ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'} transition-transform flex items-center gap-1`}>
                  {t.readGuide} {isRTL ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reader Modal */}
      {selectedResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir={isRTL ? 'rtl' : 'ltr'}>
          <div 
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setSelectedResourceId(null)}
          />
          <div className={`${darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-900'} w-full max-w-2xl rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[88vh] border p-6 sm:p-10 animate-in fade-in zoom-in duration-200 z-10`}>
            <div className="flex items-center justify-between mb-6">
              <span className={`px-4 py-1.5 rounded-full text-[10px] font-black ${isRTL ? '' : 'uppercase tracking-widest'} ${selectedResource.badgeBg} ${selectedResource.badgeText}`}>
                {selectedResource.category} • {selectedResource.readTime}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleBookmarkResource(selectedResource.id)}
                  className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                    bookmarkedResourceIds.includes(selectedResource.id)
                    ? 'bg-amber-100 text-amber-600 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700'
                    : 'text-slate-400 hover:text-amber-500 border-slate-200 dark:border-slate-700'
                  }`}
                  aria-label={t.saveToBookmarks}
                >
                  <Bookmark className={`h-5 w-5 ${bookmarkedResourceIds.includes(selectedResource.id) ? 'fill-amber-500 text-amber-500' : ''}`} />
                </button>
                <button 
                  onClick={() => setSelectedResourceId(null)}
                  className={`p-2.5 rounded-2xl cursor-pointer ${darkMode ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black mb-4 leading-tight">
              {selectedResource.title}
            </h2>
            <p className={`text-sm sm:text-base font-medium mb-6 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              {selectedResource.description}
            </p>

            <div className={`overflow-y-auto space-y-6 ${isRTL ? 'pl-2' : 'pr-2'}`}>
              <div className={`p-5 rounded-2xl ${darkMode ? 'bg-slate-800/80' : 'bg-slate-50'} border ${darkMode ? 'border-slate-700' : 'border-slate-200'}`}>
                <h4 className={`text-xs font-black ${isRTL ? '' : 'uppercase tracking-wider'} text-violet-500 mb-3 flex items-center gap-2`}>
                  <Sparkles className="w-4 h-4" /> {t.coreMethodology}
                </h4>
                <ul className="space-y-2.5 text-sm font-medium">
                  {selectedResource.fullContent.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-2 shrink-0" />
                      <span className={darkMode ? 'text-slate-200' : 'text-slate-700'}>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`p-5 rounded-2xl ${darkMode ? 'bg-emerald-950/20 border-emerald-900/50' : 'bg-emerald-50/70 border-emerald-100'} border`}>
                <h4 className={`text-xs font-black ${isRTL ? '' : 'uppercase tracking-wider'} text-emerald-600 dark:text-emerald-400 mb-3`}>
                  {t.proTips}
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
                {t.closeGuide}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourcesSection;

