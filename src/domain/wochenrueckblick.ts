import type { Aufgabe, Bereich, Wochenrueckblick } from '../data/typen';
import { MAX_PRIORITAETEN, istOffen, prioritaetenFuer } from './aufgaben';

export const RUECKBLICK_MINUTEN = 20;

export interface RueckblickPruefung {
  fehlenderFokus: Bereich[];
  prioritaetenMontag: number;
  moeglich: boolean;
}

/** Abschließen erst, wenn je Zielbereich ein Fokus und 3 Prioritäten für Montag feststehen. */
export function rueckblickPruefen(
  r: Pick<Wochenrueckblick, 'fokus_je_bereich'>,
  bereiche: Bereich[],
  aufgaben: Aufgabe[],
  montag: string,
): RueckblickPruefung {
  const fehlenderFokus = bereiche
    .filter((b) => b.art === 'ziel' && !b.geloescht_am)
    .filter((b) => !(r.fokus_je_bereich[b.id] ?? '').trim());
  const prioritaetenMontag = prioritaetenFuer(aufgaben, montag).length;
  return {
    fehlenderFokus,
    prioritaetenMontag,
    moeglich: fehlenderFokus.length === 0 && prioritaetenMontag === MAX_PRIORITAETEN,
  };
}

/**
 * Nach Ablauf der 20 Minuten wandert alles Offene der laufenden Woche in die nächste Woche.
 * Die Inbox bleibt, wie sie ist, und zählt weiter als offene Entscheidung.
 */
export function offenesInNaechsteWoche(aufgaben: Aufgabe[], montag: string): Aufgabe[] {
  return aufgaben
    .filter((a) => istOffen(a) && a.geplant_fuer != null && a.geplant_fuer < montag)
    .map((a) => ({ ...a, geplant_fuer: montag, prioritaet_rang: null, bonus: true }));
}

export function verstricheneMinuten(beginnIso: string, jetzt: Date): number {
  return Math.max(0, (jetzt.getTime() - Date.parse(beginnIso)) / 60000);
}

/** Alle Erfolge aller Wochenrückblicke, neueste zuerst. */
export function erfolgsliste(rueckblicke: Wochenrueckblick[]): { jahr: number; kalenderwoche: number; text: string }[] {
  return rueckblicke
    .filter((r) => !r.geloescht_am)
    .sort((a, b) => b.jahr - a.jahr || b.kalenderwoche - a.kalenderwoche)
    .flatMap((r) => r.erfolge.filter((t) => t.trim()).map((text) => ({ jahr: r.jahr, kalenderwoche: r.kalenderwoche, text })));
}
