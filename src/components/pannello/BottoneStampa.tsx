"use client";

import { stileBottone } from "./stili";

export function BottoneStampa() {
  return (
    <button type="button" onClick={() => window.print()} className={stileBottone()}>
      Stampa
    </button>
  );
}
