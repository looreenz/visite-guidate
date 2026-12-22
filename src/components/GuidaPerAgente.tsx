"use client";

import { useSearchParams } from "next/navigation";
import { type ComponentProps, Suspense } from "react";
import type { Agente } from "@/lib/immobile";
import { GuidaChat } from "./GuidaChat";

type Props = Omit<ComponentProps<typeof GuidaChat>, "agente" | "da" | "whatsapp"> & {
  agente: Agente;
  agenti: Agente[];
};

/**
 * La pagina resta statica: il nome dell'agente scelto con ?da= nel link si legge nel
 * browser. Nell'HTML iniziale c'è l'agente dell'immobile; se il link ne indica un altro
 * dell'agenzia, il nome cambia appena la pagina si carica.
 */
export function GuidaPerAgente(props: Props) {
  return (
    <Suspense fallback={<Guida {...props} da={null} />}>
      <GuidaDalLink {...props} />
    </Suspense>
  );
}

function GuidaDalLink(props: Props) {
  return <Guida {...props} da={useSearchParams().get("da")} />;
}

function Guida({ agente, agenti, da, ...resto }: Props & { da: string | null }) {
  const scelto = (da && agenti.find((a) => a.slug === da)) || agente;
  return <GuidaChat {...resto} agente={scelto.nome} da={scelto.slug ?? undefined} whatsapp={scelto.whatsapp ?? undefined} />;
}
