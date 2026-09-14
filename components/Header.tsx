
import React from 'react';
import { Sparkles, Compass, Bookmark, BookOpen, User } from 'lucide-react';

interface HeaderProps {
  activeTab: 'feed' | 'discover' | 'bookmarks' | 'profile' | 'resources';
  setActiveTab: (tab: 'feed' | 'discover' | 'bookmarks' | 'profile' | 'resources') => void;
  userName?: string;
  darkMode?: boolean;
}

const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, userName, darkMode }) => {
  const tabs = [
    { id: 'feed', name: 'For You', icon: Sparkles },
    { id: 'discover', name: 'Discover', icon: Compass },
    { id: 'bookmarks', name: 'Saved', icon: Bookmark },
    { id: 'resources', name: 'Resources', icon: BookOpen },
    { id: 'profile', name: 'Profile', icon: User },
  ];

  const headerBg = darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100';
  const navBg = darkMode ? 'bg-slate-800/90' : 'bg-slate-100/90';

  return (
    <header className={`${headerBg} border-b sticky top-0 z-30 px-3 sm:px-4 md:px-8 transition-colors shadow-sm`}>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between py-2 md:py-0 md:h-20 gap-2 md:gap-4">
        {/* Brand logo & title */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => setActiveTab('feed')}>
            <div className="bg-gradient-to-br from-violet-500 to-indigo-600 p-2 md:p-2.5 rounded-2xl shadow-md shadow-violet-200 dark:shadow-none group-hover:scale-105 transition-transform">
              <Sparkles className="h-5 w-5 md:h-6 md:w-6 text-white" />
            </div>
            <span className={`text-lg md:text-2xl font-black ${darkMode ? 'text-white' : 'text-slate-800'} tracking-tight`}>
              Bloom Opportunities
            </span>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 truncate max-w-[100px]">
              {userName || 'Visitor'}
            </span>
          </div>
        </div>

        {/* Banner Navigation tabs: For You, Discover, Saved, Resources, Profile */}
        {/* Visible on Laptop, Tablet, AND Phone View */}
        <nav className={`flex items-center justify-between sm:justify-center gap-1 overflow-x-auto no-scrollbar ${navBg} p-1.5 rounded-2xl transition-colors`}>
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 md:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex-shrink-0 ${
                  isActive 
                  ? `${darkMode ? 'bg-slate-700 text-white shadow-md' : 'bg-white text-slate-900 shadow-sm'}` 
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-violet-500' : ''}`} />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </nav>

        {/* User profile & status display for desktop */}
        <div className="hidden md:flex items-center gap-3">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-3 p-1.5 pr-4 rounded-full transition-all border ${
              activeTab === 'profile' 
              ? `${darkMode ? 'bg-violet-900/30 border-violet-500/50' : 'bg-violet-50 border-violet-200'}` 
              : `${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} hover:border-violet-300`
            }`}
          >
            <div className={`w-8 h-8 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-slate-100'} flex items-center justify-center text-slate-500 overflow-hidden border border-white dark:border-slate-700 shadow-sm`}>
              <User className="h-4 w-4" />
            </div>
            <div className="text-left">
              <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider leading-none">Profile</p>
              <p className={`text-xs font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>{userName || 'Visitor'}</p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
