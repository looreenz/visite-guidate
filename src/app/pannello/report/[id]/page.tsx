import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReportProprietario } from "@/components/pannello/ReportProprietario";
import { linguaO } from "@/lib/i18n/lingue";
import { pannelloIn } from "@/lib/pannello/lingua";
import { datiReport, periodoDa } from "@/lib/pannello/report";

export async function generateMetadata() {
  const { t } = await pannelloIn();
  return { title: t.report.metaTitolo, robots: { index: false } };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function Report({ params, searchParams }: PageProps<"/pannello/report/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const q = await searchParams;
  const { lingua: linguaPannello } = await pannelloIn();
  // Il foglio è per il proprietario, nella lingua scelta; i comandi intorno, in quella del pannello.
  const lingua = typeof q.lingua === "string" ? linguaO(q.lingua) : linguaPannello;
  const periodo = periodoDa(q.giorni);
  const dati = await datiReport(id, periodo, lingua);
  if (!dati) notFound();
  return <ReportProprietario id={id} periodo={periodo} lingua={lingua} dati={dati} />;
}

export default async function PaginaReport(props: PageProps<"/pannello/report/[id]">) {
  const { t } = await pannelloIn();
  return (
    <Suspense fallback={<p className="p-6 text-testo-spento">{t.comune.caricamento}</p>}>
      <Report {...props} />
    </Suspense>
  );
}
