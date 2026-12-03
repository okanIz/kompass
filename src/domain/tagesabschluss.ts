import type { Aufgabe, Bereich, Gewohnheit, Gewohnheitseintrag, Projekt } from '../data/typen';
import { MAX_PRIORITAETEN, istOffen, naechsterSchritt, prioritaetenFuer } from './aufgaben';
import { naechsteGewohnheit } from './gewohnheiten';

export type Entscheidung =
  | { art: 'morgen' }
  | { art: 'datum'; datum: string }
  | { art: 'spaeter' }
  | { art: 'loeschen' };

/** Offene Aufgaben, über die im Tagesabschluss entschieden werden muss: heute geplant oder schon überfällig. */
export function offeneVonHeute(aufgaben: Aufgabe[], heute: string): Aufgabe[] {
  return aufgaben.filter((a) => istOffen(a) && a.geplant_fuer != null && a.geplant_fuer <= heute);
}

export function entscheidungAnwenden(a: Aufgabe, e: Entscheidung, morgen: string, jetzt: Date): Aufgabe {
  const basis = { ...a, prioritaet_rang: null, bonus: false };
  switch (e.art) {
    case 'morgen':
      return { ...basis, geplant_fuer: morgen, bonus: true };
    case 'datum':
      return { ...basis, geplant_fuer: e.datum, bonus: true };
    case 'spaeter':
      return { ...basis, status: 'spaeter', geplant_fuer: null, ist_naechster_schritt: false };
    case 'loeschen':
      return { ...basis, geloescht_am: jetzt.toISOString() };
  }
}

export interface Vorschlag {
  aufgabe: Aufgabe;
  grund: 'frist' | 'zielschritt' | 'nachfassen' | 'geplant' | 'schritt';
}

/** Vorschläge für die Prioritäten von morgen: Fristen, nächste Schritte der Ziele, Fälliges aus „Warten auf“. */
export function vorschlaegeFuer(
  morgen: string,
  aufgaben: Aufgabe[],
  projekte: Projekt[],
  bereiche: Bereich[],
): Vorschlag[] {
  const schonPrio = new Set(prioritaetenFuer(aufgaben, morgen).map((a) => a.id));
  const ziele = new Set(bereiche.filter((b) => b.art === 'ziel').map((b) => b.id));
  const liste: Vorschlag[] = [];
  const gesehen = new Set<string>();
  const add = (a: Aufgabe, grund: Vorschlag['grund']) => {
    if (gesehen.has(a.id) || schonPrio.has(a.id)) return;
    gesehen.add(a.id);
    liste.push({ aufgabe: a, grund });
  };
  const offene = aufgaben.filter(istOffen);
  offene
    .filter((a) => a.frist && a.frist <= morgen)
    .sort((a, b) => (a.frist ?? '').localeCompare(b.frist ?? ''))
    .forEach((a) => add(a, 'frist'));
  const aktive = projekte.filter((p) => p.status === 'aktiv' && !p.geloescht_am);
  for (const p of aktive) {
    const s = naechsterSchritt(p, aufgaben);
    if (s && ziele.has(p.bereich_id)) add(s, 'zielschritt');
  }
  aufgaben
    .filter((a) => a.status === 'wartet' && !a.geloescht_am && a.nachfassen_am && a.nachfassen_am <= morgen)
    .forEach((a) => add(a, 'nachfassen'));
  offene.filter((a) => a.geplant_fuer === morgen).forEach((a) => add(a, 'geplant'));
  for (const p of aktive) {
    const s = naechsterSchritt(p, aufgaben);
    if (s) add(s, 'schritt');
  }
  return liste;
}

export interface AbschlussPruefung {
  offenOhneEntscheidung: number;
  prioritaetenMorgen: number;
  moeglich: boolean;
}

export function abschlussPruefen(aufgaben: Aufgabe[], heute: string, morgen: string): AbschlussPruefung {
  const offen = offeneVonHeute(aufgaben, heute).length;
  const prios = prioritaetenFuer(aufgaben, morgen).length;
  return { offenOhneEntscheidung: offen, prioritaetenMorgen: prios, moeglich: offen === 0 && prios === MAX_PRIORITAETEN };
}

/** Für den Feierabend-Bildschirm: bevorzugt die Gewohnheit, deren Auslöser der Tagesabschluss ist (Lesen). */
export function feierabendGewohnheit(
  gewohnheiten: Gewohnheit[],
  eintraege: Gewohnheitseintrag[],
  wochenbeginn: string,
): Gewohnheit | undefined {
  return naechsteGewohnheit(gewohnheiten, eintraege, wochenbeginn, (g) => /tagesabschluss/i.test(g.ausloeser));
}
