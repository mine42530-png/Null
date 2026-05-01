import { createClient } from '@supabase/supabase-js';

const urlCandidate = import.meta.env.VITE_SUPABASE_URL;
const keyCandidate = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isValidUrl = (url: any): boolean => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const supabaseUrl = isValidUrl(urlCandidate) ? urlCandidate : 'https://anwmekssrzdqmnjbufno.supabase.co';
const supabaseAnonKey = (keyCandidate && typeof keyCandidate === 'string' && keyCandidate.trim() !== '' && keyCandidate !== 'undefined') ? keyCandidate.trim() : 'sb_publishable_KEXnIjGfgQBO1C4tQIWxwA_dqTrR7S7';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
