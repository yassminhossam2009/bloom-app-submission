
import React, { useState } from 'react';
import { Navigation, Plus, Check, Sparkles, User, CheckCircle2 } from 'lucide-react';
import { UserProfile, OpportunityType } from '../types';
import { INTERESTS_LIST } from '../constants';

interface ProfileSectionProps {
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
  darkMode?: boolean;
}

const OPPORTUNITY_TYPES = Object.values(OpportunityType);

const ProfileSection: React.FC<ProfileSectionProps> = ({ profile, onSave, darkMode }) => {
  const [editedProfile, setEditedProfile] = useState<UserProfile>(profile);
  
  // Format qualifications as a coherent paragraph
  const initialQualText = Array.isArray(profile.qualifications) 
    ? profile.qualifications.join('. ') 
    : (profile.qualifications || '');
  const [qualificationsText, setQualificationsText] = useState<string>(initialQualText);
  
  const [customInterest, setCustomInterest] = useState('');
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Combine default interests with any user-custom interests
  const userInterests = editedProfile.interests || editedProfile.hobbies || [];
  const allAvailableInterests = Array.from(new Set([...INTERESTS_LIST, ...userInterests]));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditedProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    setLocationStatus(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`
          );
          if (res.ok) {
            const data = await res.json();
            const city = data.address?.city || data.address?.town || data.address?.county || data.address?.state;
            const country = data.address?.country;
            const detected = city && country 
              ? `${city}, ${country}` 
              : data.display_name?.split(',').slice(0, 2).join(',') || `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
            setEditedProfile(prev => ({ ...prev, location: detected }));
            setLocationStatus("Location updated successfully!");
          } else {
            setEditedProfile(prev => ({ ...prev, location: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}` }));
            setLocationStatus("Coordinates detected");
          }
        } catch (err) {
          setEditedProfile(prev => ({ 
            ...prev, 
            location: `${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)}` 
          }));
          setLocationStatus("Coordinates detected");
        } finally {
          setLocating(false);
          setTimeout(() => setLocationStatus(null), 4000);
        }
      },
      (error) => {
        setLocating(false);
        setLocationStatus("Could not detect location. Please type manually.");
        setTimeout(() => setLocationStatus(null), 4000);
      },
      { timeout: 10000 }
    );
  };

  const toggleInterest = (interest: string) => {
    const current = editedProfile.interests || editedProfile.hobbies || [];
    const isPicked = current.includes(interest);
    const updated = isPicked 
      ? current.filter(i => i !== interest) 
      : [...current, interest];

    setEditedProfile(prev => ({
      ...prev,
      interests: updated,
      hobbies: updated
    }));
  };

  const addCustomInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInterest.trim();
    if (!trimmed) return;
    
    const current = editedProfile.interests || editedProfile.hobbies || [];
    if (!current.includes(trimmed)) {
      const updated = [...current, trimmed];
      setEditedProfile(prev => ({
        ...prev,
        interests: updated,
        hobbies: updated
      }));
    }
    setCustomInterest('');
  };

  const toggleOpportunityType = (type: OpportunityType) => {
    const current = editedProfile.desiredTypes || [];
    const isPicked = current.includes(type);
    const updated = isPicked 
      ? current.filter(t => t !== type) 
      : [...current, type];

    setEditedProfile(prev => ({
      ...prev,
      desiredTypes: updated
    }));
  };

  const handleSave = () => {
    const finalProfile: UserProfile = {
      ...editedProfile,
      qualifications: qualificationsText.trim() ? [qualificationsText.trim()] : []
    };
    onSave(finalProfile);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const containerBg = darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100';
  const inputBg = darkMode ? 'bg-slate-800/80 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900';
  const labelColor = darkMode ? 'text-slate-200' : 'text-slate-700';
  const titleColor = darkMode ? 'text-white' : 'text-slate-900';

  return (
    <div className={`${containerBg} rounded-[2.5rem] p-6 sm:p-10 md:p-12 shadow-sm border max-w-3xl mx-auto transition-colors duration-500 animate-in fade-in slide-in-from-bottom duration-500`}>
      {/* Profile Header */}
      <div className="flex flex-col items-center text-center mb-10">
        <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full ${darkMode ? 'bg-slate-800' : 'bg-violet-50'} flex items-center justify-center text-violet-500 mb-4 border-4 border-violet-500/20 shadow-lg`}>
          <User className="h-10 w-10 sm:h-12 sm:w-12" />
        </div>
        <h2 className={`text-3xl sm:text-4xl font-black ${titleColor} mb-2`}>
          Your Bloom Profile
        </h2>
        <p className="text-slate-400 font-medium text-xs sm:text-sm max-w-md">
          Personalize your information, target interests, and qualifications so our AI can curate matching opportunities for you.
        </p>
      </div>
      
      {/* Core Demographics: Name, Age, Location */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="space-y-2">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>Full Name</label>
          <input 
            name="name"
            value={editedProfile.name}
            onChange={handleChange}
            className={`w-full px-5 py-3.5 rounded-2xl ${inputBg} focus:ring-2 focus:ring-violet-400 focus:bg-transparent outline-none transition-all font-semibold text-sm`}
            placeholder="e.g. Alex Rivera"
          />
        </div>

        <div className="space-y-2">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>Age</label>
          <input 
            type="number"
            name="age"
            value={editedProfile.age}
            onChange={handleChange}
            className={`w-full px-5 py-3.5 rounded-2xl ${inputBg} focus:ring-2 focus:ring-violet-400 focus:bg-transparent outline-none transition-all font-semibold text-sm`}
            placeholder="e.g. 19"
          />
        </div>

        {/* Location with Professional Track Current Location Button */}
        <div className="space-y-2 md:col-span-2">
          <div className="flex items-center justify-between">
            <label className={`text-sm font-bold ${labelColor} ml-1`}>Location</label>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 flex items-center gap-1.5 transition-colors disabled:opacity-50 py-1 px-2 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/40 cursor-pointer"
            >
              <Navigation className={`w-3.5 h-3.5 ${locating ? 'animate-spin text-violet-500' : ''}`} />
              <span>{locating ? 'Detecting current location...' : 'Auto-detect current location'}</span>
            </button>
          </div>

          <input 
            name="location"
            value={editedProfile.location}
            onChange={handleChange}
            className={`w-full px-5 py-3.5 rounded-2xl ${inputBg} focus:ring-2 focus:ring-violet-400 focus:bg-transparent outline-none transition-all font-semibold text-sm`}
            placeholder="e.g. San Francisco, CA or London, UK"
          />

          {locationStatus && (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 ml-1 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> {locationStatus}
            </p>
          )}
        </div>
      </div>

      {/* Selectable Interests (Small Round Buttons with Selection Color State) */}
      <div className="space-y-3 mb-8">
        <div className="flex items-center justify-between">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>
            Your Interests
          </label>
          <span className="text-xs text-slate-400 font-bold">
            {(editedProfile.interests || editedProfile.hobbies || []).length} selected
          </span>
        </div>
        <p className="text-xs text-slate-400 ml-1">
          Tap any button to select or deselect. Selected interests change color to highlight your focus areas.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {allAvailableInterests.map((interest) => {
            const isPicked = (editedProfile.interests || editedProfile.hobbies || []).includes(interest);
            return (
              <button
                key={interest}
                type="button"
                onClick={() => toggleInterest(interest)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                  isPicked
                    ? 'bg-violet-600 text-white border-violet-600 shadow-sm hover:bg-violet-700'
                    : `${darkMode ? 'bg-slate-800 text-slate-300 border-slate-700 hover:border-violet-400' : 'bg-slate-100 text-slate-700 border-slate-200 hover:border-violet-300'}`
                }`}
              >
                {isPicked && <Check className="w-3 h-3 stroke-[3]" />}
                <span>{interest}</span>
              </button>
            );
          })}
        </div>

        {/* Add custom interest form */}
        <form onSubmit={addCustomInterest} className="flex gap-2 pt-2 max-w-sm">
          <input
            type="text"
            value={customInterest}
            onChange={(e) => setCustomInterest(e.target.value)}
            placeholder="Add other interest..."
            className={`flex-grow px-4 py-2 rounded-full text-xs font-medium ${inputBg} outline-none border focus:border-violet-400`}
          />
          <button
            type="submit"
            disabled={!customInterest.trim()}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-full text-xs font-bold transition-colors flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>
      </div>

      {/* Selectable Opportunity Types (Small Round Buttons with Selection Color State) */}
      <div className="space-y-3 mb-8">
        <div className="flex items-center justify-between">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>
            Target Opportunity Types
          </label>
          <span className="text-xs text-slate-400 font-bold">
            {(editedProfile.desiredTypes || []).length} selected
          </span>
        </div>
        <p className="text-xs text-slate-400 ml-1">
          Pick which categories of opportunities you want prioritized in your recommendations.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {OPPORTUNITY_TYPES.map((type) => {
            const isPicked = (editedProfile.desiredTypes || []).includes(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleOpportunityType(type)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                  isPicked
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm hover:bg-emerald-700'
                    : `${darkMode ? 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-400' : 'bg-slate-100 text-slate-700 border-slate-200 hover:border-emerald-300'}`
                }`}
              >
                {isPicked && <Check className="w-3 h-3 stroke-[3]" />}
                <span>{type}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Qualifications (Manual Entry Paragraph Box - AI Analyzed) */}
      <div className="space-y-3 mb-10">
        <div className="flex items-center justify-between">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>
            Qualifications & Background
          </label>
          <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50 px-2.5 py-1 rounded-full border border-violet-200 dark:border-violet-800 flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> AI Analyzed
          </span>
        </div>
        <p className="text-xs text-slate-400 ml-1">
          Type a descriptive paragraph of your academic background, certifications, technical skills, and past accomplishments. Our AI reads this to directly match your "For You" opportunities.
        </p>

        <textarea 
          value={qualificationsText}
          onChange={(e) => setQualificationsText(e.target.value)}
          rows={5}
          className={`w-full px-5 py-4 rounded-2xl ${inputBg} focus:ring-2 focus:ring-violet-400 focus:bg-transparent outline-none transition-all font-medium text-sm leading-relaxed`}
          placeholder="e.g. Second-year student studying Computer Science and Cognitive Science. Experience with React, Python, and statistical modeling. Awarded top 3 in Regional High School Hackathon 2024, CPR certified, and actively volunteering as an academic tutor in local youth programs..."
        />
      </div>

      {/* Save Button: "Update My Profile" */}
      <button 
        type="button"
        onClick={handleSave}
        className="w-full py-4 sm:py-5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-black text-base sm:text-lg rounded-3xl shadow-xl shadow-violet-900/10 transition-all transform hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
      >
        {saveSuccess ? (
          <>
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            <span>Profile Updated Successfully!</span>
          </>
        ) : (
          <span>Update My Profile</span>
        )}
      </button>
    </div>
  );
};

export default ProfileSection;
