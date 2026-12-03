// Datenmodell von Kompass. Feldnamen entsprechen der Spezifikation und den Spalten in Supabase.

export interface Basis {
  id: string;
  erstellt_am: string;
  aktualisiert_am: string;
  geloescht_am: string | null;
}

export type BereichArt = 'ziel' | 'alltag';
export type BereichFarbe = 'blau' | 'orange' | 'petrol' | 'violett' | 'grau';

export interface Zielbild extends Basis {
  text: string;
  zieldatum: string;
}

export interface Bereich extends Basis {
  name: string;
  art: BereichArt;
  farbe: BereichFarbe;
  reihenfolge: number;
}

export interface Etappe extends Basis {
  nummer: number;
  beginn: string;
  ende: string;
}

export type Messart = 'eintraege' | 'messwert';

export interface Ziel extends Basis {
  bereich_id: string;
  etappe_id: string;
  titel: string;
  zielwert: number;
  einheit: string;
  startwert: number | null;
  messart: Messart;
  link: string | null;
}

export type ProjektStatus = 'aktiv' | 'wartet' | 'spaeter' | 'erledigt';

export interface Projekt extends Basis {
  bereich_id: string;
  ziel_id: string | null;
  titel: string;
  status: ProjektStatus;
  frist: string | null;
  link: string | null;
}

export type AufgabeStatus = 'inbox' | 'offen' | 'wartet' | 'spaeter' | 'erledigt';

export interface Aufgabe extends Basis {
  titel: string;
  notiz: string | null;
  bereich_id: string | null;
  projekt_id: string | null;
  status: AufgabeStatus;
  ist_naechster_schritt: boolean;
  frist: string | null;
  geplant_fuer: string | null;
  prioritaet_rang: number | null;
  bonus: boolean;
  minuten_geschaetzt: number | null;
  warten_auf: string | null;
  nachfassen_am: string | null;
  quelle: 'app' | 'kurzbefehl';
  erledigt_am: string | null;
}

export interface Gewohnheit extends Basis {
  bereich_id: string;
  titel: string;
  wochenziel: number;
  obergrenze: number | null;
  minimalversion: string;
  ausloeser: string;
  aktiv: boolean;
}

export type EintragArt = 'voll' | 'minimal' | 'pause';

export interface Gewohnheitseintrag extends Basis {
  gewohnheit_id: string;
  datum: string;
  art: EintragArt;
  menge: number;
}

export type BlockArt =
  | 'morgencheck'
  | 'training'
  | 'lernen'
  | 'tagesabschluss'
  | 'rueckblick'
  | 'mealprep'
  | 'sonstiges';

export interface Block extends Basis {
  titel: string;
  bereich_id: string | null;
  /** 1 = Montag … 7 = Sonntag */
  wochentage: number[];
  beginn: string;
  ende: string;
  art: BlockArt;
}

export interface BlockAusnahme extends Basis {
  block_id: string;
  datum: string;
  aktion: 'entfaellt' | 'verschoben';
  neuer_beginn: string | null;
}

export type Ampel = 'gruen' | 'gelb' | 'rot';

export interface Tag extends Basis {
  datum: string;
  energie: number | null;
  erholung_prozent: number | null;
  ampel: Ampel | null;
  tagesabschluss_am: string | null;
}

export interface Wochenrueckblick extends Basis {
  jahr: number;
  kalenderwoche: number;
  lief_gut: string;
  blockiert: string;
  erfolge: string[];
  /** bereich_id → Fokus-Text */
  fokus_je_bereich: Record<string, string>;
  abgeschlossen_am: string | null;
  dauer_minuten: number | null;
  /** Start des Timers, damit er auf beiden Geräten gleich läuft */
  beginn_am: string | null;
}

export interface Sperre extends Basis {
  notfall_angefordert_am: string | null;
  entsperrt_bis: string | null;
}

export interface Ruhezeiten {
  /** 1 = Montag … 7 = Sonntag */
  tage: number[];
  beginn: string;
  ende: string;
}

export interface Einstellung extends Basis {
  ruhezeiten: Ruhezeiten;
  kurzbefehl_token_hash: string | null;
  zeitzone: string;
  dunkel_automatisch: boolean;
  eingerichtet_am: string | null;
}

export interface Tabellen {
  zielbild: Zielbild;
  bereich: Bereich;
  etappe: Etappe;
  ziel: Ziel;
  projekt: Projekt;
  aufgabe: Aufgabe;
  gewohnheit: Gewohnheit;
  gewohnheitseintrag: Gewohnheitseintrag;
  block: Block;
  block_ausnahme: BlockAusnahme;
  tag: Tag;
  wochenrueckblick: Wochenrueckblick;
  sperre: Sperre;
  einstellung: Einstellung;
}

export type TabellenName = keyof Tabellen;

export const TABELLEN: TabellenName[] = [
  'zielbild',
  'bereich',
  'etappe',
  'ziel',
  'projekt',
  'aufgabe',
  'gewohnheit',
  'gewohnheitseintrag',
  'block',
  'block_ausnahme',
  'tag',
  'wochenrueckblick',
  'sperre',
  'einstellung',
];

/** Tabellen, die zur Struktur gehören und der Umbausperre unterliegen. */
export const STRUKTUR_TABELLEN: TabellenName[] = ['zielbild', 'bereich', 'ziel', 'gewohnheit', 'block'];
