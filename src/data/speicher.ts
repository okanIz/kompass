import { sperrStatus } from '../domain/sperre';
import { db, type KompassDB } from './db';
import { STRUKTUR_TABELLEN, type Basis, type Tabellen, type TabellenName } from './typen';
import { jetzt, neueId } from './uhr';

type Neu<T extends Basis> = Omit<T, keyof Basis> & Partial<Basis>;

export class GesperrtFehler extends Error {
  constructor() {
    super('Die Struktur ist außerhalb des Quartalsfensters gesperrt.');
  }
}

const beobachter = new Set<() => void>();
/** Wird nach jeder lokalen Änderung aufgerufen, etwa um die Synchronisation anzustoßen. */
export function beiAenderung(f: () => void): () => void {
  beobachter.add(f);
  return () => beobachter.delete(f);
}

/** Neuer Datensatz mit id und Zeitstempeln. */
export function datensatz<T>(felder: object): T {
  const t = jetzt().toISOString();
  return { id: neueId(), erstellt_am: t, aktualisiert_am: t, geloescht_am: null, ...felder } as T;
}

export function anlegen<K extends TabellenName>(_tabelle: K, felder: Neu<Tabellen[K]>): Tabellen[K] {
  return datensatz<Tabellen[K]>(felder);
}

/** Zeitstempel, der sicher jünger ist als der bisherige des Datensatzes. */
function neuerStempel(vorher?: string): string {
  const t = jetzt().getTime();
  const v = vorher ? Date.parse(vorher) : 0;
  return new Date(Math.max(t, v + 1)).toISOString();
}

export async function strukturGesperrt(d: KompassDB = db()): Promise<boolean> {
  const [etappen, einstellungen, sperren] = await Promise.all([d.etappe.toArray(), d.einstellung.toArray(), d.sperre.toArray()]);
  return sperrStatus(jetzt(), etappen, einstellungen.find((e) => !e.geloescht_am), sperren.find((s) => !s.geloescht_am)).gesperrt;
}

export interface SpeicherOptionen {
  /** Nur für Ausnahmen wie den Import. */
  sperreIgnorieren?: boolean;
  d?: KompassDB;
}

/** Speichert Datensätze lokal und merkt sie für die Synchronisation vor. */
export async function speichern<K extends TabellenName>(
  tabelle: K,
  datensaetze: Tabellen[K] | Tabellen[K][],
  opt: SpeicherOptionen = {},
): Promise<void> {
  const d = opt.d ?? db();
  const liste = Array.isArray(datensaetze) ? datensaetze : [datensaetze];
  if (liste.length === 0) return;
  if (!opt.sperreIgnorieren && STRUKTUR_TABELLEN.includes(tabelle) && (await strukturGesperrt(d))) throw new GesperrtFehler();
  const tab = d[tabelle] as unknown as import('dexie').Table<Basis, string>;
  await d.transaction('rw', [tab, d.warteschlange], async () => {
    for (const x of liste) {
      const vorher = await tab.get(x.id);
      const neu = { ...x, aktualisiert_am: neuerStempel(vorher?.aktualisiert_am ?? x.aktualisiert_am) };
      await tab.put(neu);
      await d.warteschlange.add({ tabelle, id: x.id });
    }
  });
  beobachter.forEach((f) => f());
}

export async function loeschen<K extends TabellenName>(tabelle: K, datensatz: Tabellen[K], opt: SpeicherOptionen = {}) {
  await speichern(tabelle, { ...datensatz, geloescht_am: jetzt().toISOString() }, opt);
}

export async function alle<K extends TabellenName>(tabelle: K, d: KompassDB = db()): Promise<Tabellen[K][]> {
  const zeilen = (await d[tabelle].toArray()) as Tabellen[K][];
  return zeilen.filter((z) => !z.geloescht_am);
}
