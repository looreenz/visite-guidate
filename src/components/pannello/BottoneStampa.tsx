"use client";

import { stileBottone } from "./stili";

export function BottoneStampa({ etichetta }: { etichetta: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={stileBottone()}>
      {etichetta}
    </button>
  );
}
