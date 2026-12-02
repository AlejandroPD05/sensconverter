"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/backend/client";

const MIN_PASSWORD = 8;

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < MIN_PASSWORD) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const { error: authError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (authError) {
        setError(
          authError.code === "INVALID_TOKEN"
            ? "El enlace ha caducado o no es válido. Solicita uno nuevo."
            : authError.message || "No se pudo guardar la contraseña. Inténtalo de nuevo.",
        );
        return;
      }
      setSuccess(true);
    } catch {
      setError("No se pudo conectar con el servicio de autenticación. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="callout callout-success" role="status">
        <p className="flex items-center gap-2 text-sm font-semibold text-[var(--success)]">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Contraseña actualizada
        </p>
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-[var(--fg-soft)]">
          Ya puedes iniciar sesión con tu nueva contraseña.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/login" className="btn btn-primary btn-sm">
            Iniciar sesión
          </Link>
          <Link href="/" className="btn btn-secondary btn-sm">
            Calculadora
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="reset-password" className="field-label">
          Nueva contraseña
        </label>
        <input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          className="field-input font-sans text-sm"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mínimo 8 caracteres"
        />
      </div>
      <div>
        <label htmlFor="reset-confirm" className="field-label">
          Repite la nueva contraseña
        </label>
        <input
          id="reset-confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          className="field-input font-sans text-sm"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          placeholder="Repite la contraseña"
        />
      </div>

      {error ? (
        <p className="callout callout-danger text-xs leading-relaxed" role="alert">
          {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {loading ? "Guardando…" : "Guardar nueva contraseña"}
      </Button>
    </form>
  );
}
