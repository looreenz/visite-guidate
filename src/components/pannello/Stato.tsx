import type { TestiPannello } from "@/lib/i18n/pannello";

const STATI = {
  online: "bg-emerald-100 text-emerald-900",
  draft: "bg-stone-200 text-stone-800",
  sold: "bg-blue-100 text-blue-900",
} as const;

export function Stato({ stato, t }: { stato: string; t: TestiPannello }) {
  const chiave = stato in STATI ? (stato as keyof typeof STATI) : "draft";
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${STATI[chiave]}`}>
      {t.comune.stati[chiave]}
    </span>
  );
}
