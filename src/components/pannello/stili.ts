/** Stili condivisi del pannello (usabili sia dal server sia dal browser). */
const VARIANTI = {
  primario: "bg-[#0F5F5C] text-white hover:bg-[#0A403E]",
  secondario: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
  pericolo: "border border-red-300 bg-white text-red-700 hover:bg-red-50",
} as const;

export type Variante = keyof typeof VARIANTI;

export const stileBottone = (variante: Variante = "primario") =>
  `inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50 ${VARIANTI[variante]}`;

export const stileCampo =
  "h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900 outline-none focus:border-[#0F5F5C] focus:ring-2 focus:ring-[#0F5F5C]/20";
export const stileTesto =
  "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-900 outline-none focus:border-[#0F5F5C] focus:ring-2 focus:ring-[#0F5F5C]/20";
export const stileEtichetta = "flex flex-col gap-1.5 text-sm font-semibold text-stone-800";
