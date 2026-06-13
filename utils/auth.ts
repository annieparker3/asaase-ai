import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';

const LEGACY_SESSION_KEY = 'earth-auth-session';
const LEGACY_USERS_KEY = 'earth-users';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

function clearLegacyAuth(): void {
  localStorage.removeItem(LEGACY_SESSION_KEY);
  localStorage.removeItem(LEGACY_USERS_KEY);
}

function mapUser(user: User): AuthUser {
  const metadata = user.user_metadata || {};
  const name =
    metadata.full_name ||
    metadata.name ||
    user.email?.split('@')[0] ||
    'User';

  return {
    id: user.id,
    email: user.email || '',
    name,
  };
}

export async function getSession(): Promise<Session | null> {
  if (!isSupabaseConfigured) return null;

  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getAuthUser(): Promise<AuthUser | null> {
  const session = await getSession();
  return session?.user ? mapUser(session.user) : null;
}

export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession();
  return !!session?.user;
}

export async function getAccessToken(): Promise<string | null> {
  const session = await getSession();
  return session?.access_token ?? null;
}

export async function getAuthHeaders(): Promise<HeadersInit> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('You must be signed in to use the AI chat.');
  }

  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function signUp(email: string, password: string, name: string) {
  return supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
    },
  });
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signInWithGoogle() {
  const redirectTo = `${window.location.origin}/auth.html`;
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
}

export async function resetPassword(email: string) {
  const redirectTo = `${window.location.origin}/auth.html`;
  return supabase.auth.resetPasswordForEmail(email, { redirectTo });
}

export async function logout(): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.auth.signOut();
  }
  clearLegacyAuth();
}

export function redirectToAuth(): void {
  window.location.href = '/auth.html';
}

export function redirectToApp(): void {
  window.location.href = '/app.html';
}

export function redirectToLanding(): void {
  window.location.href = '/';
}

export function onAuthStateChange(callback: (session: Session | null) => void) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
}

export function mapSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Invalid email or password.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists.';
  }
  if (lower.includes('password')) {
    return 'Password must be at least 6 characters.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email before signing in.';
  }

  return message;
}
