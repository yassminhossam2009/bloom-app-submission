import React, { useState } from 'react';
import { Opportunity, OpportunityType } from '../types';
import { X, Calendar, MapPin, Tag, Globe, Briefcase, Plus, Link as LinkIcon, Database, Info } from 'lucide-react';

interface AddOpportunityModalProps {
  onClose: () => void;
  onSave: (opportunity: Opportunity) => Promise<void>;
  darkMode: boolean;
}

const AddOpportunityModal: React.FC<AddOpportunityModalProps> = ({ onClose, onSave, darkMode }) => {
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [type, setType] = useState<OpportunityType>(OpportunityType.INTERNSHIP);
  const [summary, setSummary] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [deadline, setDeadline] = useState('');
  const [link, setLink] = useState('');
  const [location, setLocation] = useState('');
  const [sourceTitle, setSourceTitle] = useState('Added Custom');
  const [tagsInput, setTagsInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !organization.trim() || !summary.trim()) {
      setErrorMsg('Please fill in the required fields: Title, Organization, and Description.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    // Parse Comma Separated Tags
    const tags = tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== '');

    const newOpp: Opportunity = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      organization: organization.trim(),
      type,
      summary: summary.trim(),
      eligibility: eligibility.trim() || 'Open to all students',
      deadline: deadline.trim() || 'Ongoing / Always Active',
      link: link.trim().startsWith('http') ? link.trim() : link.trim() ? `https://${link.trim()}` : '#',
      location: location.trim() || 'Remote / Online',
      tags: tags.length > 0 ? tags : [type, 'User added'],
      sourceTitle: sourceTitle.trim() || 'Custom Upload',
      sourceUrl: link.trim() || undefined,
      isScouted: true
    };

    try {
      await onSave(newOpp);
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save opportunity to database.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalBg = darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-100';
  const labelColor = darkMode ? 'text-slate-300' : 'text-slate-700';
  const inputBg = darkMode ? 'bg-slate-800/60 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800';
  const textColor = darkMode ? 'text-slate-100' : 'text-slate-800';
  const secondaryText = darkMode ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={onClose}></div>

      {/* Modal Container */}
      <div className={`${modalBg} w-full max-w-2xl rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in duration-300 border`}>
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-6 right-6 p-2 rounded-full transition-colors z-20 ${darkMode ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
        >
          <X className="h-5 w-5" />
        </button>

        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-8 md:p-10 space-y-6">
          <div className="flex items-center gap-4 mb-4">
            <div className={`p-4 rounded-2xl ${darkMode ? 'bg-violet-900/40 text-violet-400' : 'bg-violet-50 text-violet-600'}`}>
              <Database className="h-7 w-7" />
            </div>
            <div>
              <h2 className={`text-3xl font-black ${textColor} tracking-tight`}>Add Opportunity</h2>
              <p className={`text-sm ${secondaryText} font-medium`}>Save local or cloud records from websites or social media.</p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl text-sm font-bold flex items-center gap-2">
              <Info className="h-5 w-5 shrink-0" />
              {errorMsg}
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-2xl text-sm font-black flex items-center gap-2 animate-pulse">
              <Database className="h-5 w-5 animate-spin" />
              Opportunity Saved Successfully to Feed!
            </div>
          )}

          <div className="space-y-4">
            {/* Row 1: Title & Organization */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Opportunity Title *</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <Briefcase className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. summer internship, global competition"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={`pl-11 pr-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Organization / Host *</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <Globe className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Google, Red Cross, Stanford"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className={`pl-11 pr-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Category & Location */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Category Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as OpportunityType)}
                  className={`px-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                >
                  {Object.values(OpportunityType).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Location / Region</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Remote, Worldwide, New York"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className={`pl-11 pr-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                  />
                </div>
              </div>
            </div>

            {/* Row 3: Deadline & Source Platform */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Deadline / Timeframe</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <Calendar className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. August 2026, Ongoing"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className={`pl-11 pr-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Social Media / Web Source Name</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <Plus className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Instagram, LinkedIn, Discord"
                    value={sourceTitle}
                    onChange={(e) => setSourceTitle(e.target.value)}
                    className={`pl-11 pr-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                  />
                </div>
              </div>
            </div>

            {/* Row 4: Application / Social Post URL */}
            <div className="space-y-1.5">
              <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Post/Application URL</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <LinkIcon className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="e.g. instagram.com/p/your-post, linkedin.com/jobs/role-123"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  className={`pl-11 pr-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                />
              </div>
            </div>

            {/* Row 5: Eligibility Criteria & Tags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Eligibility Requirements</label>
                <input
                  type="text"
                  placeholder="e.g. Undergraduates, Science Students"
                  value={eligibility}
                  onChange={(e) => setEligibility(e.target.value)}
                  className={`px-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                />
              </div>

              <div className="space-y-1.5">
                <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Tags (comma separated)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <Tag className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. biology, python, youth award"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    className={`pl-11 pr-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
                  />
                </div>
              </div>
            </div>

            {/* Row 6: Description */}
            <div className="space-y-1.5">
              <label className={`text-xs font-black uppercase tracking-wider ${labelColor}`}>Detailed Description / Summary *</label>
              <textarea
                required
                rows={4}
                placeholder="Give a detailed description of the role, benefits, requirements, or copy-paste the social media announcement post here."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className={`px-4 py-3 rounded-xl w-full outline-none font-medium border-2 focus:border-violet-500 transition-all ${inputBg}`}
              />
            </div>
          </div>

          <div className="flex gap-4 pt-4 border-t border-slate-100/10 justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className={`px-6 py-4 rounded-2xl font-bold transition-all uppercase text-xs tracking-widest ${
                darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-4 bg-violet-600 hover:bg-violet-700 text-white font-black rounded-2xl shadow-lg hover:shadow-violet-200 hover:-translate-y-0.5 transition-all active:scale-95 text-xs uppercase tracking-widest flex items-center gap-2"
            >
              {isSubmitting ? 'Saving Opportunity...' : 'Save and Add to Feed'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddOpportunityModal;
