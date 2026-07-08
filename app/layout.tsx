import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { BRAND } from "@/lib/brand.config";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} — Certification and provenance`,
    template: `%s — ${BRAND.name}`,
  },
  description: BRAND.tagline,
};

const brandVars = Object.entries(BRAND.colors)
  .map(([name, value]) => `--brand-${name}: ${value};`)
  .join(" ");

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable}`}>
      <head>
        <style>{`:root { ${brandVars} }`}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
