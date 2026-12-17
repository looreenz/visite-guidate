import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rinnova la sessione del pannello a ogni richiesta, così i Server Components trovano
 * sempre un token valido (loro non possono riscrivere i cookie).
 */
export async function proxy(request: NextRequest) {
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
  matcher: ["/pannello/:path*"],
};
