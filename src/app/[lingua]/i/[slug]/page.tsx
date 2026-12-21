import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { linguaO } from "@/lib/i18n/lingue";
import { testiPagina } from "@/lib/i18n/pagina";
import { getImmobile, getSlugs } from "@/lib/immobile";
import { PaginaGuida } from "./pagina";

export async function generateStaticParams() {
  return (await getSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lingua]/i/[slug]">): Promise<Metadata> {
  const { lingua, slug } = await params;
  const immobile = await getImmobile(slug, linguaO(lingua));
  return {
    title: immobile
      ? `${immobile.titolo} · ${immobile.agenzia.nome}`
      : testiPagina(linguaO(lingua)).titoloImmobile,
    robots: { index: false },
  };
}

export default async function PaginaImmobile({
  params,
}: PageProps<"/[lingua]/i/[slug]">) {
  const { lingua, slug } = await params;
  const immobile = await getImmobile(slug, linguaO(lingua));
  if (!immobile) notFound();
  return <PaginaGuida immobile={immobile} />;
}
