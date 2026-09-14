
import React, { useState } from 'react';
import { UserProfile } from '../types';

interface ProfileSectionProps {
  profile: UserProfile;
  onSave: (profile: UserProfile) => void;
  darkMode?: boolean;
}

const ProfileSection: React.FC<ProfileSectionProps> = ({ profile, onSave, darkMode }) => {
  const [editedProfile, setEditedProfile] = useState<UserProfile>(profile);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditedProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleArrayChange = (field: keyof UserProfile, value: string) => {
    const array = value.split(',').map(s => s.trim()).filter(s => s !== '');
    setEditedProfile(prev => ({ ...prev, [field]: array }));
  };

  const toggleNotifications = () => {
    setEditedProfile(prev => ({ ...prev, notificationsEnabled: !prev.notificationsEnabled }));
  };

  const containerBg = darkMode ? 'bg-[#1e293b] border-slate-700' : 'bg-white border-slate-100';
  const inputBg = darkMode ? 'bg-slate-800/50 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-100 text-slate-800';
  const labelColor = darkMode ? 'text-slate-300' : 'text-slate-700';
  const titleColor = darkMode ? 'text-white' : 'text-slate-800';

  return (
    <div className={`${containerBg} rounded-[2.5rem] p-8 md:p-12 shadow-sm border max-w-3xl mx-auto transition-colors duration-500`}>
      <div className="flex flex-col items-center text-center mb-10">
        <div className={`w-24 h-24 rounded-full ${darkMode ? 'bg-slate-800' : 'bg-slate-100'} flex items-center justify-center text-slate-400 mb-6 border-4 border-sky-500/20 shadow-xl`}>
          <svg xmlns="http://www.w3.org/2000/svg" className="h-14 w-14" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
          </svg>
        </div>
        <h2 className={`text-4xl font-black ${titleColor} mb-2`}>Your Bloom Profile</h2>
        <p className="text-slate-500 font-medium">Customize how you appear and what you're looking for.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <div className="space-y-2">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>Full Name</label>
          <input 
            name="name"
            value={editedProfile.name}
            onChange={handleChange}
            className={`w-full px-5 py-3 rounded-2xl ${inputBg} focus:ring-2 focus:ring-sky-100 focus:bg-transparent focus:border-sky-300 outline-none transition-all font-medium`}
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
            className={`w-full px-5 py-3 rounded-2xl ${inputBg} focus:ring-2 focus:ring-sky-100 focus:bg-transparent focus:border-sky-300 outline-none transition-all font-medium`}
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>Location</label>
          <input 
            name="location"
            value={editedProfile.location}
            onChange={handleChange}
            className={`w-full px-5 py-3 rounded-2xl ${inputBg} focus:ring-2 focus:ring-sky-100 focus:bg-transparent focus:border-sky-300 outline-none transition-all font-medium`}
            placeholder="e.g. San Francisco, CA"
          />
        </div>
      </div>

      <div className="space-y-8 mb-10">
        <div className="space-y-2">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>Qualifications</label>
          <textarea 
            onChange={(e) => handleArrayChange('qualifications', e.target.value)}
            value={editedProfile.qualifications.join(', ')}
            className={`w-full px-5 py-3 rounded-2xl ${inputBg} focus:ring-2 focus:ring-sky-100 focus:bg-transparent focus:border-sky-300 outline-none transition-all h-24 font-medium`}
            placeholder="e.g. BSc Biology, Python, First Aid Certified"
          />
        </div>

        <div className="space-y-2">
          <label className={`text-sm font-bold ${labelColor} ml-1`}>Achievements & Hobbies</label>
          <textarea 
            onChange={(e) => handleArrayChange('extracurriculars', e.target.value)}
            value={editedProfile.extracurriculars.join(', ')}
            className={`w-full px-5 py-3 rounded-2xl ${inputBg} focus:ring-2 focus:ring-sky-100 focus:bg-transparent focus:border-sky-300 outline-none transition-all h-24 font-medium`}
            placeholder="e.g. Debate Club, Chess, Piano, Marathon Running"
          />
        </div>
      </div>

      <div className={`flex items-center justify-between p-6 ${darkMode ? 'bg-slate-800/80 border border-slate-700' : 'bg-slate-50'} rounded-3xl mb-10 transition-colors`}>
        <div>
          <h4 className={`font-bold ${titleColor}`}>Enable Insights</h4>
          <p className="text-sm text-slate-500">Allow AI to personalize your discovery feed.</p>
        </div>
        <button 
          onClick={toggleNotifications}
          className={`w-14 h-8 rounded-full transition-colors relative ${editedProfile.notificationsEnabled ? 'bg-sky-500' : 'bg-slate-300'}`}
        >
          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-sm ${editedProfile.notificationsEnabled ? 'left-7' : 'left-1'}`} />
        </button>
      </div>

      <button 
        onClick={() => onSave(editedProfile)}
        className="w-full py-5 bg-sky-500 hover:bg-sky-600 text-white font-black text-lg rounded-3xl shadow-xl shadow-sky-900/10 transition-all transform hover:-translate-y-1 active:scale-95"
      >
        Update My Tailored Feed
      </button>
    </div>
  );
};

export default ProfileSection;
