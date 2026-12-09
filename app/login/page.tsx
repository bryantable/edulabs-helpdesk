"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const {
    session,
    loading,
    configurationError,
    signIn,
    signUp,
    requestPasswordReset,
  } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (session && !loading) router.replace("/");
  }, [loading, router, session]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signup") {
        const message = await signUp(name.trim(), email.trim(), password);
        setNotice(message);
      } else if (mode === "forgot") {
        await requestPasswordReset(email.trim());
        setNotice("Si el correo está registrado, recibirás un enlace para restablecer la contraseña.");
      } else {
        await signIn(email.trim(), password);
        router.replace("/");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la solicitud.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="auth-logo"><Bot size={23} /></span>
        <p className="eyebrow">Edu Labs Help Desk</p>
        <h1>{mode === "signin" ? "Inicia sesión" : mode === "signup" ? "Crea tu cuenta" : "Recuperar contraseña"}</h1>
        <p className="auth-intro">
          {mode === "forgot"
            ? "Te enviaremos un enlace para crear una contraseña nueva."
            : "Ingresa para consultar tickets y conversar con soporte."}
        </p>
        {configurationError ? (
          <p className="auth-alert" role="alert">{configurationError} Añade las variables en `.env.local` y reinicia Next.js.</p>
        ) : (
          <form onSubmit={submit}>
            {mode === "signup" && <label>Nombre<input autoComplete="name" required minLength={2} value={name} onChange={(event) => setName(event.target.value)} /></label>}
            <label>Correo electrónico<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            {mode !== "forgot" && <label>Contraseña<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
            {error && <p className="auth-alert" role="alert">{error}</p>}
            {notice && <p className="auth-notice" role="status">{notice}</p>}
            <button className="primary-button auth-submit" disabled={busy}>
              {busy ? "Procesando..." : mode === "signin" ? "Iniciar sesión" : mode === "signup" ? "Crear cuenta" : "Enviar enlace"}
            </button>
          </form>
        )}
        {!configurationError && mode === "signin" && <button type="button" className="auth-switch" onClick={() => { setError(""); setNotice(""); setMode("forgot"); }}>
          ¿Olvidaste tu contraseña?
        </button>}
        {!configurationError && <button type="button" className="auth-switch" onClick={() => { setError(""); setNotice(""); setMode(mode === "signup" ? "signin" : mode === "forgot" ? "signin" : "signup"); }}>
          {mode === "signup" ? "Ya tengo cuenta" : mode === "forgot" ? "Volver a iniciar sesión" : "¿No tienes cuenta? Regístrate"}
        </button>}
        {mode !== "forgot" && <small className="auth-footnote">Las cuentas nuevas comienzan como solicitante. El rol de agente lo asigna un administrador en Supabase.</small>}
      </section>
    </main>
  );
}
