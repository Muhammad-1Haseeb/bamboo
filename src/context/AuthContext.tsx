import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { UserRole, Profile } from '../types/database';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  role: UserRole;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  // Role preview for owner (e.g. previewing kitchen perspective)
  previewRole: UserRole | null;
  setPreviewRole: (role: UserRole | null) => void;
  setRole: (role: UserRole) => void;
  currentStaff: Profile | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);

  const fetchProfile = async (userId: string, attempt = 0): Promise<Profile | null> => {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        // Transient/network error: retry once before giving up.
        if (attempt < 1) {
          await new Promise((r) => setTimeout(r, 800));
          return fetchProfile(userId, attempt + 1);
        }
        console.warn('Failed to fetch user profile:', error.message);
        return null;
      }

      if (data) {
        const prof = data as Profile;
        if (!prof.is_active) {
          setProfile(null);
          return null;
        }
        setProfile(prof);
        return prof;
      }
      // No row found (not a staff profile).
      setProfile(null);
      return null;
    } catch (e) {
      if (attempt < 1) {
        await new Promise((r) => setTimeout(r, 800));
        return fetchProfile(userId, attempt + 1);
      }
      console.warn('Failed to fetch user profile:', e);
      return null;
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      // No Supabase configured: do not create any session. Require real auth.
      sessionStorage.removeItem('bamboo_staff_session');
      setProfile(null);
      setUser(null);
      setIsLoading(false);
      return;
    }

    // 1. Get initial Supabase session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        const prof = await fetchProfile(session.user.id);
        if (!prof || !prof.is_active || !['admin', 'waiter', 'kitchen'].includes(prof.role)) {
          await supabase!.auth.signOut();
          setUser(null);
          setProfile(null);
        }
        setIsLoading(false);
      } else {
        setProfile(null);
        setIsLoading(false);
      }
    });

    // 2. Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        const prof = await fetchProfile(session.user.id);
        if (!prof || !prof.is_active || !['admin', 'waiter', 'kitchen'].includes(prof.role)) {
          if (supabase) await supabase.auth.signOut();
          setUser(null);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!email.trim() || !password) {
      return { error: new Error('Please enter both email and password.') };
    }

    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error('Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to sign in.') };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: new Error(error.message) };
    }

    if (data.user) {
      const fetched = await fetchProfile(data.user.id);
      if (!fetched || !fetched.is_active || !['admin', 'waiter', 'kitchen'].includes(fetched.role)) {
        await supabase.auth.signOut();
        setUser(null);
        setProfile(null);
        return {
          error: new Error('Access Denied: This account is registered as a customer and does not have staff or owner access.'),
        };
      }
    }

    return { error: null };
  };

  const signUp = async (email: string, password: string, fullName: string, phone?: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error('Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to register.') };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone?.trim(),
        },
      },
    });

    if (error) {
      return { error: new Error(error.message) };
    }

    if (data.user) {
      await fetchProfile(data.user.id);
    }

    return { error: null };
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    sessionStorage.removeItem('bamboo_staff_session');
    setUser(null);
    setProfile(null);
    setPreviewRole(null);
  };

  // STRICT: Role defaults to customer if profile is null. NEVER default to admin!
  const effectiveRole: UserRole = previewRole || profile?.role || 'customer';
  const isAuthenticated = Boolean(user || profile);
  const isStaff = Boolean(profile && ['admin', 'waiter', 'kitchen'].includes(effectiveRole));
  const isAdmin = Boolean(profile && effectiveRole === 'admin');

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: effectiveRole,
        isAuthenticated,
        isAdmin,
        isStaff,
        isLoading,
        signIn,
        signUp,
        signOut,
        previewRole,
        setPreviewRole,
        setRole: (r: UserRole) => setPreviewRole(r),
        currentStaff: profile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
