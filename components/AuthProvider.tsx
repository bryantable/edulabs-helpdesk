"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import type { Profile } from "@/lib/database.types";
import { getSupabaseClient } from "@/lib/supabase";

type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  configurationError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<string>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const client = getSupabaseClient();
  const configurationError = client
    ? null
    : "Faltan NEXT_PUBLIC_SUPABASE_URL y una clave pública de Supabase en .env.local.";

  const loadProfile = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    if (!nextSession || !client) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const { data, error } = await client
      .from("profiles")
      .select("*")
      .eq("id", nextSession.user.id)
      .single();
    if (error) {
      setProfile(null);
      console.error("Could not load the signed-in profile:", error.message);
    } else {
      setProfile(data);
    }
    setLoading(false);
  }, [client]);

  useEffect(() => {
    if (!client) {
      queueMicrotask(() => setLoading(false));
      return;
    }
    let active = true;
    void client.auth.getSession().then(({ data, error }) => {
      if (error) console.error("Could not restore the Supabase session:", error.message);
      if (active) void loadProfile(data.session);
    });
    const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
      queueMicrotask(() => {
        if (active) void loadProfile(nextSession);
      });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client, loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!client) throw new Error(configurationError ?? "Supabase no está configurado.");
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, [client, configurationError]);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    if (!client) throw new Error(configurationError ?? "Supabase no está configurado.");
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) throw new Error(error.message);
    return data.session
      ? "Cuenta creada. Ya puedes usar el sistema."
      : "Cuenta creada. Confirma tu correo para iniciar sesión.";
  }, [client, configurationError]);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!client) throw new Error(configurationError ?? "Supabase no está configurado.");
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(error.message);
  }, [client, configurationError]);

  const updatePassword = useCallback(async (password: string) => {
    if (!client) throw new Error(configurationError ?? "Supabase no está configurado.");
    const { error } = await client.auth.updateUser({ password });
    if (error) throw new Error(error.message);
  }, [client, configurationError]);

  const signOut = useCallback(async () => {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw new Error(error.message);
  }, [client]);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        configurationError,
        signIn,
        signUp,
        requestPasswordReset,
        updatePassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return value;
}
