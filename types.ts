
export enum OpportunityType {
  INTERNSHIP = 'Internship',
  SCHOLARSHIP = 'Scholarship',
  COMPETITION = 'Competition',
  VOLUNTEER = 'Volunteer',
  JOB = 'Job',
  WORKSHOP = 'Workshop',
  COURSE = 'Course',
  FELLOWSHIP = 'Fellowship',
  MENTORSHIP = 'Mentorship'
}

export type AppLanguage = 'en' | 'ar';

export interface UserProfile {
  name: string;
  age: number;
  gender: string;
  location: string;
  qualifications: string[];
  hobbies: string[]; 
  otherInterests: string;
  interests: string[];
  extracurriculars: string[];
  desiredTypes: OpportunityType[];
  notificationsEnabled: boolean;
  onboardingComplete: boolean;
  theme: 'pastel-mix' | 'warm' | 'cool';
  darkMode: boolean;
  privacyMode: boolean;
  language?: AppLanguage;
}

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  type: OpportunityType;
  summary: string;
  eligibility: string;
  deadline: string;
  link: string;
  location: string;
  tags: string[];
  isScouted?: boolean;
  sourceUrl?: string;
  sourceTitle?: string;
}

export interface RecommendationResponse {
  recommendedIds: string[];
  explanation: string;
}
