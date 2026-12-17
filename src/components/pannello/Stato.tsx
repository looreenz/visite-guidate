const STATI = {
  online: { testo: "Online", classe: "bg-emerald-100 text-emerald-900" },
  draft: { testo: "Bozza", classe: "bg-stone-200 text-stone-800" },
  sold: { testo: "Venduto", classe: "bg-blue-100 text-blue-900" },
} as const;

export function Stato({ stato }: { stato: string }) {
  const s = STATI[stato as keyof typeof STATI] ?? STATI.draft;
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${s.classe}`}>
      {s.testo}
    </span>
  );
}
