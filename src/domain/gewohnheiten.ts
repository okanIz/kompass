import type { Gewohnheit, Gewohnheitseintrag } from '../data/typen';
import { plusTage } from './kalender';

export interface Wochenstand {
  voll: number;
  minimal: number;
  /** voll + minimal */
  erfuellt: number;
  pausentage: number;
  /** Wochenziel nach Abzug der Pausentage (anteilig, gerundet) */
  ziel: number;
  erreicht: boolean;
  ueberObergrenze: boolean;
}

/** Wochenziel anteilig nach Pausentagen: Ziel × (7 − Pausentage) ÷ 7, kaufmännisch gerundet. */
export function anteiligesZiel(wochenziel: number, pausentage: number): number {
  const p = Math.min(7, Math.max(0, pausentage));
  return Math.round((wochenziel * (7 - p)) / 7);
}

export function wochenstand(g: Gewohnheit, eintraege: Gewohnheitseintrag[], wochenbeginn: string): Wochenstand {
  const ende = plusTage(wochenbeginn, 6);
  const dieWoche = eintraege.filter(
    (e) => e.gewohnheit_id === g.id && !e.geloescht_am && e.datum >= wochenbeginn && e.datum <= ende,
  );
  const voll = dieWoche.filter((e) => e.art === 'voll').reduce((s, e) => s + (e.menge || 1), 0);
  const minimal = dieWoche.filter((e) => e.art === 'minimal').reduce((s, e) => s + (e.menge || 1), 0);
  const pausentage = new Set(dieWoche.filter((e) => e.art === 'pause').map((e) => e.datum)).size;
  const erfuellt = voll + minimal;
  const ziel = anteiligesZiel(g.wochenziel, pausentage);
  return {
    voll,
    minimal,
    erfuellt,
    pausentage,
    ziel,
    erreicht: erfuellt >= ziel,
    ueberObergrenze: g.obergrenze != null && erfuellt > g.obergrenze,
  };
}

/** Die Gewohnheit, die als Nächstes dran ist: die mit dem größten Rückstand, bei Gleichstand nach Reihenfolge. */
export function naechsteGewohnheit(
  gewohnheiten: Gewohnheit[],
  eintraege: Gewohnheitseintrag[],
  wochenbeginn: string,
  bevorzugt?: (g: Gewohnheit) => boolean,
): Gewohnheit | undefined {
  const aktive = gewohnheiten.filter((g) => g.aktiv && !g.geloescht_am);
  const offen = aktive
    .map((g) => ({ g, s: wochenstand(g, eintraege, wochenbeginn) }))
    .filter(({ s }) => !s.erreicht);
  if (bevorzugt) {
    const b = offen.find(({ g }) => bevorzugt(g));
    if (b) return b.g;
  }
  offen.sort((a, b) => b.s.ziel - b.s.erfuellt - (a.s.ziel - a.s.erfuellt));
  return offen[0]?.g;
}
