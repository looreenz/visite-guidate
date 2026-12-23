"use client";

import { stileBottone } from "@/components/stili";

export function BottoneStampa({ etichetta }: { etichetta: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={stileBottone()}>
      {etichetta}
    </button>
  );
}
