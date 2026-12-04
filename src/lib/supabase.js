import { createClient } from '@supabase/supabase-js';

// ඔබේ Supabase Project එකේ URL සහ ANON KEY එක පහත උදෘත පාඨ (" ") ඇතුළට දමන්න
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hacgqygvwcearzjtxzaw.supabase.co/rest/v1/";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_oMZKAo-9wVYdqiyUpXO0Fg_gJNc1ec7";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
