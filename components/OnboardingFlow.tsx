
import React, { useState } from 'react';
import { UserProfile, OpportunityType } from '../types';
import { INTERESTS_LIST, PASTEL_PALETTE } from '../constants';
import { validateLocation } from '../services/geminiService';

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile) => void;
}

const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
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
    privacyMode: false
  });

  const nextStep = async () => {
    if (step === 2) {
      setIsValidating(true);
      setLocationError('');
      try {
        const isValid = await validateLocation(profile.location);
        if (!isValid) {
          setLocationError("Hmm, that location doesn't seem quite right. Please enter a real city or country!");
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
    setProfile(prev => ({
      ...prev,
      hobbies: prev.hobbies.includes(interest) 
        ? prev.hobbies.filter(i => i !== interest)
        : [...prev.hobbies, interest]
    }));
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
      <h1 className="text-5xl font-black text-slate-800 mb-6 leading-tight">Welcome to Bloom Opportunities.</h1>
      <p className="text-xl text-slate-600 mb-12 max-w-lg mx-auto leading-relaxed">
        A place where you nourish and grow by finding opportunities that are <span className="text-rose-500 font-bold">suitable for you</span> and tailored for your journey.
      </p>
      <button 
        onClick={nextStep}
        className="px-12 py-5 bg-violet-500 hover:bg-violet-600 text-white font-black text-xl rounded-[2rem] shadow-2xl shadow-violet-200 transition-all transform hover:-translate-y-1 active:scale-95 pointer-events-auto"
      >
        Help me build my future!
      </button>
    </div>,

    // Step 1: Name & Gender
    <div className="animate-in slide-in-from-right duration-500 max-w-md mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">Hello there!</h2>
      <p className="text-slate-500 mb-10 font-bold">What is your name and how do you identify?</p>
      <div className="space-y-8">
        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
          <input 
            autoFocus
            type="text"
            value={profile.name}
            onChange={(e) => setProfile({...profile, name: e.target.value})}
            className="w-full px-8 py-5 rounded-3xl bg-white border-2 border-slate-100 focus:border-violet-300 outline-none transition-all text-lg font-bold shadow-sm"
            placeholder="e.g. Alex Rivera"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          {['Female', 'Male', 'Non-binary', 'Other'].map(g => (
            <button
              key={g}
              onClick={() => setProfile({...profile, gender: g})}
              className={`py-4 rounded-2xl font-bold transition-all border-2 ${
                profile.gender === g 
                ? 'bg-rose-50 border-rose-300 text-rose-600 shadow-md' 
                : 'bg-white border-slate-100 text-slate-500'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>
    </div>,

    // Step 2: Age & Location
    <div className="animate-in slide-in-from-right duration-500 max-w-md mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">Basics.</h2>
      <p className="text-slate-500 mb-10 font-bold">How old are you and where are you based?</p>
      <div className="space-y-6">
        <input 
          type="number" 
          value={profile.age}
          onChange={(e) => setProfile({...profile, age: parseInt(e.target.value) || 0})}
          className="w-full px-8 py-5 rounded-3xl bg-white border-2 border-slate-100 focus:border-emerald-300 outline-none font-bold"
          placeholder="Age"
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
            placeholder="Location (City or Country)"
          />
          {isValidating && (
            <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest animate-pulse">Verifying</span>
              <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
        </div>
        {locationError && <p className="text-rose-500 text-xs font-bold px-4 animate-bounce">{locationError}</p>}
        <button 
          onClick={() => {
            navigator.geolocation.getCurrentPosition(p => 
              setProfile({...profile, location: "Local Region"})
            );
          }}
          className="w-full py-4 text-emerald-600 font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          </svg>
          Use My Current Location
        </button>
      </div>
    </div>,

    // Step 3: Interests (Mandatory)
    <div className="animate-in slide-in-from-right duration-500 max-w-4xl mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">Interests.</h2>
      <p className="text-slate-500 mb-8 font-bold">Pick at least one activity you enjoy so I can find matches for you.</p>
      <div className="max-h-[40vh] overflow-y-auto pr-4 mb-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {INTERESTS_LIST.map((interest, idx) => {
          const colors = Object.values(PASTEL_PALETTE)[idx % 5];
          const isSelected = profile.hobbies.includes(interest);
          return (
            <button
              key={interest}
              onClick={() => toggleInterest(interest)}
              className={`px-3 py-3 rounded-2xl text-xs font-black border-2 transition-all ${
                isSelected ? `${colors.bg} ${colors.border} ${colors.text} shadow-md scale-105` : 'bg-white border-slate-50 text-slate-400'
              }`}
            >
              {interest}
            </button>
          );
        })}
      </div>
      <div className="space-y-2 max-w-md mx-auto text-center">
        <label className="text-xs font-black uppercase text-slate-400">Other Interests</label>
        <input 
          type="text"
          value={profile.otherInterests}
          onChange={(e) => setProfile({...profile, otherInterests: e.target.value})}
          className="w-full px-6 py-3 rounded-2xl bg-white border-2 border-slate-100 focus:border-amber-300 outline-none font-bold text-center"
          placeholder="Anything else?"
        />
      </div>
    </div>,

    // Step 4: Achievements (Polished Encouragement)
    <div className="animate-in slide-in-from-right duration-500 max-w-xl mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">Achievements.</h2>
      <p className="text-slate-500 mb-2 font-bold italic">"Every small win is a petal in your bloom. If you've ever helped a friend, learned a skill, or finished a tough project—that counts!"</p>
      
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
          <p className="font-black text-slate-700">I'm just starting my journey</p>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-wide">I don't have major achievements yet</p>
        </div>
      </label>

      {noAchievements ? (
        <div className="p-10 bg-violet-50 border-2 border-dashed border-violet-200 rounded-[3rem] text-center animate-in zoom-in duration-500">
          <p className="text-violet-600 font-black text-xl mb-6 leading-relaxed">
            "Don't sweat the start line—every giant was once a seed just like you. Your journey begins right here, right now."
          </p>
          <p className="text-slate-500 font-bold text-sm">I'll focus on your interests and goals to find the perfect starting points for you!</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-4 mb-6">
          {profile.extracurriculars.map((val, idx) => (
            <input 
              key={idx}
              type="text"
              value={val}
              onChange={(e) => updateAchievement(idx, e.target.value)}
              className="w-full px-6 py-4 rounded-2xl bg-white border-2 border-slate-100 focus:border-violet-300 outline-none font-bold"
              placeholder={`Achievement #${idx + 1} (e.g., Chess Club, Volunteering)`}
            />
          ))}
          <button 
            onClick={addAchievementBox}
            className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 font-black flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors pointer-events-auto"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add More
          </button>
        </div>
      )}
    </div>,

    // Step 5: Goals (Mandatory)
    <div className="animate-in slide-in-from-right duration-500 max-w-2xl mx-auto">
      <h2 className="text-3xl font-black text-slate-800 mb-2">Goals.</h2>
      <p className="text-slate-500 mb-8 font-bold">What are you looking for? Pick at least one to continue.</p>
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
              className={`p-6 rounded-[2rem] font-black border-2 transition-all ${
                isSelected ? `${colors.bg} ${colors.border} ${colors.text} shadow-xl scale-105` : 'bg-white border-slate-100 text-slate-400'
              }`}
            >
              {type}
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
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#fdfaf6] relative overflow-hidden">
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
            <button onClick={prevStep} className="px-8 py-4 text-slate-400 font-bold hover:text-slate-600 transition-colors">Back</button>
            {step === steps.length - 1 ? (
              <button 
                onClick={() => onComplete({...profile, onboardingComplete: true})}
                disabled={!isStepValid()}
                className={`px-12 py-5 font-black rounded-[2rem] shadow-xl transition-all transform ${
                  isStepValid() 
                  ? 'bg-emerald-500 text-white shadow-emerald-100 hover:scale-105' 
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                Bloom My Feed!
              </button>
            ) : (
              <button 
                onClick={nextStep}
                disabled={!isStepValid()}
                className={`px-12 py-5 font-black rounded-[2rem] transition-all transform ${
                  isStepValid() 
                  ? 'bg-violet-500 text-white shadow-xl shadow-violet-100 hover:scale-105' 
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isValidating ? 'Thinking...' : 'Continue'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OnboardingFlow;
