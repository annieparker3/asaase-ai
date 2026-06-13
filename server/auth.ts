import { createClient } from '@supabase/supabase-js';

export interface VerifiedUser {
  id: string;
  email: string;
}

export function getBearerToken(req: {
  headers?: Record<string, string | string[] | undefined>;
}): string | null {
  const raw = req.headers?.authorization || req.headers?.Authorization;
  if (!raw || typeof raw !== 'string' || !raw.startsWith('Bearer ')) {
    return null;
  }
  return raw.slice(7);
}

export async function verifyRequestAuth(
  req: { headers?: Record<string, string | string[] | undefined> },
  supabaseUrl: string,
  supabaseAnonKey: string
): Promise<VerifiedUser | null> {
  const token = getBearerToken(req);
  if (!token || !supabaseUrl || !supabaseAnonKey) return null;

  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) return null;

  return {
    id: user.id,
    email: user.email || '',
  };
}
