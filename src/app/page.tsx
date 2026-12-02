import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/calculator/calculator";
import { GlobalConverter } from "@/components/global/global-converter";
import { HeroScope } from "@/components/home/hero-scope";
import { games } from "@/lib/games/registry";
import { getProfile } from "@/lib/db/profiles";
import { getCurrentUser } from "@/lib/supabase/server";
import { brand } from "@/lib/brand";
import { formatMeasure } from "@/lib/format";

export const metadata: Metadata = {
  title: "Conversor de sensibilidad y cm/360",
  description: brand.description,
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const profile = user ? await getProfile(user.id) : null;
  const initialDpi =
    first(params.dpi) ??
    (profile?.default_dpi !== null && profile?.default_dpi !== undefined
      ? String(profile.default_dpi)
      : undefined);
  const verified = games.filter((game) => game.verification === "verified").length;
  const experimental = games.filter(
    (game) => game.verification === "experimental",
  ).length;
  const pending = games.length - verified - experimental;
  const accountDeleted = first(params.cuenta) === "eliminada";

  return (
    <div className="relative">
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="site-container home-hero__grid">
          <div>
            <h1 id="hero-title" className="hero-title">
              La misma mano,
              <br />
              otro juego.
            </h1>
            <p className="lead home-hero__lede">
              Tu sensibilidad de un shooter a otro, medida en centímetros por giro.
            </p>
            <div className="home-hero__actions">
              <Link href="#calculator" className="btn btn-primary">
                Convertir ahora
              </Link>
              <Link href="/games" className="btn btn-secondary">
                Ver los juegos
              </Link>
            </div>
          </div>
          <div className="hidden sm:block">
            <HeroScope />
          </div>
        </div>
      </section>

      <section className="home-section home-section--tight" aria-label="Calculadora">
        <div className="site-container">
          {accountDeleted ? (
            <p className="callout callout-success mb-6 text-sm" role="status">
              Tu cuenta y tus perfiles se han eliminado. La calculadora sigue
              disponible sin registro.
            </p>
          ) : null}
          <div id="calculator" className="scroll-mt-24">
            <Calculator
              canSave={Boolean(user)}
              initial={{
                sourceGameId: first(params.game),
                targetGameId: first(params.target),
                sensitivity: first(params.sens),
                dpi: initialDpi,
              }}
            />
          </div>
        </div>
      </section>

      <section className="home-section scroll-mt-28" aria-labelledby="global-home-title">
        <div className="site-container">
          <div className="home-head">
            <h2 id="global-home-title">Referencia global</h2>
            <div className="home-head__side">
              <p className="lead">Parte de centímetros, no del número de un slider.</p>
              <Link href="/global" className="btn btn-ghost btn-sm">
                Abrir herramienta completa
              </Link>
            </div>
          </div>
          <GlobalConverter
            canSave={Boolean(user)}
            initialCm360={profile?.global_cm360 ?? undefined}
            initialDpi={profile?.default_dpi ?? undefined}
            variant="compact"
          />
        </div>
      </section>

      <section className="band" aria-labelledby="library-title">
        <div className="site-container">
          <div className="home-head">
            <h2 id="library-title">Biblioteca</h2>
            <div className="home-head__side">
              <span />
              <Link href="/games" className="table-link">
                Ver todos
              </Link>
            </div>
          </div>

          <div className="figures">
            <div>
              <span className="figures__value is-signal">{verified}</span>
              <span className="figures__label">juegos verificados</span>
            </div>
            <div>
              <span className="figures__value">{experimental}</span>
              <span className="figures__label">experimental</span>
            </div>
            <div>
              <span className="figures__value">{pending}</span>
              <span className="figures__label">pendientes de fórmula</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <caption className="sr-only">
                Juegos con constante de yaw documentada
              </caption>
              <thead>
                <tr>
                  <th scope="col">Juego</th>
                  <th scope="col">Constante</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="text-right">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                {games.slice(0, 6).map((game) => {
                  const convertible =
                    Boolean(game.yaw) && game.verification !== "pending";
                  return (
                    <tr key={game.id}>
                      <td className="game-name">{game.shortName}</td>
                      <td className="mono">
                        {game.yaw ? formatMeasure(game.yaw, 4) : "—"}
                      </td>
                      <td>
                        <span
                          className={
                            game.verification === "verified"
                              ? "badge badge-success"
                              : game.verification === "experimental"
                                ? "badge badge-warning"
                                : "badge"
                          }
                        >
                          {game.verification === "verified"
                            ? "Verificado"
                            : game.verification === "experimental"
                              ? "Experimental"
                              : "Pendiente"}
                        </span>
                      </td>
                      <td className="text-right">
                        {convertible ? (
                          <Link
                            href={`/?game=${encodeURIComponent(game.id)}`}
                            className="table-link"
                          >
                            Convertir
                          </Link>
                        ) : (
                          <Link
                            href="/methodology#limites"
                            className="table-link is-warning"
                          >
                            Por qué no
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="method-title">
        <div className="site-container">
          <div className="method">
            <h2 id="method-title">¿De dónde salen estos números?</h2>
            <div className="method__body">
              <p className="lead text-[var(--muted)]">
                La metodología explica la fórmula, la diferencia entre distancia
                360°, focal length y distancia de monitor, y por qué dos juegos con
                el mismo cm/360 no se sienten idénticos.
              </p>
              <div className="method__actions">
                <Link href="/methodology" className="btn btn-primary">
                  Leer la metodología
                </Link>
                <span className="text-sm text-[var(--muted)]">
                  Sin promesas de precisión perfecta
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
