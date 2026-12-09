"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import AppNav from "./AppNav";

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, profile, loading, configurationError } = useAuth();
  const isLoginPage = pathname === "/login";

  useEffect(() => {
    if (!isLoginPage && !loading && !session) router.replace("/login");
  }, [isLoginPage, loading, router, session]);

  if (isLoginPage) return children;
  if (configurationError) {
    return (
      <main className="auth-message">
        <h1>Conecta Supabase</h1>
        <p>{configurationError}</p>
        <p>Configura esas variables y reinicia el servidor. No uses una clave service_role en el navegador.</p>
      </main>
    );
  }
  if (loading || !session) {
    return <main className="auth-message">Comprobando sesión...</main>;
  }
  if (!profile) {
    return (
      <main className="auth-message">
        <h1>Perfil no disponible</h1>
        <p>Ejecuta la migración de autenticación en Supabase y vuelve a iniciar sesión.</p>
      </main>
    );
  }

  return (
    <>
      <AppNav />
      <main className="app-main">{children}</main>
    </>
  );
}
