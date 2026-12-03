import type { Einstellung, Etappe, Sperre } from '../data/typen';
import { datumBerlin, plusTage } from './kalender';

export const ETAPPE_TAGE = 13 * 7;
export const FENSTER_TAGE = 7;
export const NOTFALL_WARTEZEIT_MS = 24 * 3600 * 1000;
export const NOTFALL_DAUER_MS = 24 * 3600 * 1000;

export function etappeFuer(datum: string, etappen: Etappe[]): Etappe | undefined {
  return etappen.find((e) => !e.geloescht_am && e.beginn <= datum && datum <= e.ende);
}

/** Erzeugt Etappen zu je 13 Wochen ab einem Montag bis einschließlich des Zieldatums. */
export function etappenPlanen(beginn: string, bisDatum: string): { nummer: number; beginn: string; ende: string }[] {
  const liste = [];
  let b = beginn;
  let n = 1;
  while (b <= bisDatum || n === 1) {
    liste.push({ nummer: n, beginn: b, ende: plusTage(b, ETAPPE_TAGE - 1) });
    b = plusTage(b, ETAPPE_TAGE);
    n++;
  }
  return liste;
}

export function imQuartalsfenster(datum: string, etappen: Etappe[]): boolean {
  const e = etappeFuer(datum, etappen);
  return !!e && datum <= plusTage(e.beginn, FENSTER_TAGE - 1);
}

export type SperrStatus =
  | { gesperrt: false; grund: 'einrichtung' | 'vor_etappe' | 'quartalsfenster' | 'notfall'; bis?: string }
  | { gesperrt: true; notfallAb?: string; naechstesFenster?: string };

/**
 * Ist die Struktur (Bereiche, Ziele, Gewohnheiten, Standardwoche) gerade änderbar?
 * Offen während der Einrichtung, vor Beginn der ersten Etappe, in den ersten 7 Tagen jeder Etappe
 * und frühestens 24 Stunden nach einer Notfall-Entsperrung für 24 Stunden.
 */
export function sperrStatus(
  jetzt: Date,
  etappen: Etappe[],
  einstellung: Einstellung | undefined,
  sperre: Sperre | undefined,
): SperrStatus {
  if (!einstellung?.eingerichtet_am) return { gesperrt: false, grund: 'einrichtung' };
  const heute = datumBerlin(jetzt);
  const aktiv = etappen.filter((e) => !e.geloescht_am).sort((a, b) => a.beginn.localeCompare(b.beginn));
  if (aktiv.length && heute < aktiv[0].beginn)
    return { gesperrt: false, grund: 'vor_etappe', bis: plusTage(aktiv[0].beginn, FENSTER_TAGE - 1) };
  if (imQuartalsfenster(heute, aktiv)) {
    const e = etappeFuer(heute, aktiv)!;
    return { gesperrt: false, grund: 'quartalsfenster', bis: plusTage(e.beginn, FENSTER_TAGE - 1) };
  }
  if (sperre?.notfall_angefordert_am && sperre.entsperrt_bis) {
    const ab = Date.parse(sperre.notfall_angefordert_am) + NOTFALL_WARTEZEIT_MS;
    const bis = Date.parse(sperre.entsperrt_bis);
    if (jetzt.getTime() >= ab && jetzt.getTime() < bis) return { gesperrt: false, grund: 'notfall', bis: sperre.entsperrt_bis };
    if (jetzt.getTime() < ab) return { gesperrt: true, notfallAb: new Date(ab).toISOString(), naechstesFenster: naechstesFenster(heute, aktiv) };
  }
  return { gesperrt: true, naechstesFenster: naechstesFenster(heute, aktiv) };
}

function naechstesFenster(heute: string, etappen: Etappe[]): string | undefined {
  return etappen.find((e) => e.beginn > heute)?.beginn;
}

/** Notfall-Entsperrung anfordern: wirkt nach 24 Stunden für 24 Stunden. */
export function notfallAnfordern(jetzt: Date): { notfall_angefordert_am: string; entsperrt_bis: string } {
  return {
    notfall_angefordert_am: jetzt.toISOString(),
    entsperrt_bis: new Date(jetzt.getTime() + NOTFALL_WARTEZEIT_MS + NOTFALL_DAUER_MS).toISOString(),
  };
}
