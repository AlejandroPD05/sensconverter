"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/backend/client";

type Mode = "login" | "register" | "forgot";

// Códigos de error de Better Auth (Neon Auth) traducidos para la interfaz.
const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Correo o contraseña incorrectos.",
  EMAIL_NOT_VERIFIED:
    "Confirma tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.",
  USER_ALREADY_EXISTS: "Ya existe una cuenta con ese correo. Prueba a iniciar sesión.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "Ya existe una cuenta con ese correo. Prueba a iniciar sesión.",
  PASSWORD_TOO_SHORT: "La contraseña debe tener al menos 8 caracteres.",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga.",
  INVALID_EMAIL: "Introduce un correo electrónico válido.",
  USER_NOT_FOUND: "No existe ninguna cuenta con ese correo.",
  TOO_MANY_REQUESTS:
    "Demasiados intentos seguidos. Espera unos minutos y vuelve a intentarlo.",
};

function translate(error: { code?: string; message?: string; status?: number }): string {
  if (error.code && messages[error.code]) return messages[error.code];
  if (error.status === 429) return messages.TOO_MANY_REQUESTS;
  if (error.status === 503) {
    return "Las cuentas no están configuradas en este entorno. La calculadora sigue funcionando sin cuenta.";
  }
  return error.message || "No se pudo completar la operación. Inténtalo de nuevo.";
}

const MIN_PASSWORD = 8;

export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !email.includes("@")) {
      setError("Introduce un correo electrónico válido.");
      return;
    }

    if (mode !== "forgot" && password.length < MIN_PASSWORD) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
      return;
    }

    if (mode === "register" && password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error: authError } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (authError) {
          setError(translate(authError));
          return;
        }
        router.push(next);
        router.refresh();
        return;
      }

      if (mode === "register") {
        const trimmed = email.trim();
        const { error: authError } = await authClient.signUp.email({
          email: trimmed,
          password,
          name: trimmed.split("@")[0] ?? trimmed,
        });
        if (authError) {
          setError(translate(authError));
          return;
        }
        router.push(next);
        router.refresh();
        return;
      }

      const { error: authError } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (authError) {
        setError(translate(authError));
        return;
      }
      setSuccess(
        "Si existe una cuenta con ese correo, recibirás un enlace para restablecer la contraseña.",
      );
    } catch {
      setError("No se pudo conectar con el servicio de autenticación. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="auth-email" className="field-label">
          Correo electrónico
        </label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          required
          className="field-input font-sans text-sm"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="tu@correo.com"
          aria-invalid={error ? true : undefined}
        />
      </div>

      {mode !== "forgot" ? (
        <div>
          <div className="field-label">
            <label htmlFor="auth-password">Contraseña</label>
            {mode === "login" ? (
              <Link
                href="/forgot-password"
                className="text-xs font-normal tracking-normal text-[var(--fg-soft)] underline decoration-[var(--line-strong)] underline-offset-4 hover:decoration-[var(--accent)]"
              >
                ¿La olvidaste?
              </Link>
            ) : null}
          </div>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required
              minLength={MIN_PASSWORD}
              className="field-input font-sans text-sm"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mínimo 8 caracteres"
              aria-invalid={error ? true : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute inset-y-0 right-2 grid w-9 place-items-center text-[var(--faint)] transition-colors hover:text-[var(--fg)]"
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      ) : null}

      {mode === "register" ? (
        <div>
          <label htmlFor="auth-confirm" className="field-label">
            Repite la contraseña
          </label>
          <input
            id="auth-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            className="field-input font-sans text-sm"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Repite la contraseña"
            aria-invalid={error ? true : undefined}
          />
        </div>
      ) : null}

      {error ? (
        <p className="callout callout-danger text-xs leading-relaxed" role="alert">
          {error}
        </p>
      ) : null}

      {success ? (
        <p className="callout callout-success text-xs leading-relaxed" role="status">
          {success}
        </p>
      ) : null}

      <Button type="submit" variant="primary" className="w-full" disabled={loading}>
        {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {mode === "login"
          ? loading
            ? "Entrando…"
            : "Iniciar sesión"
          : mode === "register"
            ? loading
              ? "Creando cuenta…"
              : "Crear cuenta"
            : loading
              ? "Enviando…"
              : "Enviar enlace"}
      </Button>
    </form>
  );
}
