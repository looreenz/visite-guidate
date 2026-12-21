import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { lingua as linguaRadice } from "next/root-params";
import { ConLingua } from "@/components/i18n/Lingua";
import { isLingua, LINGUE } from "@/lib/i18n/lingue";
import "../globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export function generateStaticParams() {
  return LINGUE.map((lingua) => ({ lingua }));
}

const DESCRIZIONE = {
  it: "Guida AI per la visita dell'immobile",
  es: "Guía con IA para visitar el inmueble",
  en: "AI guide for the property viewing",
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const lingua = await linguaRadice();
  return {
    title: "Visite guidate",
    description: isLingua(lingua) ? DESCRIZIONE[lingua] : DESCRIZIONE.it,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

/** Le pagine pubbliche, in italiano, spagnolo o inglese (/it, /es, /en). */
export default async function RootLayout({ children }: LayoutProps<"/[lingua]">) {
  const lingua = await linguaRadice();
  if (!isLingua(lingua)) notFound();
  return (
    <html lang={lingua} className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-stone-50">
        <ConLingua lingua={lingua}>{children}</ConLingua>
      </body>
    </html>
  );
}
