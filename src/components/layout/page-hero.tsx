import type { ReactNode } from "react";

/** Page header shared by the content pages: the head, a rule, its line. */
export function PageHero({ lines, children }: { lines: string[]; children?: ReactNode }) {
  return (
    <section aria-labelledby="page-title">
      <div className="site-container grid gap-6 pb-14 pt-12 sm:pt-16 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:items-end">
        <h1 id="page-title" className="hero-title hero-title--page">
          {lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h1>
        {children ? (
          <div className="hero-lede max-w-md text-base leading-relaxed md:justify-self-end">
            {children}
          </div>
        ) : null}
      </div>
    </section>
  );
}
