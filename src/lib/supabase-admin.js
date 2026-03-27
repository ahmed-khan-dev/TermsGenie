import { createClient } from '@supabase/supabase-js';

// Create a Supabase client with the service role key for admin tasks
// This should ONLY be used in server environments (API routes, server actions)
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
