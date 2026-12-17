import type { Metadata, Viewport } from "next";
import { ViewTransition } from "react";
import { Geist_Mono, Instrument_Sans, Unbounded } from "next/font/google";
import "./globals.css";
import { SiteHeader, MobileNav } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { brand, siteUrl } from "@/lib/brand";
import { DEFAULT_THEME, themeBootScript } from "@/lib/theme";

// Retícula: Unbounded para titulares y la cifra del resultado, Instrument Sans
// para el texto y Geist Mono para cifras y medidas. next/font las sirve desde
// el propio dominio, así que la CSP no necesita orígenes externos.
const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${brand.name} — Conversor de sensibilidad y cm/360`,
    template: `%s · ${brand.name}`,
  },
  description: brand.description,
  applicationName: brand.name,
  keywords: [
    "sensibilidad",
    "conversor de sensibilidad",
    "cm/360",
    "eDPI",
    "mouse sensitivity",
    "CS2",
    "Valorant",
    "Apex Legends",
  ],
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: brand.name,
    title: `${brand.name} — Conversor de sensibilidad`,
    description: brand.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${brand.name} — Conversor de sensibilidad`,
    description: brand.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0f14",
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={`${unbounded.variable} ${instrumentSans.variable} ${geistMono.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--accent)] focus:text-[var(--on-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="main" className="relative z-10">
          <ViewTransition default="page">{children}</ViewTransition>
        </main>
        <SiteFooter />
        <MobileNav />
        <SmoothScroll />
      </body>
    </html>
  );
}
