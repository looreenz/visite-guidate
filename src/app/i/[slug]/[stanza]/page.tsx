import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getImmobile, getSlugs } from "@/lib/immobile";
import { PaginaGuida } from "../pagina";

/** Una pagina per ogni stanza approvata: è dove porta il QR appeso nella stanza. */
export async function generateStaticParams() {
  const parametri: { slug: string; stanza: string }[] = [];
  for (const slug of await getSlugs()) {
    const immobile = await getImmobile(slug);
    for (const st of immobile?.stanze ?? []) parametri.push({ slug, stanza: st.id });
  }
  return parametri;
}

async function trova(params: PageProps<"/i/[slug]/[stanza]">["params"]) {
  const { slug, stanza: id } = await params;
  const immobile = await getImmobile(slug);
  const stanza = immobile?.stanze.find((st) => st.id === id);
  return immobile && stanza ? { immobile, stanza } : undefined;
}

export async function generateMetadata({ params }: PageProps<"/i/[slug]/[stanza]">): Promise<Metadata> {
  const trovata = await trova(params);
  return {
    title: trovata
      ? `${trovata.stanza.nome} · ${trovata.immobile.titolo} · ${trovata.immobile.agenzia.nome}`
      : "Stanza",
    robots: { index: false },
  };
}

export default async function PaginaStanza({ params }: PageProps<"/i/[slug]/[stanza]">) {
  const trovata = await trova(params);
  if (!trovata) notFound();
  return <PaginaGuida immobile={trovata.immobile} stanza={trovata.stanza} />;
}
