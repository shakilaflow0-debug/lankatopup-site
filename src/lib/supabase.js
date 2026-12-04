import { createClient } from '@supabase/supabase-js';

// ඔබේ Supabase Project එකේ URL සහ ANON KEY එක පහත උදෘත පාඨ (" ") ඇතුළට දමන්න
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "ඔබේ_SUPABASE_URL_එක_මෙතනට_දමන්න";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "ඔබේ_SUPABASE_ANON_KEY_එක_මෙතනට_දමන්න";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
