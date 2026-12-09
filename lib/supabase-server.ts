import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export async function authenticateSupabaseRequest(request: Request) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return { configured: false as const, authenticated: false as const };
  if (!token) return { configured: true as const, authenticated: false as const };

  const client = createClient<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.getUser(token);
  return {
    configured: true as const,
    authenticated: !error && !!data.user,
  };
}
