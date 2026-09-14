
import { Opportunity, OpportunityType } from './types';

export const INTERESTS_LIST = [
  "Coding", "AI", "Robotics", "Web Design", "Data Science", "Mathematics", "Physics", 
  "Biology", "Psychology", "History", "Philosophy", "Literature", "Journalism", 
  "Photography", "Film Making", "Graphic Design", "Fashion", "Music", "Acting", 
  "Debating", "Public Speaking", "Entrepreneurship", "Marketing", "Economics", "Law",
  "Football", "Basketball", "Tennis", "Swimming", "Cricket", "Volleyball", "Rugby", 
  "Padel", "Martial Arts", "Gymnastics", "Athletics", "Cycling", "Golf", "Baseball",
  "Yoga", "Meditation", "Cooking", "Gardening", "Hiking", "Community Service"
];

// Mock data removed as per user request
export const MOCK_OPPORTUNITIES: Opportunity[] = [];

export const PASTEL_PALETTE = {
  rose: { bg: 'bg-[#FFF1F2]', text: 'text-[#E11D48]', border: 'border-[#FECDD3]', hover: 'hover:bg-[#FECDD3]', accent: '#E11D48' },
  emerald: { bg: 'bg-[#ECFDF5]', text: 'text-[#059669]', border: 'border-[#D1FAE5]', hover: 'hover:bg-[#D1FAE5]', accent: '#059669' },
  violet: { bg: 'bg-[#F5F3FF]', text: 'text-[#7C3AED]', border: 'border-[#DDD6FE]', hover: 'hover:bg-[#DDD6FE]', accent: '#7C3AED' },
  amber: { bg: 'bg-[#FFFBEB]', text: 'text-[#D97706]', border: 'border-[#FEF3C7]', hover: 'hover:bg-[#FEF3C7]', accent: '#D97706' },
  indigo: { bg: 'bg-[#EEF2FF]', text: 'text-[#4F46E5]', border: 'border-[#E0E7FF]', hover: 'hover:bg-[#E0E7FF]', accent: '#4F46E5' },
};

export const getTypeStyles = (type: OpportunityType) => {
  switch (type) {
    case OpportunityType.INTERNSHIP: return PASTEL_PALETTE.indigo;
    case OpportunityType.SCHOLARSHIP: return PASTEL_PALETTE.emerald;
    case OpportunityType.COMPETITION: return PASTEL_PALETTE.violet;
    case OpportunityType.VOLUNTEER: return PASTEL_PALETTE.rose;
    default: return PASTEL_PALETTE.amber;
  }
};
