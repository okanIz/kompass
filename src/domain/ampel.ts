import type { Ampel } from '../data/typen';

/** Energie 1–5 oder Erholung in Prozent (Whoop) → Ampel. Energie hat Vorrang, falls beides da ist. */
export function ampelAus(energie: number | null, erholungProzent: number | null): Ampel | null {
  if (energie != null) {
    if (energie >= 4) return 'gruen';
    if (energie === 3) return 'gelb';
    return 'rot';
  }
  if (erholungProzent != null) {
    if (erholungProzent >= 67) return 'gruen';
    if (erholungProzent >= 34) return 'gelb';
    return 'rot';
  }
  return null;
}

export const AMPEL_TEXT: Record<Ampel, string> = { gruen: 'Grün', gelb: 'Gelb', rot: 'Rot' };
