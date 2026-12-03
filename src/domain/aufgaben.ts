import type { Aufgabe, Bereich, Projekt } from '../data/typen';

export const MAX_PRIORITAETEN = 3;

const lebendig = <T extends { geloescht_am: string | null }>(x: T) => !x.geloescht_am;

export function istOffen(a: Aufgabe): boolean {
  return a.status === 'offen' && !a.geloescht_am;
}

/** Prioritäten eines Tages, sortiert nach Rang. Erledigte zählen mit, sie belegen ihren Platz. */
export function prioritaetenFuer(aufgaben: Aufgabe[], datum: string): Aufgabe[] {
  return aufgaben
    .filter(lebendig)
    .filter((a) => a.geplant_fuer === datum && a.prioritaet_rang != null && (a.status === 'offen' || a.status === 'erledigt'))
    .sort((a, b) => (a.prioritaet_rang ?? 0) - (b.prioritaet_rang ?? 0));
}

export function bonusFuer(aufgaben: Aufgabe[], datum: string): Aufgabe[] {
  return aufgaben
    .filter(lebendig)
    .filter((a) => a.geplant_fuer === datum && a.prioritaet_rang == null && (a.status === 'offen' || a.status === 'erledigt'));
}

/**
 * Plant eine Aufgabe als Priorität für ein Datum ein.
 * Sind dort schon 3 Prioritäten, landet sie im Bonus.
 */
export function alsPrioritaetEinplanen(
  aufgabe: Aufgabe,
  datum: string,
  alleAufgaben: Aufgabe[],
): { aufgabe: Aufgabe; imBonus: boolean } {
  const vorhandene = prioritaetenFuer(
    alleAufgaben.filter((a) => a.id !== aufgabe.id),
    datum,
  );
  const belegt = new Set(vorhandene.map((a) => a.prioritaet_rang));
  const frei = [1, 2, 3].find((r) => !belegt.has(r));
  if (frei == null) {
    return {
      aufgabe: { ...aufgabe, status: 'offen', geplant_fuer: datum, prioritaet_rang: null, bonus: true },
      imBonus: true,
    };
  }
  return {
    aufgabe: { ...aufgabe, status: 'offen', geplant_fuer: datum, prioritaet_rang: frei, bonus: false },
    imBonus: false,
  };
}

export function alsBonusEinplanen(aufgabe: Aufgabe, datum: string): Aufgabe {
  return { ...aufgabe, status: 'offen', geplant_fuer: datum, prioritaet_rang: null, bonus: true };
}

/** Bereich einer Aufgabe, notfalls über ihr Projekt. */
export function bereichVon(a: Aufgabe, projekte: Projekt[]): string | null {
  if (a.bereich_id) return a.bereich_id;
  const p = a.projekt_id ? projekte.find((x) => x.id === a.projekt_id) : undefined;
  return p?.bereich_id ?? null;
}

/** Wahr, wenn es Prioritäten gibt, aber keine davon zu einem Zielbereich gehört. */
export function keinZielbereich(prios: Aufgabe[], bereiche: Bereich[], projekte: Projekt[]): boolean {
  if (prios.length === 0) return false;
  const ziele = new Set(bereiche.filter((b) => b.art === 'ziel' && !b.geloescht_am).map((b) => b.id));
  return !prios.some((a) => {
    const b = bereichVon(a, projekte);
    return b != null && ziele.has(b);
  });
}

export function erledigen(a: Aufgabe, jetzt: Date): Aufgabe {
  return { ...a, status: 'erledigt', erledigt_am: jetzt.toISOString() };
}

export function wiederOeffnen(a: Aufgabe): Aufgabe {
  return { ...a, status: 'offen', erledigt_am: null };
}

export function istUeberfaellig(a: Aufgabe, heute: string): boolean {
  if (!istOffen(a)) return false;
  if (a.frist && a.frist < heute) return true;
  if (a.geplant_fuer && a.geplant_fuer < heute) return true;
  return false;
}

export function istNachfassenFaellig(a: Aufgabe, heute: string): boolean {
  return a.status === 'wartet' && !a.geloescht_am && a.nachfassen_am != null && a.nachfassen_am <= heute;
}

export function naechsterSchritt(projekt: Projekt, aufgaben: Aufgabe[]): Aufgabe | undefined {
  return aufgaben.find(
    (a) => a.projekt_id === projekt.id && a.ist_naechster_schritt && a.status === 'offen' && !a.geloescht_am,
  );
}

export function aktiveProjekteOhneSchritt(projekte: Projekt[], aufgaben: Aufgabe[]): Projekt[] {
  return projekte.filter((p) => p.status === 'aktiv' && !p.geloescht_am && !naechsterSchritt(p, aufgaben));
}
