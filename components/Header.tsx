
import React from 'react';

interface HeaderProps {
  activeTab: 'feed' | 'discover' | 'bookmarks' | 'profile' | 'resources';
  setActiveTab: (tab: 'feed' | 'discover' | 'bookmarks' | 'profile' | 'resources') => void;
  userName?: string;
  darkMode?: boolean;
}

const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, userName, darkMode }) => {
  const tabs = [
    { id: 'feed', name: 'For You', icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10', color: 'violet' },
    { id: 'discover', name: 'Discover', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z', color: 'rose' },
    { id: 'bookmarks', name: 'Saved', icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364', color: 'emerald' },
    { id: 'resources', name: 'Resources', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13', color: 'sky' },
  ];

  const headerBg = darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100';
  const navBg = darkMode ? 'bg-slate-800' : 'bg-slate-50';

  return (
    <header className={`${headerBg} border-b sticky top-0 z-30 px-4 md:px-8 transition-colors`}>
      <div className="max-w-7xl mx-auto h-20 flex items-center justify-between">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => setActiveTab('feed')}>
          <div className="bg-violet-500 p-2.5 rounded-2xl shadow-lg shadow-violet-100 group-hover:scale-110 transition-transform">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </div>
          <span className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'} tracking-tighter hidden sm:block`}>Bloom Opportunities</span>
        </div>

        <nav className={`hidden md:flex items-center gap-1 ${navBg} p-1.5 rounded-2xl transition-colors`}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeTab === tab.id 
                ? `${darkMode ? 'bg-slate-700 text-white shadow-xl' : 'bg-white text-slate-800 shadow-sm'}` 
                : 'text-slate-500 hover:text-slate-400'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={tab.icon} />
              </svg>
              {tab.name}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <div className={`hidden lg:flex items-center gap-2 px-4 py-2 rounded-full border ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.6)]"></div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Bloom AI Online</span>
          </div>

          <button 
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-3 p-1 pr-5 rounded-full transition-all border ${
              activeTab === 'profile' 
              ? `${darkMode ? 'bg-emerald-900/30 border-emerald-500/50' : 'bg-emerald-50 border-emerald-100'}` 
              : `${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'} hover:border-slate-300`
            }`}
          >
            <div className={`w-10 h-10 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-slate-100'} flex items-center justify-center text-slate-400 overflow-hidden border-2 border-white shadow-sm`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Profile</p>
              <p className={`text-sm font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>{userName || 'Visitor'}</p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
