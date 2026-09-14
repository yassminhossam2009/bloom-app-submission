
import { createClient } from '@supabase/supabase-js';
import { Opportunity, UserProfile } from '../types';

const getSupabaseConfig = () => {
  let url = '';
  let key = '';
  
  try {
    // @ts-ignore
    url = (typeof process !== 'undefined' && process.env) ? (process.env.SUPABASE_URL || '') : '';
  } catch (e) {}
  
  try {
    // @ts-ignore
    key = (typeof process !== 'undefined' && process.env) ? (process.env.SUPABASE_ANON_KEY || '') : '';
  } catch (e) {}

  // Fallback to import.meta.env if process.env is empty or not replaced
  if (!url) {
    try {
      // @ts-ignore
      url = (import.meta.env.VITE_SUPABASE_URL as string) || '';
    } catch (e) {}
  }
  if (!key) {
    try {
      // @ts-ignore
      key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';
    } catch (e) {}
  }

  return { url: url.trim(), key: key.trim() };
};

const { url, key } = getSupabaseConfig();

const isValidUrl = (urlString: string) => {
  if (!urlString) return false;
  if (urlString.includes('your_supabase_project_url_here') || urlString.includes('your_supabase_')) return false;
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
};

const isValidKey = (keyString: string) => {
  if (!keyString) return false;
  if (keyString.includes('your_supabase_anon_key_here') || keyString.includes('your_supabase_')) return false;
  return keyString.length > 10;
};

// Initialize Supabase only if credentials exist and are valid
export const supabase = (isValidUrl(url) && isValidKey(key)) 
  ? createClient(url, key) 
  : null;

/**
 * Fetches opportunities from Supabase table 'opportunities'
 */
export async function fetchOpportunitiesFromDB(): Promise<Opportunity[]> {
  if (!supabase) return [];
  
  const { data, error } = await supabase
    .from('opportunities')
    .select('*');
    
  if (error) {
    console.error("Error fetching opportunities from DB:", error);
    return [];
  }
  
  return data as Opportunity[];
}

/**
 * Saves a new custom opportunity to Supabase table 'opportunities'
 */
export async function addOpportunityToDB(opportunity: Opportunity): Promise<boolean> {
  if (!supabase) return false;
  
  const { error } = await supabase
    .from('opportunities')
    .insert([opportunity]);
    
  if (error) {
    console.error("Error saving opportunity to Supabase:", error);
    throw new Error(error.message || "Failed saving to database table.");
  }
  return true;
}

/**
 * Syncs the local user profile to Supabase table 'profiles'
 */
export async function syncProfileToDB(userId: string, profile: UserProfile) {
  if (!supabase) return;
  
  const { error } = await supabase
    .from('profiles')
    .upsert({ 
      id: userId, 
      data: profile, 
      updated_at: new Date().toISOString() 
    });
    
  if (error) {
    console.error("Error syncing profile to DB:", error);
  }
}

/**
 * Retrieves a profile from Supabase
 */
export async function getProfileFromDB(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null;
  
  const { data, error } = await supabase
    .from('profiles')
    .select('data')
    .eq('id', userId)
    .single();
    
  if (error || !data) return null;
  return data.data as UserProfile;
}
