import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from '../data/types';
import { authErrorCode } from '../lib/authErrors';
import { uploadAvatar } from '../lib/avatar';
import { isConfigured, siteUrl, supabase } from '../lib/supabase';

export interface ProfileInput {
  displayName: string;
  username: string;
  bio: string;
  website: string;
  telegram: string;
  instagram: string;
}

/** Every action resolves to null on success or an error code the UI can translate. */
interface Ctx {
  enabled: boolean;
  loading: boolean;
  user: User | null;
  profile: Profile | null;
  recovery: boolean;
  isAdmin: boolean;
  signUp: (email: string, password: string, username: string, displayName: string) => Promise<{ error: string | null; needsConfirm: boolean }>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  sendReset: (email: string) => Promise<string | null>;
  setNewPassword: (password: string) => Promise<string | null>;
  saveProfile: (v: ProfileInput) => Promise<string | null>;
  changeAvatar: (file: File) => Promise<string | null>;
  /** Re-reads the own profile row (e.g. to pick up fresh follower counters). */
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<Ctx | null>(null);
const blank = (v: string): string | null => (v === '' ? null : v);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isConfigured);
  const [recovery, setRecovery] = useState(false);
  const user = session?.user ?? null;
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // Loaded in its own effect: calling the database from inside the auth callback can deadlock the client.
  useEffect(() => {
    if (!supabase || !userId) {
      setProfile(null);
      return;
    }
    let active = true;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setProfile((data as Profile | null) ?? null);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const signUp: Ctx['signUp'] = async (email, password, username, displayName) => {
    if (!supabase) return { error: 'disabled', needsConfirm: false };
    const free = await supabase.rpc('username_available', { u: username });
    if (free.error) return { error: authErrorCode(free.error), needsConfirm: false };
    if (free.data === false) return { error: 'username_taken', needsConfirm: false };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username, display_name: displayName }, emailRedirectTo: siteUrl() },
    });
    if (error) return { error: authErrorCode(error), needsConfirm: false };
    // With e-mail confirmation on, an already-registered address returns a user with no identities and no error.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return { error: 'user_already_exists', needsConfirm: false };
    }
    return { error: null, needsConfirm: !data.session };
  };

  const signIn: Ctx['signIn'] = async (email, password) => {
    if (!supabase) return 'disabled';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? authErrorCode(error) : null;
  };

  const signOut: Ctx['signOut'] = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setRecovery(false);
  };

  const sendReset: Ctx['sendReset'] = async (email) => {
    if (!supabase) return 'disabled';
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() });
    return error ? authErrorCode(error) : null;
  };

  const setNewPassword: Ctx['setNewPassword'] = async (password) => {
    if (!supabase) return 'disabled';
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return authErrorCode(error);
    setRecovery(false);
    return null;
  };

  const saveProfile: Ctx['saveProfile'] = async (v) => {
    if (!supabase || !userId) return 'disabled';
    const { data, error } = await supabase
      .from('profiles')
      .update({
        display_name: v.displayName,
        username: v.username,
        bio: blank(v.bio),
        website: blank(v.website),
        telegram: blank(v.telegram),
        instagram: blank(v.instagram),
      })
      .eq('id', userId)
      .select()
      .single();
    if (error) return authErrorCode(error);
    setProfile(data as Profile);
    return null;
  };

  const changeAvatar: Ctx['changeAvatar'] = async (file) => {
    if (!supabase || !userId) return 'disabled';
    const r = await uploadAvatar(userId, file, profile?.avatar_path);
    if ('error' in r) return r.error;
    setProfile(r.profile);
    return null;
  };

  const refreshProfile: Ctx['refreshProfile'] = async () => {
    if (!supabase || !userId) return;
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (data) setProfile(data as Profile);
  };

  return (
    <AuthContext.Provider value={{ enabled: isConfigured, loading, user, profile, recovery, isAdmin: profile?.role === 'admin', signUp, signIn, signOut, sendReset, setNewPassword, saveProfile, changeAvatar, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): Ctx {
  const c = useContext(AuthContext);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}
