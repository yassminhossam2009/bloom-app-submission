
import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { checkServerGeminiStatus, testConnection } from '../services/geminiService';

interface SettingsSectionProps {
  profile: UserProfile;
  onUpdate: (profile: UserProfile) => void;
  onReset: () => void;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ profile, onUpdate, onReset }) => {
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    checkServerGeminiStatus().then(setHasApiKey);
  }, []);

  const toggleSetting = (key: keyof UserProfile) => {
    onUpdate({ ...profile, [key]: !profile[key] });
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    const result = await testConnection();
    setTestResult(result);
    if (result.includes('Connected')) {
      setHasApiKey(true);
    }
    setIsTesting(false);
  };

  const SettingToggle = ({ 
    label, 
    description, 
    active, 
    onClick 
  }: { 
    label: string, 
    description: string, 
    active: boolean, 
    onClick: () => void 
  }) => (
    <div className="flex items-center justify-between group py-2">
      <div className="flex-grow pr-4">
        <p className={`font-bold ${profile.darkMode ? 'text-slate-200' : 'text-slate-700'} group-hover:text-violet-500 transition-colors`}>{label}</p>
        <p className="text-sm text-slate-400 font-medium">{description}</p>
      </div>
      <button 
        onClick={onClick}
        className={`w-14 h-8 rounded-full transition-all relative shrink-0 ${active ? 'bg-emerald-500' : 'bg-slate-200'}`}
      >
        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-md ${active ? 'left-7' : 'left-1'}`}></div>
      </button>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom duration-500 pb-20">
      <div className="flex items-end justify-between">
        <h2 className={`text-4xl font-black ${profile.darkMode ? 'text-white' : 'text-slate-800'}`}>Settings</h2>
        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-2 ${hasApiKey ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-amber-50 border-amber-100 text-amber-600'}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}></div>
          {hasApiKey ? 'Bloom AI Connected' : 'AI Connection Required'}
        </div>
      </div>
      
      <div className={`${profile.darkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-800'} rounded-[2.5rem] p-8 md:p-10 shadow-sm border space-y-10 transition-colors`}>
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">AI Status</h4>
            {hasApiKey && (
              <button 
                onClick={handleTest}
                disabled={isTesting}
                className={`text-[10px] font-black uppercase px-4 py-2 rounded-xl transition-all ${
                  isTesting ? 'bg-slate-100 text-slate-400' : 'bg-violet-100 text-violet-600 hover:bg-violet-200'
                }`}
              >
                {isTesting ? 'Testing...' : 'Test AI Connection'}
              </button>
            )}
          </div>
          
          {testResult && (
            <div className={`p-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-3 animate-in zoom-in duration-300 ${
              testResult.includes('Connected') ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'
            }`}>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              AI Status: {testResult}
            </div>
          )}

          {!hasApiKey ? (
            <div className="p-6 bg-violet-50 border-2 border-violet-100 rounded-3xl">
              <p className="text-xs font-black text-violet-600 uppercase mb-2">Setup</p>
              <p className="text-sm font-medium text-slate-600 leading-relaxed">
                Check your attached API key in the <strong>Settings &gt; Secrets</strong> panel to enable AI recommendations.
              </p>
            </div>
          ) : (
            <div className="p-6 bg-emerald-50 border-2 border-emerald-100 rounded-3xl">
              <p className="text-xs font-black text-emerald-600 uppercase mb-1">Success!</p>
              <p className="text-sm font-medium text-slate-600">Your server-side API key is detected and Bloom AI is ready to help you grow.</p>
            </div>
          )}
        </section>

        <section className="space-y-6">
          <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Appearance</h4>
          <SettingToggle 
            label="Dark Mode" 
            description="Use a night-friendly dark interface" 
            active={profile.darkMode} 
            onClick={() => toggleSetting('darkMode')} 
          />
          <SettingToggle 
            label="Smart Pastel Icons" 
            description="Enable category-based colorful icons" 
            active={profile.theme === 'pastel-mix'} 
            onClick={() => onUpdate({...profile, theme: profile.theme === 'pastel-mix' ? 'cool' : 'pastel-mix'})} 
          />
        </section>

        <section className="space-y-6 pt-4 border-t border-slate-100/10">
          <h4 className="text-xs font-black uppercase tracking-[0.2em] text-rose-400">Danger Zone</h4>
          <button 
            onClick={() => {
              if(confirm("Warning: This will delete all your profile data and saved opportunities. This cannot be undone.")) {
                onReset();
              }
            }}
            className="w-full text-rose-500 font-black text-xs uppercase tracking-widest border-2 border-rose-100 py-4 rounded-2xl hover:bg-rose-50 transition-all active:scale-95"
          >
            Wipe All Data & Reset App
          </button>
        </section>

        <div className="pt-6 text-center opacity-30">
          <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Bloom Opportunities Protocol v1.1.0</p>
        </div>
      </div>
    </div>
  );
};

export default SettingsSection;
