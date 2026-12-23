import type { TestiPannello } from "@/lib/i18n/pannello";

const STATI = {
  online: "bg-successo-fondo text-successo-su-fondo",
  draft: "bg-superficie-forte text-testo-etichetta",
  sold: "bg-venduto-fondo text-venduto-su-fondo",
} as const;

export function Stato({ stato, t }: { stato: string; t: TestiPannello }) {
  const chiave = stato in STATI ? (stato as keyof typeof STATI) : "draft";
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${STATI[chiave]}`}>
      {t.comune.stati[chiave]}
    </span>
  );
}
