import type { Aufgabe, Projekt } from '../data/typen';
import { aktiveProjekteOhneSchritt, istNachfassenFaellig, istUeberfaellig } from './aufgaben';

export interface OffeneEntscheidungen {
  inbox: number;
  ueberfaellig: number;
  projekteOhneSchritt: number;
  nachfassen: number;
  gesamt: number;
}

/** Offene Entscheidungen = Inbox + überfällige Aufgaben + aktive Projekte ohne nächsten Schritt + fällige „Warten auf“. */
export function offeneEntscheidungen(aufgaben: Aufgabe[], projekte: Projekt[], heute: string): OffeneEntscheidungen {
  const inbox = aufgaben.filter((a) => a.status === 'inbox' && !a.geloescht_am).length;
  const ueberfaellig = aufgaben.filter((a) => istUeberfaellig(a, heute)).length;
  const projekteOhneSchritt = aktiveProjekteOhneSchritt(projekte, aufgaben).length;
  const nachfassen = aufgaben.filter((a) => istNachfassenFaellig(a, heute)).length;
  return { inbox, ueberfaellig, projekteOhneSchritt, nachfassen, gesamt: inbox + ueberfaellig + projekteOhneSchritt + nachfassen };
}
