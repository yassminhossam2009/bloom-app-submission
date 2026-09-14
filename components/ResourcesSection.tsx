
import React from 'react';

const RESOURCES = [
  { title: "Writing a Killer CV", category: "Career", color: "bg-emerald-50 text-emerald-600", readTime: "5 min" },
  { title: "How to apply for Scholarships", category: "Education", color: "bg-violet-50 text-violet-600", readTime: "8 min" },
  { title: "Personal Branding 101", category: "Growth", color: "bg-rose-50 text-rose-600", readTime: "4 min" },
  { title: "Interview Tips for Interns", category: "Career", color: "bg-amber-50 text-amber-600", readTime: "6 min" },
  { title: "Volunteering Abroad Guide", category: "Travel", color: "bg-sky-50 text-sky-600", readTime: "10 min" }
];

const ResourcesSection: React.FC<{ darkMode?: boolean }> = ({ darkMode }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom duration-500">
      <div>
        <h2 className={`text-4xl font-black ${darkMode ? 'text-white' : 'text-slate-800'} mb-2`}>Resources</h2>
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Knowledge to nourish your growth</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {RESOURCES.map((res, i) => (
          <div 
            key={i}
            className={`${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-50'} p-8 rounded-[2.5rem] border shadow-sm hover:shadow-xl transition-all cursor-pointer group`}
          >
            <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${res.color} mb-6 inline-block`}>
              {res.category}
            </span>
            <h3 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'} mb-2 group-hover:text-violet-500 transition-colors`}>
              {res.title}
            </h3>
            <div className="flex items-center gap-4 text-slate-400 font-bold text-xs mt-4">
              <span>{res.readTime} read</span>
              <span>•</span>
              <span className="group-hover:translate-x-1 transition-transform inline-block">Read article →</span>
            </div>
          </div>
        ))}
      </div>

      <div className={`p-10 rounded-[3rem] ${darkMode ? 'bg-violet-900/20' : 'bg-violet-50'} border-2 border-dashed border-violet-100 flex flex-col items-center text-center`}>
        <div className="bg-white p-4 rounded-2xl shadow-sm mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-violet-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <h4 className={`text-xl font-black ${darkMode ? 'text-violet-300' : 'text-violet-800'} mb-2`}>More coming soon</h4>
        <p className="text-slate-400 font-medium max-w-sm">Our AI is curating more articles specifically tailored to your interests.</p>
      </div>
    </div>
  );
};

export default ResourcesSection;
