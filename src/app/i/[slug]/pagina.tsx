import { GuidaPerAgente } from "@/components/GuidaPerAgente";
import { saluto } from "@/lib/guida";
import { datiScheda, formatData, formatImporto, type Immobile, type Stanza } from "@/lib/immobile";

/** La pagina pubblica dell'immobile, o di una sua stanza (arrivo dal QR della stanza). */
export function PaginaGuida({ immobile, stanza }: { immobile: Immobile; stanza?: Stanza }) {
  const s = immobile.scheda;
  return (
    <GuidaPerAgente
      slug={immobile.slug}
      titolo={immobile.titolo}
      localita={immobile.localita}
      foto={immobile.foto}
      demo={immobile.demo}
      agenzia={immobile.agenzia.nome}
      logo={immobile.agenzia.logo}
      accento={immobile.agenzia.colore}
      agente={immobile.agente}
      agenti={immobile.agenti}
      guida={immobile.guida.nome}
      saluto={saluto(immobile)}
      presentazione={immobile.presentazione}
      prezzo={formatImporto(s.prezzo)}
      valuta={s.prezzo.valuta}
      riassunto={`${s.superficie_m2} m² · ${s.locali} locali · Classe ${s.classe_energetica}`}
      dati={datiScheda(immobile)}
      verificato={`Dati verificati da ${immobile.agenzia.nome} il ${formatData(s.verificato_il)}`}
      stanze={immobile.stanze.map((st) => ({ id: st.id, nome: st.nome, foto: st.foto }))}
      stanza={stanza && { id: stanza.id, nome: stanza.nome, racconto: stanza.racconto }}
      domandeSuggerite={immobile.domande_suggerite}
    />
  );
}
