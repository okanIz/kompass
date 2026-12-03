// Datum und Zeit in Europe/Berlin. Daten sind Zeichenketten im Format JJJJ-MM-TT.

export const ZEITZONE = 'Europe/Berlin';

const teileFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZEITZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function teile(jetzt: Date) {
  const t: Record<string, string> = {};
  for (const p of teileFormat.formatToParts(jetzt)) t[p.type] = p.value;
  return t;
}

/** Heutiges Datum in Berlin. */
export function datumBerlin(jetzt: Date): string {
  const t = teile(jetzt);
  return `${t.year}-${t.month}-${t.day}`;
}

/** Uhrzeit in Berlin als HH:MM. */
export function uhrzeitBerlin(jetzt: Date): string {
  const t = teile(jetzt);
  return `${t.hour}:${t.minute}`;
}

function alsUtc(datum: string): Date {
  const [j, m, d] = datum.split('-').map(Number);
  return new Date(Date.UTC(j, m - 1, d));
}

function ausUtc(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function plusTage(datum: string, tage: number): string {
  const d = alsUtc(datum);
  d.setUTCDate(d.getUTCDate() + tage);
  return ausUtc(d);
}

export function tageZwischen(von: string, bis: string): number {
  return Math.round((alsUtc(bis).getTime() - alsUtc(von).getTime()) / 86400000);
}

/** 1 = Montag … 7 = Sonntag */
export function wochentag(datum: string): number {
  const w = alsUtc(datum).getUTCDay();
  return w === 0 ? 7 : w;
}

export function wochenbeginn(datum: string): string {
  return plusTage(datum, 1 - wochentag(datum));
}

export function naechsterMontag(datum: string): string {
  return plusTage(wochenbeginn(datum), 7);
}

/** Kalenderwoche nach deutscher Regel (ISO 8601). */
export function kalenderwoche(datum: string): { jahr: number; kw: number } {
  const donnerstag = plusTage(datum, 4 - wochentag(datum));
  const jahr = Number(donnerstag.slice(0, 4));
  const kw = Math.floor(tageZwischen(`${jahr}-01-01`, donnerstag) / 7) + 1;
  return { jahr, kw };
}

export function wochenTage(beginn: string): string[] {
  return Array.from({ length: 7 }, (_, i) => plusTage(beginn, i));
}

export const WOCHENTAG_NAMEN = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const WOCHENTAG_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MONATE = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

/** „Donnerstag, 3. Dezember“ */
export function datumLang(datum: string): string {
  const [, m, d] = datum.split('-').map(Number);
  return `${WOCHENTAG_NAMEN[wochentag(datum) - 1]}, ${d}. ${MONATE[m - 1]}`;
}

/** „3. Dezember 2026“ */
export function datumMitJahr(datum: string): string {
  const [j, m, d] = datum.split('-').map(Number);
  return `${d}. ${MONATE[m - 1]} ${j}`;
}

export function minutenAus(uhrzeit: string): number {
  const [h, m] = uhrzeit.split(':').map(Number);
  return h * 60 + m;
}
