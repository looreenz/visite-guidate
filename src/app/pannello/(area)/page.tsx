import Link from "next/link";
import { Suspense } from "react";
import { Stato } from "@/components/pannello/Stato";
import { stileBottone } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { testo } from "@/lib/pannello/testi";

export const metadata = { title: "Immobili" };

function quando(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "Europe/Zurich" }).format(new Date(iso));
}

async function Elenco() {
  const { supabase } = await agenteCorrente();
  const { data, error } = await supabase
    .from("property")
    .select("id, title, locality, status, updated_at, room (approved_at), lead (count)")
    .order("updated_at", { ascending: false });
  if (error) throw error;

  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
        Nessun immobile ancora. Crea il primo con «Nuovo immobile».
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-stone-200 text-xs font-semibold tracking-wide text-stone-600 uppercase">
          <tr>
            <th className="px-5 py-3">Immobile</th>
            <th className="px-5 py-3">Stato</th>
            <th className="px-5 py-3">Stanze approvate</th>
            <th className="px-5 py-3">Contatti</th>
            <th className="px-5 py-3">Aggiornato</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {data.map((p) => (
            <tr key={p.id} className="hover:bg-stone-50">
              <td className="px-5 py-3">
                <Link href={`/pannello/immobili/${p.id}`} className="flex flex-col">
                  <span className="font-semibold text-stone-900 underline-offset-2 hover:underline">{testo(p.title)}</span>
                  <span className="text-stone-600">{p.locality}</span>
                </Link>
              </td>
              <td className="px-5 py-3">
                <Stato stato={p.status} />
              </td>
              <td className="px-5 py-3 text-stone-700">
                {p.room.filter((r) => r.approved_at).length} di {p.room.length}
              </td>
              <td className="px-5 py-3 text-stone-700">
                {p.lead[0]?.count ? (
                  <Link href={`/pannello/contatti?immobile=${p.id}`} className="font-semibold text-[#0F5F5C] underline-offset-2 hover:underline">
                    {p.lead[0].count}
                  </Link>
                ) : (
                  0
                )}
              </td>
              <td className="px-5 py-3 text-stone-700">{quando(p.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Immobili() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Immobili</h1>
          <p className="text-stone-600">Ogni immobile online ha una pagina pubblica con la guida.</p>
        </div>
        <Link href="/pannello/immobili/nuovo" className={stileBottone()}>
          + Nuovo immobile
        </Link>
      </div>
      <Suspense fallback={<p className="text-stone-500">Caricamento…</p>}>
        <Elenco />
      </Suspense>
      <p className="text-sm text-stone-600">
        Un immobile va online solo con la scheda dati verificata. Le stanze arrivano ai compratori solo dopo l&apos;approvazione.
      </p>
    </>
  );
}
