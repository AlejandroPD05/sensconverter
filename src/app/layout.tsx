import type { Metadata, Viewport } from "next";
import { ViewTransition } from "react";
import { JetBrains_Mono, Onest, Syne } from "next/font/google";
import "./globals.css";
import { SiteHeader, MobileNav } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { brand, siteUrl } from "@/lib/brand";
import { DEFAULT_THEME, themeBootScript } from "@/lib/theme";

// Terrazzo: Syne para los titulares, Onest para el texto y JetBrains Mono
// solo para cifras y medidas. next/font las sirve desde el propio dominio.
const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["700"],
});

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500"],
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
  themeColor: "#110f0d",
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      data-scroll-behavior="smooth"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={`${syne.variable} ${onest.variable} ${jetbrainsMono.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-[var(--surface)] focus:shadow-md focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--fg)]"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="main" className="relative z-10">
          <ViewTransition default="page">{children}</ViewTransition>
        </main>
        <SiteFooter />
        <MobileNav />
      </body>
    </html>
  );
}
