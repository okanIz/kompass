// Export und Import aller Daten als JSON-Datei.
import type { KompassDB } from './db';
import { zusammenfuehren, type Zeile } from './sync';
import { TABELLEN, type TabellenName } from './typen';

export const EXPORT_FORMAT = 'kompass-export';
export const EXPORT_VERSION = 1;

export interface ExportDatei {
  format: typeof EXPORT_FORMAT;
  version: number;
  exportiert_am: string;
  tabellen: Record<TabellenName, Zeile[]>;
}

/** Exportiert alle Datensätze, auch gelöschte Markierungen, damit eine Wiederherstellung vollständig ist. */
export async function exportieren(d: KompassDB, jetzt: Date): Promise<ExportDatei> {
  const tabellen = {} as Record<TabellenName, Zeile[]>;
  for (const t of TABELLEN) tabellen[t] = (await d[t].toArray()) as unknown as Zeile[];
  return { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportiert_am: jetzt.toISOString(), tabellen };
}

export function exportPruefen(daten: unknown): ExportDatei {
  const x = daten as ExportDatei;
  if (!x || x.format !== EXPORT_FORMAT || typeof x.tabellen !== 'object') throw new Error('Das ist keine Export-Datei von Kompass.');
  if (x.version > EXPORT_VERSION) throw new Error('Diese Export-Datei stammt aus einer neueren Version von Kompass.');
  for (const t of TABELLEN) {
    const zeilen = x.tabellen[t] ?? [];
    if (!Array.isArray(zeilen) || zeilen.some((z) => typeof z?.id !== 'string' || typeof z?.aktualisiert_am !== 'string'))
      throw new Error(`Die Tabelle ${t} in der Datei ist beschädigt.`);
  }
  return x;
}

/** Importiert eine Export-Datei. Pro Datensatz gewinnt die jüngere Änderung. Alles wird zur Synchronisation vorgemerkt. */
export async function importieren(d: KompassDB, datei: ExportDatei): Promise<number> {
  let anzahl = 0;
  for (const t of TABELLEN) {
    const zeilen = datei.tabellen[t] ?? [];
    if (!zeilen.length) continue;
    await zusammenfuehren(d, t, zeilen);
    await d.warteschlange.bulkAdd(zeilen.map((z) => ({ tabelle: t, id: z.id })));
    anzahl += zeilen.length;
  }
  return anzahl;
}

export async function istLeer(d: KompassDB): Promise<boolean> {
  for (const t of TABELLEN) if ((await d[t].count()) > 0) return false;
  return true;
}
