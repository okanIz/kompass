// Hilfen für Tests: kleine Fabriken für Datensätze.
import type { Aufgabe, Bereich, Einstellung, Etappe, Gewohnheit, Gewohnheitseintrag, Projekt } from '../data/typen';

let n = 0;
const basis = () => ({
  id: `t${++n}`,
  erstellt_am: '2026-12-01T00:00:00.000Z',
  aktualisiert_am: '2026-12-01T00:00:00.000Z',
  geloescht_am: null,
});

export const aufgabe = (x: Partial<Aufgabe> = {}): Aufgabe => ({
  ...basis(),
  titel: 'Aufgabe',
  notiz: null,
  bereich_id: null,
  projekt_id: null,
  status: 'offen',
  ist_naechster_schritt: false,
  frist: null,
  geplant_fuer: null,
  prioritaet_rang: null,
  bonus: false,
  minuten_geschaetzt: null,
  warten_auf: null,
  nachfassen_am: null,
  quelle: 'app',
  erledigt_am: null,
  ...x,
});

export const bereich = (x: Partial<Bereich> = {}): Bereich => ({
  ...basis(),
  name: 'Bereich',
  art: 'ziel',
  farbe: 'blau',
  reihenfolge: 1,
  ...x,
});

export const projekt = (x: Partial<Projekt> = {}): Projekt => ({
  ...basis(),
  bereich_id: 'b',
  ziel_id: null,
  titel: 'Projekt',
  status: 'aktiv',
  frist: null,
  link: null,
  ...x,
});

export const gewohnheit = (x: Partial<Gewohnheit> = {}): Gewohnheit => ({
  ...basis(),
  bereich_id: 'b',
  titel: 'Gewohnheit',
  wochenziel: 2,
  obergrenze: null,
  minimalversion: '',
  ausloeser: '',
  aktiv: true,
  ...x,
});

export const eintrag = (x: Partial<Gewohnheitseintrag> = {}): Gewohnheitseintrag => ({
  ...basis(),
  gewohnheit_id: 'g',
  datum: '2026-12-07',
  art: 'voll',
  menge: 1,
  ...x,
});

export const etappe = (x: Partial<Etappe> = {}): Etappe => ({ ...basis(), nummer: 1, beginn: '2026-12-07', ende: '2027-03-07', ...x });

export const einstellung = (x: Partial<Einstellung> = {}): Einstellung => ({
  ...basis(),
  ruhezeiten: { tage: [1, 2, 3, 4, 5], beginn: '08:30', ende: '17:30' },
  kurzbefehl_token_hash: null,
  zeitzone: 'Europe/Berlin',
  dunkel_automatisch: true,
  eingerichtet_am: '2026-12-03T20:00:00.000Z',
  ...x,
});
