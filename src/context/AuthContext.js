'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { normalizePlan } from '@/lib/entitlements';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (activeUser) => {
    if (!activeUser) {
      setProfile(null);
      return;
    }

    try {
      const res = await fetch('/api/profile', { cache: 'no-store' });
      const data = await res.json();

      if (res.ok && data.profile) {
        setProfile({
          ...data.profile,
          plan: normalizePlan(data.profile.plan),
        });
      } else {
        console.warn('Could not load user profile:', data.error);
        setProfile({
          id: activeUser.id,
          full_name: activeUser.user_metadata?.full_name || null,
          plan: 'free',
        });
      }
    } catch (error) {
      console.error('Profile request failed:', error);
      setProfile({
        id: activeUser.id,
        full_name: activeUser.user_metadata?.full_name || null,
        plan: 'free',
      });
    }
  };

  useEffect(() => {
    // Check active sessions and sets the user
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const activeUser = session?.user ?? null;
      setUser(activeUser);
      await loadProfile(activeUser);
      setLoading(false);
    };

    checkUser();

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const activeUser = session?.user ?? null;
        setUser(activeUser);
        await loadProfile(activeUser);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Will be passed down to contexts
  const value = {
    user,
    profile,
    plan: normalizePlan(profile?.plan),
    loading,
    logout: async () => {
      setProfile(null);
      setUser(null);
      const { error } = await supabase.auth.signOut();
      if (error) {
        throw error;
      }
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  return useContext(AuthContext);
};
