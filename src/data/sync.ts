import type { KompassDB } from './db';
import { TABELLEN, type Basis, type TabellenName } from './typen';

export type Zeile = Basis & Record<string, unknown> & { server_geaendert_am?: string };

/** Schnittstelle zum Server. In der App ist das Supabase, in Tests ein Nachbau im Speicher. */
export interface Fernspeicher {
  hochladen(tabelle: TabellenName, zeilen: Zeile[]): Promise<void>;
  /** Alle Zeilen, die der Server seit dem Zeitpunkt geändert hat, aufsteigend nach server_geaendert_am. */
  holen(tabelle: TabellenName, seit: string | null): Promise<Zeile[]>;
}

/** Überlappung beim Holen, damit gleichzeitig geschriebene Zeilen nicht verloren gehen. */
const UEBERLAPPUNG_MS = 10_000;

function juenger(a: string, b: string): boolean {
  return Date.parse(a) > Date.parse(b);
}

/** Zeitstempel vom Server (etwa „…+00:00“) in die gleiche Form wie lokal bringen. */
function normalisieren(z: Record<string, unknown>): Record<string, unknown> {
  const n: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(z)) {
    n[k] = typeof v === 'string' && k.endsWith('_am') && v.includes('T') && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : v;
  }
  return n;
}

/** Führt eine entfernte Zeile lokal zusammen: die jüngste Änderung nach aktualisiert_am gewinnt. */
export async function zusammenfuehren(d: KompassDB, tabelle: TabellenName, zeilen: Zeile[]): Promise<number> {
  const tab = d[tabelle] as unknown as import('dexie').Table<Zeile, string>;
  let geaendert = 0;
  await d.transaction('rw', tab, async () => {
    for (const roh of zeilen) {
      const { user_id: _u, server_geaendert_am: _s, ...z } = normalisieren(roh) as Zeile & { user_id?: string };
      const lokal = await tab.get(z.id);
      if (!lokal || juenger(z.aktualisiert_am, lokal.aktualisiert_am)) {
        await tab.put(z as Zeile);
        geaendert++;
      }
    }
  });
  return geaendert;
}

export interface SyncErgebnis {
  hochgeladen: number;
  geholt: number;
}

export async function synchronisieren(d: KompassDB, fern: Fernspeicher): Promise<SyncErgebnis> {
  // 1. Warteschlange hochladen
  const warte = await d.warteschlange.toArray();
  let hochgeladen = 0;
  if (warte.length) {
    const maxNr = Math.max(...warte.map((w) => w.nr ?? 0));
    const jeTabelle = new Map<TabellenName, Set<string>>();
    for (const w of warte) {
      if (!jeTabelle.has(w.tabelle)) jeTabelle.set(w.tabelle, new Set());
      jeTabelle.get(w.tabelle)!.add(w.id);
    }
    for (const tabelle of TABELLEN) {
      const ids = jeTabelle.get(tabelle);
      if (!ids) continue;
      const zeilen = (await d[tabelle].bulkGet([...ids])).filter(Boolean) as unknown as Zeile[];
      if (zeilen.length) await fern.hochladen(tabelle, zeilen);
      hochgeladen += zeilen.length;
    }
    await d.warteschlange.where('nr').belowOrEqual(maxNr).delete();
  }

  // 2. Änderungen vom Server holen
  let geholt = 0;
  for (const tabelle of TABELLEN) {
    const schluessel = `sync:${tabelle}`;
    const cursor = (await d.meta.get(schluessel))?.wert as string | undefined;
    const seit = cursor ? new Date(Date.parse(cursor) - UEBERLAPPUNG_MS).toISOString() : null;
    const zeilen = await fern.holen(tabelle, seit);
    if (!zeilen.length) continue;
    geholt += await zusammenfuehren(d, tabelle, zeilen);
    const neuster = zeilen.reduce<string | undefined>(
      (m, z) => (z.server_geaendert_am && (!m || juenger(z.server_geaendert_am, m)) ? z.server_geaendert_am : m),
      cursor,
    );
    if (neuster) await d.meta.put({ schluessel, wert: neuster });
  }
  return { hochgeladen, geholt };
}

/** Nachbau des Servers für Tests: gleiche Regel wie der Trigger in Postgres. */
export class SpeicherFern implements Fernspeicher {
  daten = new Map<TabellenName, Map<string, Zeile>>();
  private uhr = Date.parse('2026-01-01T00:00:00Z');
  erreichbar = true;

  private tab(t: TabellenName) {
    if (!this.daten.has(t)) this.daten.set(t, new Map());
    return this.daten.get(t)!;
  }

  async hochladen(tabelle: TabellenName, zeilen: Zeile[]) {
    if (!this.erreichbar) throw new Error('offline');
    for (const z of zeilen) {
      const alt = this.tab(tabelle).get(z.id);
      if (alt && !juenger(z.aktualisiert_am, alt.aktualisiert_am)) continue;
      this.uhr += 1000;
      this.tab(tabelle).set(z.id, { ...structuredClone(z), server_geaendert_am: new Date(this.uhr).toISOString() });
    }
  }

  async holen(tabelle: TabellenName, seit: string | null) {
    if (!this.erreichbar) throw new Error('offline');
    return [...this.tab(tabelle).values()]
      .filter((z) => !seit || juenger(z.server_geaendert_am!, seit))
      .sort((a, b) => Date.parse(a.server_geaendert_am!) - Date.parse(b.server_geaendert_am!))
      .map((z) => structuredClone(z));
  }
}
