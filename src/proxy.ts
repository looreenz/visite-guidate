import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_LINGUA, linguaPreferita } from "@/lib/i18n/lingue";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/pannello")) return sessionePannello(request);

  // Pagine pubbliche senza lingua nell'indirizzo (il QR stampato, la home): si mostra la
  // versione nella lingua del visitatore, lasciando l'indirizzo com'è.
  const lingua = linguaPreferita(
    request.cookies.get(COOKIE_LINGUA)?.value,
    request.headers.get("accept-language"),
  );
  const url = request.nextUrl.clone();
  url.pathname = `/${lingua}${pathname === "/" ? "" : pathname}`;
  const risposta = NextResponse.rewrite(url);
  // Stesso indirizzo, contenuto diverso secondo lingua del browser e cookie.
  risposta.headers.set("Vary", "Accept-Language, Cookie");
  return risposta;
}

/**
 * Rinnova la sessione del pannello a ogni richiesta, così i Server Components trovano
 * sempre un token valido (loro non possono riscrivere i cookie).
 */
async function sessionePannello(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const chiave = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chiave) return NextResponse.next();

  let risposta = NextResponse.next({ request });
  const supabase = createServerClient(url, chiave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (daImpostare, intestazioni) => {
        for (const { name, value } of daImpostare) request.cookies.set(name, value);
        risposta = NextResponse.next({ request });
        for (const { name, value, options } of daImpostare) {
          risposta.cookies.set(name, value, options);
        }
        for (const [k, v] of Object.entries(intestazioni ?? {})) risposta.headers.set(k, v);
      },
    },
  });
  await supabase.auth.getClaims();
  return risposta;
}

export const config = {
  // Il pannello, la home e le pagine degli immobili senza lingua davanti.
  matcher: ["/pannello/:path*", "/", "/i/:path*"],
};
