import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://hqzmmgfaxkqovzbcdcfl.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhxem1tZ2ZheGtxb3Z6YmNkY2ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI2NTk2NTksImV4cCI6MjA4ODIzNTY1OX0.Qdv9EDNmawloseRaj1HaDx37XfWssc5zl-YBGcOspfg';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const getQuizImageUrl = (path: string) => {
  // If no path provided, use the default logo path
  let purePath = path || 'site/logo.png';
  let query = '';
  
  if (purePath.includes('?')) {
    [purePath, query] = purePath.split('?');
  }

  // If it's already a full URL, check if it needs the /public/ fix
  if (purePath.startsWith('http')) {
    // Fix missing /public/ in Supabase storage URLs
    if (purePath.includes('/storage/v1/object/') && !purePath.includes('/storage/v1/object/public/')) {
      purePath = purePath.replace('/storage/v1/object/', '/storage/v1/object/public/');
    }
    // Always append a fresh timestamp if requested for cache busting
    const finalQuery = query ? `${query}&t=${Date.now()}` : `t=${Date.now()}`;
    return `${purePath}?${finalQuery}`;
  }
  
  // Manually construct the URL to ensure /public/ is included as requested
  const baseUrl = supabaseUrl.replace(/\/$/, '');
  const cleanPath = purePath.replace(/^\//, '');
  const publicUrl = `${baseUrl}/storage/v1/object/public/quiz-images/${cleanPath}`;
  
  // Always append a fresh timestamp for cache busting
  const finalQuery = query ? `${query}&t=${Date.now()}` : `t=${Date.now()}`;
  return `${publicUrl}?${finalQuery}`;
};

// Quiz Data Management (New Primary Source)
export const fetchLatestQuizData = async () => {
  try {
    const { data, error } = await supabase
      .from('quiz_data')
      .select('data')
      .eq('id', 'latest_quiz')
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data.data;
  } catch (error) {
    console.error('Error fetching latest quiz data:', error);
    return null;
  }
};

export const saveLatestQuizData = async (quizData: any) => {
  try {
    const { error } = await supabase
      .from('quiz_data')
      .upsert({ 
        id: 'latest_quiz', 
        data: quizData, 
        updated_at: new Date().toISOString() 
      }, { onConflict: 'id' });

    if (error) {
      console.error('Supabase saveLatestQuizData error:', error);
      throw error;
    }
    return true;
  } catch (error) {
    console.error('Error saving latest quiz data:', error);
    return false;
  }
};

// Site Settings Management (Updated to use quiz_data if available)
export const fetchSiteSettings = async () => {
  try {
    // Try new source first
    const fullData = await fetchLatestQuizData();
    if (fullData && fullData.config) {
      return fullData.config;
    }

    // Fallback to old settings table (deprecated)
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('id', 'site-config')
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data.config;
  } catch (error) {
    console.error('Error fetching site settings:', error);
    return null;
  }
};

export const saveSiteSettings = async (config: any) => {
  try {
    // Fetch existing data to preserve questions
    const existingData = await fetchLatestQuizData() || {};
    const newData = {
      ...existingData,
      config: config,
      timestamp: new Date().toISOString()
    };
    return await saveLatestQuizData(newData);
  } catch (error) {
    console.error('Error saving site settings:', error);
    return false;
  }
};

// Sync URL Management
export const fetchSyncUrl = async () => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('id', 'sync-config')
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data.config?.url;
  } catch (error) {
    console.error('Error fetching sync URL:', error);
    return null;
  }
};

export const saveSyncUrl = async (url: string) => {
  try {
    const { error } = await supabase
      .from('settings')
      .upsert({ 
        id: 'sync-config', 
        config: { url }, 
        updated_at: new Date().toISOString() 
      }, { onConflict: 'id' });

    if (error) {
      console.error('Supabase saveSyncUrl error:', error);
      throw error;
    }
    return true;
  } catch (error) {
    console.error('Error saving sync URL:', error);
    return false;
  }
};

// Quiz Questions Management (Updated to use quiz_data)
export const fetchQuizQuestions = async () => {
  try {
    const fullData = await fetchLatestQuizData();
    if (fullData && fullData.questions) {
      return fullData.questions;
    }
    return null;
  } catch (error) {
    console.error('Error fetching quiz questions:', error);
    return null;
  }
};

export const saveQuizQuestions = async (questions: any) => {
  try {
    // Fetch existing data to preserve config
    const existingData = await fetchLatestQuizData() || {};
    const newData = {
      ...existingData,
      questions: questions,
      timestamp: new Date().toISOString()
    };
    return await saveLatestQuizData(newData);
  } catch (error) {
    console.error('Error saving quiz questions:', error);
    return false;
  }
};
