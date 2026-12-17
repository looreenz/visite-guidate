import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getImmobile, getSlugs } from "@/lib/immobile";
import { PaginaGuida } from "./pagina";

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
  return <PaginaGuida immobile={immobile} />;
}
