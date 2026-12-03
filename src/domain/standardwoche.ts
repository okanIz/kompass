import type { Block, BlockAusnahme } from '../data/typen';
import { minutenAus, wochentag } from './kalender';

export interface GeplanterBlock {
  block: Block;
  beginn: string;
  ende: string;
  verschoben: boolean;
}

/** Die Blöcke der Standardwoche für ein Datum, mit Ausnahmen dieser Woche. */
export function bloeckeFuer(datum: string, bloecke: Block[], ausnahmen: BlockAusnahme[]): GeplanterBlock[] {
  const wt = wochentag(datum);
  const ergebnis: GeplanterBlock[] = [];
  for (const b of bloecke) {
    if (b.geloescht_am || !b.wochentage.includes(wt)) continue;
    const a = ausnahmen.find((x) => x.block_id === b.id && x.datum === datum && !x.geloescht_am);
    if (a?.aktion === 'entfaellt') continue;
    if (a?.aktion === 'verschoben' && a.neuer_beginn) {
      const dauer = minutenAus(b.ende) - minutenAus(b.beginn);
      const neu = minutenAus(a.neuer_beginn) + dauer;
      const ende = `${String(Math.floor(neu / 60) % 24).padStart(2, '0')}:${String(neu % 60).padStart(2, '0')}`;
      ergebnis.push({ block: b, beginn: a.neuer_beginn, ende, verschoben: true });
    } else {
      ergebnis.push({ block: b, beginn: b.beginn, ende: b.ende, verschoben: false });
    }
  }
  return ergebnis.sort((x, y) => x.beginn.localeCompare(y.beginn));
}

/** Wochentage, an denen Training und Lernfenster am selben Abend liegen. */
export function trainingUndLernenGleicherTag(bloecke: Block[]): number[] {
  const tage = (art: Block['art']) =>
    new Set(bloecke.filter((b) => b.art === art && !b.geloescht_am).flatMap((b) => b.wochentage));
  const training = tage('training');
  const lernen = tage('lernen');
  return [...training].filter((t) => lernen.has(t)).sort();
}

/** Uhrzeit eines Ablaufs aus der Standardwoche, etwa des Tagesabschlusses. */
export function uhrzeitFuer(art: Block['art'], bloecke: Block[], standard: string): string {
  return bloecke.find((b) => b.art === art && !b.geloescht_am)?.beginn ?? standard;
}
