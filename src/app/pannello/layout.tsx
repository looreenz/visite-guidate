import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { ConLingua } from "@/components/i18n/Lingua";
import { linguaPannello } from "@/lib/pannello/lingua";
import "../globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Visite guidate",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

/** La lingua scelta (cookie o browser) per tutto il pannello, server e browser. */
async function InLingua({ children }: { children: React.ReactNode }) {
  const lingua = await linguaPannello();
  return (
    <div lang={lingua} className="contents">
      <ConLingua lingua={lingua}>{children}</ConLingua>
    </div>
  );
}

/**
 * Il pannello dell'agenzia, con un layout radice tutto suo. La lingua si legge a ogni
 * richiesta (cookie o browser), quindi tutto il pannello sta in un confine Suspense:
 * è comunque dietro il login, non c'è niente di statico da mostrare prima.
 */
export default function LayoutPannello({ children }: LayoutProps<"/pannello">) {
  return (
    <html lang="it" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-stone-50">
        <Suspense fallback={null}>
          <InLingua>{children}</InLingua>
        </Suspense>
      </body>
    </html>
  );
}
