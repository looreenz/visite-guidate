import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuidaPerAgente } from "@/components/GuidaPerAgente";
import {
  datiScheda,
  formatData,
  formatImporto,
  getImmobile,
  getSlugs,
} from "@/lib/immobile";
import { saluto } from "@/lib/guida";

export async function generateStaticParams() {
  return (await getSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/i/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const immobile = await getImmobile(slug);
  return {
    title: immobile
      ? `${immobile.titolo} · ${immobile.agenzia.nome}`
      : "Immobile",
    robots: { index: false },
  };
}

export default async function PaginaImmobile({
  params,
}: PageProps<"/i/[slug]">) {
  const { slug } = await params;
  const immobile = await getImmobile(slug);
  if (!immobile) notFound();

  const s = immobile.scheda;

  return (
    <GuidaPerAgente
      slug={immobile.slug}
      titolo={immobile.titolo}
      localita={immobile.localita}
      foto={immobile.foto}
      demo={immobile.demo}
      agenzia={immobile.agenzia.nome}
      logo={immobile.agenzia.logo}
      accento={immobile.agenzia.colore}
      agente={immobile.agente}
      agenti={immobile.agenti}
      guida={immobile.guida.nome}
      saluto={saluto(immobile)}
      presentazione={immobile.presentazione}
      prezzo={formatImporto(s.prezzo)}
      riassunto={`${s.superficie_m2} m² · ${s.locali} locali · Classe ${s.classe_energetica}`}
      dati={datiScheda(immobile)}
      verificato={`Dati verificati da ${immobile.agenzia.nome} il ${formatData(s.verificato_il)}`}
      stanze={immobile.stanze.map((st) => ({ nome: st.nome, foto: st.foto }))}
      domandeSuggerite={immobile.domande_suggerite}
    />
  );
}
