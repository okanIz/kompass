import Dexie, { type Table } from 'dexie';
import type { Tabellen, TabellenName } from './typen';

export interface WarteschlangenEintrag {
  nr?: number;
  tabelle: TabellenName;
  id: string;
}

export interface Meta {
  schluessel: string;
  wert: unknown;
}

export type KompassDB = Dexie & { [K in TabellenName]: Table<Tabellen[K], string> } & {
  warteschlange: Table<WarteschlangenEintrag, number>;
  meta: Table<Meta, string>;
};

export function datenbankOeffnen(name = 'kompass'): KompassDB {
  const db = new Dexie(name) as KompassDB;
  db.version(1).stores({
    zielbild: 'id',
    bereich: 'id',
    etappe: 'id',
    ziel: 'id',
    projekt: 'id',
    aufgabe: 'id, status, geplant_fuer, projekt_id',
    gewohnheit: 'id',
    gewohnheitseintrag: 'id, gewohnheit_id, datum',
    block: 'id',
    block_ausnahme: 'id, datum',
    tag: 'id, datum',
    wochenrueckblick: 'id',
    sperre: 'id',
    einstellung: 'id',
    warteschlange: '++nr, tabelle',
    meta: 'schluessel',
  });
  return db;
}

let aktuelle: KompassDB | null = null;

export function db(): KompassDB {
  if (!aktuelle) aktuelle = datenbankOeffnen();
  return aktuelle;
}

/** Für Tests: eine andere Datenbank verwenden. */
export function dbSetzen(neu: KompassDB) {
  aktuelle = neu;
}
