/**
 * Piccole scene animate delle card «Come funziona» della pagina per le agenzie.
 * Solo illustrative: i dati sono quelli della casa demo, i nomi dei contatti sono inventati.
 */

const box = "relative h-[210px] overflow-hidden rounded-2xl bg-[#F5F7F5] p-4";

export function QrCode({ size = 96 }: { size?: number }) {
  return (
    <svg viewBox="0 0 21 21" width={size} height={size} aria-hidden="true">
      <path
        fill="#0B1716"
        d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM14 0h7v7h-7zM15 1v5h5V1zM16 2h3v3h-3zM0 14h7v7H0zM1 15v5h5v-5zM2 16h3v3H2zM9 0h2v2H9zM9 4h3v2H9zM8 8h3v3H8zM13 9h2v2h-2zM17 8h4v2h-4zM9 13h2v3H9zM12 12h3v2h-3zM16 13h2v2h-2zM13 16h2v5h-2zM17 17h4v2h-4zM19 13h2v2h-2zM8 18h3v3H8zM0 9h3v2H0zM4 8h2v4H4z"
      />
    </svg>
  );
}

/** Il cartello con il QR, il telefono che lo inquadra e la pagina dell'immobile che si apre. */
export function ScenaQr() {
  return (
    <div className={box} aria-hidden="true">
      <div className="absolute top-4 left-4 flex w-[118px] flex-col overflow-hidden rounded-lg border border-[#DCE5E2] bg-white shadow-sm">
        <span className="bg-[#0F5F5C] py-1 text-center text-[10px] font-bold tracking-[0.12em] text-white">VENDESI</span>
        <div className="relative flex justify-center p-2.5">
          <QrCode size={76} />
          <span className="lp-scan absolute inset-x-2 h-0.5 bg-[#7FE3D1] shadow-[0_0_10px_#7FE3D1]" />
        </div>
        <span className="pb-2 text-center text-[9px] text-[#5B6E6A]">Inquadra e chiedi</span>
      </div>
      <div className="lp-f1 absolute top-3 right-5 h-[184px] w-[104px] rounded-[20px] border-[5px] border-[#132523] bg-white">
        <div className="lp-f2 flex flex-col gap-1.5 p-1.5">
          <span className="h-12 rounded-lg bg-[url(/immobili/casa-demo/esterno.jpg)] bg-cover bg-center" />
          <span className="text-[8.5px] leading-tight font-bold">Casa di 148 m², Altea</span>
          <span className="text-[8.5px] font-bold text-[#0F5F5C]">485.000 €</span>
          <span className="mt-1 self-end rounded-[8px_2px_8px_8px] bg-[#0F5F5C] px-1.5 py-1 text-[8px] text-white">
            C&apos;è la fibra?
          </span>
        </div>
      </div>
      <span className="lp-f3 absolute bottom-3 left-4 rounded-full bg-[#0F5F5C] px-2.5 py-1 text-[11px] font-semibold text-white">
        Aperta in 2 secondi, senza app
      </span>
    </div>
  );
}

/** La scheda verificata: le risposte vengono da lì, e quello che manca va all'agenzia. */
export function ScenaDati() {
  const righe = [
    { k: "Spese mensili", v: "120 €", c: "lp-f1" },
    { k: "Classe energetica", v: "C", c: "lp-f2" },
  ];
  return (
    <div className={`${box} flex flex-col gap-2`} aria-hidden="true">
      <div className="flex flex-col gap-1.5 rounded-lg border border-[#DCE5E2] bg-white p-2.5 text-[11.5px]">
        <span className="text-[10px] font-semibold text-[#5B6E6A]">Scheda verificata dall&apos;agenzia</span>
        {righe.map((r) => (
          <span key={r.k} className="flex items-center gap-2">
            <span className="flex-1 text-[#4B5E5A]">{r.k}</span>
            <b>{r.v}</b>
            <span className={`${r.c} flex size-4 items-center justify-center rounded-full bg-[#0F5F5C] text-white`}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12 5 5 9-10" />
              </svg>
            </span>
          </span>
        ))}
      </div>
      <span className="lp-f3 self-end rounded-[12px_3px_12px_12px] bg-[#0F5F5C] px-2.5 py-1.5 text-[11.5px] text-white">
        C&apos;è la piscina?
      </span>
      <span className="lp-f4 max-w-[92%] rounded-[3px_12px_12px_12px] bg-white px-2.5 py-1.5 text-[11.5px] leading-snug shadow-sm">
        Non ho questa informazione: giro la domanda all&apos;agenzia.{" "}
        <b className="text-[#0F5F5C]">Inviata ✓</b>
      </span>
    </div>
  );
}

/** Il pannello dei contatti: arriva un contatto nuovo e parte l'email all'agente. */
export function ScenaContatti() {
  return (
    <div className={`${box} flex flex-col gap-2`} aria-hidden="true">
      <span className="text-[10px] font-semibold text-[#5B6E6A]">Pannello · Contatti</span>
      <div className="lp-f2 flex items-center gap-2.5 rounded-lg border-[1.5px] border-[#0F5F5C] bg-white p-2.5 text-[11.5px]">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#E3F4F0] font-bold text-[#0F5F5C]">L</span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <b>Luca B.</b>
          <span className="truncate text-[10.5px] text-[#4B5E5A]">Budget 450.000 € · mutuo approvato · subito</span>
        </span>
        <span className="rounded-full bg-[#0F5F5C] px-1.5 py-0.5 text-[9.5px] font-bold text-white">Nuovo</span>
      </div>
      <div className="flex items-center gap-2.5 rounded-lg border border-[#DCE5E2] bg-white p-2.5 text-[11.5px] opacity-70">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-stone-100 font-bold text-stone-500">M</span>
        <span className="flex flex-1 flex-col leading-tight">
          <b>Marta R.</b>
          <span className="text-[10.5px] text-[#4B5E5A]">Ieri · richiamata</span>
        </span>
      </div>
      <span className="lp-f3 absolute right-3 bottom-3 flex items-center gap-1.5 rounded-lg bg-[#0B1716] px-2.5 py-1.5 text-[11px] text-white shadow-lg">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7FE3D1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
        Email inviata a Gabriele
      </span>
    </div>
  );
}
