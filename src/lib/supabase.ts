import { createClient, type Session, type User } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && key && !url.includes('your-project-ref') && !key.includes('your_key_here'));
export const supabase = isSupabaseConfigured ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

export type AuthResult = { user: User | null; session: Session | null; error?: string };

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { user: null, session: null, error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { user: data.user, session: data.session, error: error?.message };
}

export async function signUp(email: string, password: string, username: string, countryCode: string, language: string): Promise<AuthResult> {
  if (!supabase) return { user: null, session: null, error: 'Hesap bağlantısı hazır değil.' };
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, country_code: countryCode, language } },
  });
  return { user: data.user, session: data.session, error: error?.message };
}

export async function signOut(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
}

export async function sendPasswordReset(email: string): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const redirectTo = `${window.location.origin}/auth/callback`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  return error?.message;
}

export async function updatePassword(password: string): Promise<string | undefined> {
  if (!supabase) return 'Hesap bağlantısı hazır değil.';
  const { error } = await supabase.auth.updateUser({ password });
  return error?.message;
}

export function onAuthChange(callback: (session: Session | null) => void): (() => void) | undefined {
  if (!supabase) return undefined;
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
