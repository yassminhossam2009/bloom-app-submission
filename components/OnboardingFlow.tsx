
import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { AppLanguage, UserProfile, OpportunityType } from '../types';
import { INTERESTS_LIST, PASTEL_PALETTE } from '../constants';
import { validateLocation } from '../services/geminiService';
import {
  GENDER_OPTIONS,
  translateGender,
  translateInterest,
  translateOpportunityType,
  UI_TEXT
} from '../i18n';

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile) => void;
  language: AppLanguage;
  onChangeLanguage?: () => void;
}

const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  onComplete,
  language,
  onChangeLanguage
}) => {
  const t = UI_TEXT[language].onboarding;
  const isRTL = language === 'ar';

  const [step, setStep] = useState(0);
  const [isValidating, setIsValidating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [noAchievements, setNoAchievements] = useState(false);
  
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    age: 18,
    gender: '',
    location: '',
    qualifications: [],
    hobbies: [],
    otherInterests: '',
    interests: [],
    extracurriculars: ['', '', ''],
    desiredTypes: [],
    notificationsEnabled: true,
    onboardingComplete: false,
    theme: 'pastel-mix',
    darkMode: false,
    privacyMode: false,
    language
  });

  const nextStep = async () => {
    if (step === 2) {
      setIsValidating(true);
      setLocationError('');
      try {
        const isValid = await validateLocation(profile.location);
        if (!isValid) {
          setLocationError(t.locationError);
          setIsValidating(false);
          return;
        }
      } catch (err) {
        // Fallback if AI validation fails or is offline
      }
      setIsValidating(false);
    }
    setStep(s => s + 1);
  };
  
  const prevStep = () => setStep(s => s - 1);

  const toggleInterest = (interest: string) => {
    setProfile(prev => {
      const updated = prev.hobbies.includes(interest) 
        ? prev.hobbies.filter(i => i !== interest)
        : [...prev.hobbies, interest];
      return {
        ...prev,
        hobbies: updated,
        interests: updated
      };
    });
  };

  const updateAchievement = (index: number, val: string) => {
    const newList = [...profile.extracurriculars];
    newList[index] = val;
    setProfile({ ...profile, extracurriculars: newList });
  };

  const addAchievementBox = () => {
    setProfile({ ...profile, extracurriculars: [...profile.extracurriculars, ''] });
  };

  const steps = [
    // Step 0: Welcome
    <div className="text-center animate-in fade-in duration-700">
      <div className="w-24 h-24 bg-[#F5F3FF] rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-xl shadow-violet-100">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-violet-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
      </div>
      <h1 className="text-4xl sm:text-5xl font-black text-slate-800 mb-6 leading-tight">{t.welcomeTitle}</h1>
      <p className="text-lg sm:text-xl text-slate-600 mb-12 max-w-lg mx-auto leading-relaxed">
        {t.welcomeBodyStart}
        <span className="text-rose-500 font-bold">{t.welcomeBodyHighlight}</span>
        {t.welcomeBodyEnd}
      </p>
      <button 
        onClick={nextStep}
        className="px-10 sm:px-12 py-5 bg-violet-500 hover:bg-violet-600 text-white font-black text-lg sm:text-xl rounded-[2rem] shadow-2xl shadow-violet-200 transition-all transform hover:-translate-y-1 active:scale-95 pointer-events-auto cursor-pointer"
      >
        {t.startBtn}
      </button>
    </div>,

    // Step 1: Name & Gender
    <div className="animate-in slide-in-from-right duration-500 max-w-md mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">{t.step1Title}</h2>
      <p className="text-slate-500 mb-10 font-bold">{t.step1Subtitle}</p>
      <div className="space-y-8">
        <div className="space-y-2">
          <label className={`text-xs font-black text-slate-400 ${isRTL ? '' : 'uppercase tracking-widest ml-1'}`}>{t.fullNameLabel}</label>
          <input 
            autoFocus
            type="text"
            value={profile.name}
            onChange={(e) => setProfile({...profile, name: e.target.value})}
            className="w-full px-8 py-5 rounded-3xl bg-white border-2 border-slate-100 focus:border-violet-300 outline-none transition-all text-lg font-bold shadow-sm"
            placeholder={t.fullNamePlaceholder}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          {GENDER_OPTIONS.map(g => (
            <button
              key={g}
              onClick={() => setProfile({...profile, gender: g})}
              className={`py-4 rounded-2xl font-bold transition-all border-2 cursor-pointer ${
                profile.gender === g 
                ? 'bg-rose-50 border-rose-300 text-rose-600 shadow-md' 
                : 'bg-white border-slate-100 text-slate-500'
              }`}
            >
              {translateGender(g, language)}
            </button>
          ))}
        </div>
      </div>
    </div>,

    // Step 2: Age & Location
    <div className="animate-in slide-in-from-right duration-500 max-w-md mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">{t.step2Title}</h2>
      <p className="text-slate-500 mb-10 font-bold">{t.step2Subtitle}</p>
      <div className="space-y-6">
        <input 
          type="number" 
          value={profile.age}
          onChange={(e) => setProfile({...profile, age: parseInt(e.target.value) || 0})}
          className="w-full px-8 py-5 rounded-3xl bg-white border-2 border-slate-100 focus:border-emerald-300 outline-none font-bold"
          placeholder={t.agePlaceholder}
        />
        <div className="relative">
          <input 
            type="text"
            value={profile.location}
            onChange={(e) => {
              setProfile({...profile, location: e.target.value});
              setLocationError('');
            }}
            className={`w-full px-8 py-5 rounded-3xl bg-white border-2 ${locationError ? 'border-rose-400' : 'border-slate-100'} focus:border-emerald-300 outline-none font-bold transition-all`}
            placeholder={t.locationPlaceholder}
          />
          {isValidating && (
            <div className={`absolute ${isRTL ? 'left-6' : 'right-6'} top-1/2 -translate-y-1/2 flex items-center gap-2`}>
              <span className={`text-[10px] font-black text-emerald-500 ${isRTL ? '' : 'uppercase tracking-widest'} animate-pulse`}>{t.verifying}</span>
              <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
        </div>
        {locationError && <p className="text-rose-500 text-xs font-bold px-4 animate-bounce">{locationError}</p>}
      </div>
    </div>,

    // Step 3: Interests (Mandatory)
    <div className="animate-in slide-in-from-right duration-500 max-w-4xl mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">{t.step3Title}</h2>
      <p className="text-slate-500 mb-8 font-bold">{t.step3Subtitle}</p>
      <div className={`max-h-[40vh] overflow-y-auto ${isRTL ? 'pl-4' : 'pr-4'} mb-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3`}>
        {INTERESTS_LIST.map((interest, idx) => {
          const colors = Object.values(PASTEL_PALETTE)[idx % 5];
          const isSelected = profile.hobbies.includes(interest);
          return (
            <button
              key={interest}
              onClick={() => toggleInterest(interest)}
              className={`px-3 py-3 rounded-2xl text-xs font-black border-2 transition-all cursor-pointer ${
                isSelected ? `${colors.bg} ${colors.border} ${colors.text} shadow-md scale-105` : 'bg-white border-slate-50 text-slate-400'
              }`}
            >
              {translateInterest(interest, language)}
            </button>
          );
        })}
      </div>
      <div className="space-y-2 max-w-md mx-auto text-center">
        <label className={`text-xs font-black ${isRTL ? '' : 'uppercase'} text-slate-400`}>{t.otherInterests}</label>
        <input 
          type="text"
          value={profile.otherInterests}
          onChange={(e) => setProfile({...profile, otherInterests: e.target.value})}
          className="w-full px-6 py-3 rounded-2xl bg-white border-2 border-slate-100 focus:border-amber-300 outline-none font-bold text-center"
          placeholder={t.anythingElse}
        />
      </div>
    </div>,

    // Step 4: Achievements (Polished Encouragement)
    <div className="animate-in slide-in-from-right duration-500 max-w-xl mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">{t.step4Title}</h2>
      <p className="text-slate-500 mb-4 font-bold italic">{t.step4Quote}</p>
      
      <label className="flex items-center gap-4 p-6 bg-white border-2 border-slate-100 rounded-[2.5rem] mb-8 cursor-pointer group hover:border-violet-200 transition-all shadow-sm">
        <input 
          type="checkbox" 
          checked={noAchievements}
          onChange={(e) => {
            setNoAchievements(e.target.checked);
            if(e.target.checked) setProfile({...profile, extracurriculars: []});
            else setProfile({...profile, extracurriculars: ['', '', '']});
          }}
          className="w-6 h-6 rounded-lg text-violet-500 focus:ring-violet-500 border-slate-300"
        />
        <div>
          <p className="font-black text-slate-700">{t.justStarting}</p>
          <p className={`text-xs text-slate-400 font-bold ${isRTL ? '' : 'uppercase tracking-wide'}`}>{t.noMajorAchievements}</p>
        </div>
      </label>

      {noAchievements ? (
        <div className="p-10 bg-violet-50 border-2 border-dashed border-violet-200 rounded-[3rem] text-center animate-in zoom-in duration-500">
          <p className="text-violet-600 font-black text-xl mb-6 leading-relaxed">
            {t.encouragementQuote}
          </p>
          <p className="text-slate-500 font-bold text-sm">{t.encouragementSub}</p>
        </div>
      ) : (
        <div className={`space-y-4 max-h-[40vh] overflow-y-auto ${isRTL ? 'pl-4' : 'pr-4'} mb-6`}>
          {profile.extracurriculars.map((val, idx) => (
            <input 
              key={idx}
              type="text"
              value={val}
              onChange={(e) => updateAchievement(idx, e.target.value)}
              className="w-full px-6 py-4 rounded-2xl bg-white border-2 border-slate-100 focus:border-violet-300 outline-none font-bold"
              placeholder={t.achievementPlaceholder(idx + 1)}
            />
          ))}
          <button 
            onClick={addAchievementBox}
            className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 font-black flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors pointer-events-auto cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            {t.addMore}
          </button>
        </div>
      )}
    </div>,

    // Step 5: Goals (Mandatory)
    <div className="animate-in slide-in-from-right duration-500 max-w-2xl mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">{t.step5Title}</h2>
      <p className="text-slate-500 mb-8 font-bold">{t.step5Subtitle}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {Object.values(OpportunityType).map((type, idx) => {
          const colors = Object.values(PASTEL_PALETTE)[idx % 5];
          const isSelected = profile.desiredTypes.includes(type);
          return (
            <button
              key={type}
              onClick={() => {
                const newList = isSelected ? profile.desiredTypes.filter(t => t !== type) : [...profile.desiredTypes, type];
                setProfile({...profile, desiredTypes: newList});
              }}
              className={`p-6 rounded-[2rem] font-black border-2 transition-all cursor-pointer ${
                isSelected ? `${colors.bg} ${colors.border} ${colors.text} shadow-xl scale-105` : 'bg-white border-slate-100 text-slate-400'
              }`}
            >
              {translateOpportunityType(type, language)}
            </button>
          );
        })}
      </div>
    </div>
  ];

  const isStepValid = () => {
    if (step === 1) return profile.name.trim() !== '' && profile.gender !== '';
    if (step === 2) return profile.age > 0 && profile.location.trim() !== '' && !isValidating;
    if (step === 3) return profile.hobbies.length > 0;
    if (step === 5) return profile.desiredTypes.length > 0;
    return true;
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#fdfaf6] relative overflow-hidden">
      {onChangeLanguage && (
        <button
          type="button"
          onClick={onChangeLanguage}
          className={`fixed top-5 ${isRTL ? 'left-5' : 'right-5'} z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 border border-slate-200 shadow-sm text-xs font-black text-slate-600 hover:border-violet-300 hover:text-violet-600 transition-all cursor-pointer`}
        >
          <Globe className="w-3.5 h-3.5 text-violet-500" />
          <span>{t.changeLanguage}</span>
        </button>
      )}

      <div className="w-full max-w-5xl mb-32 z-10">
        {steps[step]}
      </div>

      <div className="absolute top-0 -left-20 w-96 h-96 bg-rose-100 rounded-full blur-[100px] opacity-30 -z-10"></div>
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-violet-100 rounded-full blur-[100px] opacity-30 -z-10"></div>

      {step > 0 && (
        <div className="fixed bottom-10 left-0 right-0 flex flex-col items-center gap-6 pointer-events-none z-20">
          <div className="flex gap-2">
            {steps.map((_, i) => (
              <div 
                key={i} 
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === step ? 'w-10 bg-slate-400' : 'w-3 bg-slate-200'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-4 pointer-events-auto">
            <button onClick={prevStep} className="px-8 py-4 text-slate-400 font-bold hover:text-slate-600 transition-colors cursor-pointer">{t.back}</button>
            {step === steps.length - 1 ? (
              <button 
                onClick={() => onComplete({...profile, language, onboardingComplete: true})}
                disabled={!isStepValid()}
                className={`px-12 py-5 font-black rounded-[2rem] shadow-xl transition-all transform ${
                  isStepValid() 
                  ? 'bg-emerald-500 text-white shadow-emerald-100 hover:scale-105 cursor-pointer' 
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {t.finishBtn}
              </button>
            ) : (
              <button 
                onClick={nextStep}
                disabled={!isStepValid()}
                className={`px-12 py-5 font-black rounded-[2rem] transition-all transform ${
                  isStepValid() 
                  ? 'bg-violet-500 text-white shadow-xl shadow-violet-100 hover:scale-105 cursor-pointer' 
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isValidating ? t.thinking : t.continueBtn}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OnboardingFlow;

