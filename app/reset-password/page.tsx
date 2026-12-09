"use client";

import Link from "next/link";
import { useState } from "react";
import { Bot } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function ResetPasswordPage() {
  const { session, loading, configurationError, updatePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setBusy(true);
    try {
      await updatePassword(password);
      setUpdated(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar la contraseña.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="auth-logo"><Bot size={23} /></span>
        <p className="eyebrow">Edu Labs Help Desk</p>
        <h1>Nueva contraseña</h1>
        <p className="auth-intro">Elige una contraseña nueva para tu cuenta.</p>
        {configurationError ? (
          <p className="auth-alert" role="alert">{configurationError}</p>
        ) : loading ? (
          <p className="auth-notice" role="status">Validando el enlace...</p>
        ) : updated ? (
          <>
            <p className="auth-notice" role="status">Tu contraseña se actualizó correctamente.</p>
            <Link className="primary-button auth-submit" href="/">Continuar a la aplicación</Link>
          </>
        ) : !session ? (
          <>
            <p className="auth-alert" role="alert">El enlace no es válido o venció. Solicita uno nuevo.</p>
            <Link className="auth-switch" href="/login">Volver a iniciar sesión</Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <label>
              Contraseña nueva
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <label>
              Repite la contraseña
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </label>
            {error && <p className="auth-alert" role="alert">{error}</p>}
            <button className="primary-button auth-submit" disabled={busy}>
              {busy ? "Guardando..." : "Actualizar contraseña"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
