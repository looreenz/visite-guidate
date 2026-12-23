/** Il modello durante la prova: quello del sito, ma contato e rallentato. */
import { gateway, wrapLanguageModel, type LanguageModel } from "ai";

const MINUTO = 60_000;

/** Lascia passare al massimo `alMinuto` chiamate in un minuto qualsiasi. */
export class Ritmo {
  private partite: number[] = [];
  chiamate = 0;

  constructor(
    private alMinuto: number,
    private adesso = () => Date.now(),
    private aspetta = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)),
  ) {}

  /** Aspetta che ci sia posto per una chiamata, senza occuparlo. */
  async libero(): Promise<void> {
    for (;;) {
      const ora = this.adesso();
      this.partite = this.partite.filter((t) => ora - t < MINUTO);
      if (this.partite.length < this.alMinuto) return;
      await this.aspetta(this.partite[0] + MINUTO - ora + 50);
    }
  }

  async parti(): Promise<void> {
    await this.libero();
    this.partite.push(this.adesso());
    this.chiamate++;
  }
}

/**
 * La guida indica il modello solo per nome, e l'AI SDK lo cerca nel provider predefinito: qui lo si
 * sostituisce, così il codice del sito resta com'è e ogni chiamata passa dal ritmo.
 */
export function usaModello(ritmo: Ritmo, altro?: string, trova = (id: string): LanguageModel => gateway(id)) {
  const languageModel = (id: string) =>
    wrapLanguageModel({
      model: trova(altro ?? id) as Parameters<typeof wrapLanguageModel>[0]["model"],
      middleware: {
        specificationVersion: "v4",
        wrapGenerate: async ({ doGenerate }) => {
          await ritmo.parti();
          return doGenerate();
        },
        wrapStream: async ({ doStream }) => {
          await ritmo.parti();
          return doStream();
        },
      },
    });
  (globalThis as { AI_SDK_DEFAULT_PROVIDER?: unknown }).AI_SDK_DEFAULT_PROVIDER = {
    ...gateway,
    specificationVersion: "v4",
    languageModel,
  };
}
