import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/calculator/calculator";
import { GlobalConverter } from "@/components/global/global-converter";
import { Reveal } from "@/components/motion/reveal";
import { games } from "@/lib/games/registry";
import { getProfile } from "@/lib/db/profiles";
import { getCurrentUser } from "@/lib/backend/server";
import { brand } from "@/lib/brand";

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

  const convertible = verified + experimental;

  return (
    <div className="relative">
      <section className="relative overflow-hidden" aria-labelledby="hero-title">
        <div
          aria-hidden="true"
          className="calc-grid-bg pointer-events-none absolute inset-x-0 top-0 h-[520px] [mask-image:radial-gradient(70%_80%_at_50%_0%,black,transparent)]"
        />
        <div className="site-container relative pb-6 pt-12 sm:pt-16">
          <Reveal onLoad className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div>
              <p data-reveal className="chip chip-accent mb-5 w-fit">
                {convertible} shooters · cálculo exacto a 15 cifras
              </p>
              <h1 id="hero-title" data-reveal className="hero-title">
                Tu puntería,
                <br />
                <span className="text-[var(--accent-fg)]">en cualquier juego.</span>
              </h1>
            </div>
            <p data-reveal className="lead lg:max-w-[38ch] lg:pb-2">
              Elige de dónde vienes y a dónde vas. Te damos el número exacto
              y te decimos cuánto se desvía al redondearlo.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="home-section--tight pt-2" aria-label="Calculadora">
        <div className="site-container">
          {accountDeleted ? (
            <p className="callout callout-success mb-6 text-sm" role="status">
              Tu cuenta y tus perfiles se han eliminado. La calculadora sigue
              disponible sin registro.
            </p>
          ) : null}
          <div id="calculator" className="scroll-mt-24 animate-fade-up">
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
        <Reveal className="site-container">
          <div className="home-head" data-reveal>
            <div className="grid gap-3">
              <span className="label">Todos a la vez</span>
              <h2 id="global-home-title">Un giro, todos tus juegos.</h2>
            </div>
            <div className="home-head__side">
              <p className="lead max-w-[34ch]">Fija tus centímetros por vuelta y lee el valor de cada juego.</p>
              <Link href="/global" className="btn btn-ghost btn-sm">
                Herramienta completa
              </Link>
            </div>
          </div>
          <div data-reveal>
          <GlobalConverter
            canSave={Boolean(user)}
            initialCm360={profile?.global_cm360 ?? undefined}
            initialDpi={profile?.default_dpi ?? undefined}
            variant="compact"
          />
          </div>
        </Reveal>
      </section>

      <section className="band" aria-labelledby="library-title">
        <Reveal className="site-container">
          <div className="home-head" data-reveal>
            <div className="grid gap-3">
              <span className="label">Biblioteca</span>
              <h2 id="library-title">Cada constante, con su fuente.</h2>
            </div>
            <div className="home-head__side">
              <Link href="/games" className="btn btn-secondary btn-sm">
                Ver los {games.length} juegos
              </Link>
            </div>
          </div>

          <div className="figures" data-reveal>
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

          <div className="mt-4 overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--surface)]" data-reveal>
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
                {games.slice(0, 8).map((game) => {
                  const convertible =
                    Boolean(game.yaw) && game.verification !== "pending";
                  return (
                    <tr key={game.id}>
                      <td className="game-name">{game.shortName}</td>
                      <td className="mono">
                        {game.yaw ? Number(game.yaw.toPrecision(6)) : "—"}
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
        </Reveal>
      </section>

      <section className="home-section" aria-labelledby="method-title">
        <Reveal className="site-container">
          <div className="method rounded-[var(--radius-xl)] border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end" data-reveal>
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
                  Sin constantes inventadas
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
