import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { SetupNotice } from "@/components/auth/setup-notice";
import { isBackendConfigured } from "@/lib/backend/config";

export const metadata: Metadata = { title: "Nueva contraseña" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const configured = isBackendConfigured;
  // El enlace del correo vuelve aquí con ?token= (o con ?error= si caducó).
  const token = first(params.token)?.trim();
  const validToken = token && !first(params.error) ? token : null;

  return (
    <AuthShell
      title="Nueva contraseña"
      subtitle="Elige una contraseña que no uses en otros servicios."
      footer={
        <p>
          <Link href="/login" className="font-semibold text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 hover:decoration-[var(--accent)]">
            Volver a iniciar sesión
          </Link>
        </p>
      }
    >
      {!configured ? (
        <SetupNotice />
      ) : validToken ? (
        <ResetPasswordForm token={validToken} />
      ) : (
        <div className="callout callout-warning" role="alert">
          <p className="text-sm font-semibold text-[var(--fg)]">
            El enlace no es válido o ha caducado
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-soft)]">
            Solicita un enlace nuevo desde la página de recuperación. Los
            enlaces caducan y solo pueden usarse una vez.
          </p>
          <Link href="/forgot-password" className="btn btn-secondary btn-sm mt-3">
            Pedir otro enlace
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
