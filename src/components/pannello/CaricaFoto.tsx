"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { preparaFoto, registraFoto } from "@/app/pannello/(area)/immobili/azioni";
import { useTesti } from "./Lingua";
import { stileBottone, stileCampo, stileEtichetta } from "@/components/stili";

/** Lato lungo massimo: basta per un telefono e per lo schermo di un PC, e pesa poco. */
const LATO_MAX = 2000;

/** Riduce la foto nel browser prima del caricamento (le foto dei telefoni pesano 5-10 MB). */
async function riduci(file: File): Promise<Blob> {
  const immagine = await createImageBitmap(file);
  const scala = Math.min(1, LATO_MAX / Math.max(immagine.width, immagine.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(immagine.width * scala);
  tela.height = Math.round(immagine.height * scala);
  tela.getContext("2d")!.drawImage(immagine, 0, 0, tela.width, tela.height);
  immagine.close();
  return new Promise((ok, ko) =>
    tela.toBlob((b) => (b ? ok(b) : ko(new Error("conversione"))), "image/jpeg", 0.85),
  );
}

export function CaricaFoto({
  propertyId,
  stanze,
}: {
  propertyId: string;
  stanze: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const t = useTesti().foto;
  const id = useId();
  const [stato, setStato] = useState<{ testo: string; errore?: boolean } | null>(null);
  const [inCorso, setInCorso] = useState(false);

  async function carica(form: HTMLFormElement) {
    const file = (form.elements.namedItem("file") as HTMLInputElement).files;
    const stanza = (form.elements.namedItem("stanza") as HTMLSelectElement).value || null;
    if (!file?.length) {
      setStato({ testo: t.scegli, errore: true });
      return;
    }
    setInCorso(true);
    let caricate = 0;
    const errori: string[] = [];
    for (const [i, f] of [...file].entries()) {
      setStato({ testo: t.caricamento(i + 1, file.length) });
      try {
        const corpo = await riduci(f);
        const pronto = await preparaFoto(propertyId, "image/jpeg");
        if ("errore" in pronto) throw new Error(pronto.errore);
        const r = await fetch(pronto.url, {
          method: "PUT",
          headers: { "content-type": "image/jpeg", "x-upsert": "false" },
          body: corpo,
        });
        if (!r.ok) throw new Error(t.nonRiuscito);
        const salvata = await registraFoto(propertyId, pronto.percorso, stanza);
        if (salvata.errore) throw new Error(salvata.errore);
        caricate++;
      } catch (e) {
        errori.push(`${f.name}: ${e instanceof Error && e.message !== "conversione" ? e.message : t.formatoIlleggibile}`);
      }
    }
    setInCorso(false);
    form.reset();
    setStato(
      errori.length
        ? { testo: `${t.caricate(caricate, file.length)} ${errori.join(" · ")}`, errore: true }
        : { testo: t.fatta(caricate) },
    );
    router.refresh();
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-controllo border border-dashed border-bordo-forte bg-superficie-tenue p-4 sm:flex-row sm:flex-wrap sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        void carica(e.currentTarget);
      }}
    >
      <label htmlFor={`${id}-file`} className={`${stileEtichetta} flex-1`}>
        {t.nuove}
        <input
          id={`${id}-file`}
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          multiple
          className="text-sm font-normal file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-superficie-forte file:px-3 file:font-semibold"
        />
      </label>
      <label htmlFor={`${id}-stanza`} className={`${stileEtichetta} sm:w-56`}>
        {t.stanza}
        <select id={`${id}-stanza`} name="stanza" className={stileCampo} defaultValue="">
          <option value="">{t.generale}</option>
          {stanze.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={inCorso} className={stileBottone()}>
        {inCorso ? t.inCorso : t.carica}
      </button>
      {stato && (
        <p role={stato.errore ? "alert" : "status"} className={`text-sm sm:basis-full ${stato.errore ? "text-errore-testo" : "text-successo-testo"}`}>
          {stato.testo}
        </p>
      )}
    </form>
  );
}
