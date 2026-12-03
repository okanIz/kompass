// Abläufe der App: verbinden Fachlogik und Speicher.
import { alsBonusEinplanen, alsPrioritaetEinplanen, erledigen, naechsterSchritt, wiederOeffnen } from '../domain/aufgaben';
import { ampelAus } from '../domain/ampel';
import { datumBerlin, plusTage } from '../domain/kalender';
import { db } from './db';
import { alle, anlegen, loeschen, speichern } from './speicher';
import type { Aufgabe, Block, EintragArt, Gewohnheit, Projekt, Tag } from './typen';
import { jetzt } from './uhr';

export function neueAufgabe(titel: string, x: Partial<Aufgabe> = {}): Aufgabe {
  return anlegen('aufgabe', {
    titel: titel.trim(),
    notiz: null,
    bereich_id: null,
    projekt_id: null,
    status: 'inbox',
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
}

/** Gedanken in die Inbox. */
export async function erfassen(titel: string): Promise<Aufgabe | null> {
  if (!titel.trim()) return null;
  const a = neueAufgabe(titel);
  await speichern('aufgabe', a);
  return a;
}

export async function aufgabeSpeichern(a: Aufgabe) {
  await speichern('aufgabe', a);
}

export async function aufgabeLoeschen(a: Aufgabe) {
  await loeschen('aufgabe', a);
}

export async function sofortErledigt(a: Aufgabe) {
  await speichern('aufgabe', erledigen(a, jetzt()));
}

export async function spaeter(a: Aufgabe) {
  await speichern('aufgabe', { ...a, status: 'spaeter', geplant_fuer: null, prioritaet_rang: null, bonus: false, ist_naechster_schritt: false });
}

export interface EinplanenOptionen {
  datum: string;
  prioritaet: boolean;
  bereich_id?: string | null;
  minuten?: number | null;
}

let warteschlange: Promise<unknown> = Promise.resolve();
/** Führt Abläufe nacheinander aus, damit zwei schnelle Einplanungen nicht denselben Rang bekommen. */
function nacheinander<T>(f: () => Promise<T>): Promise<T> {
  const p = warteschlange.then(f, f);
  warteschlange = p.catch(() => undefined);
  return p;
}

/** Einplanen. Ist der Tag schon voll, landet die Aufgabe im Bonus. Gibt zurück, ob sie im Bonus landete. */
export function einplanen(a: Aufgabe, o: EinplanenOptionen): Promise<boolean> {
  return nacheinander(() => einplanenJetzt(a, o));
}

async function einplanenJetzt(a: Aufgabe, o: EinplanenOptionen): Promise<boolean> {
  const mitFeldern: Aufgabe = {
    ...a,
    bereich_id: o.bereich_id !== undefined ? o.bereich_id : a.bereich_id,
    minuten_geschaetzt: o.minuten !== undefined ? o.minuten : a.minuten_geschaetzt,
  };
  if (!o.prioritaet) {
    await speichern('aufgabe', alsBonusEinplanen(mitFeldern, o.datum));
    return true;
  }
  const r = alsPrioritaetEinplanen(mitFeldern, o.datum, await alle('aufgabe'));
  await speichern('aufgabe', r.aufgabe);
  return r.imBonus;
}

/** Aus den Prioritäten in den Bonus des gleichen Tages. */
export async function inDenBonus(a: Aufgabe) {
  await speichern('aufgabe', { ...a, prioritaet_rang: null, bonus: true });
}

export async function umschalten(a: Aufgabe): Promise<Aufgabe> {
  const neu = a.status === 'erledigt' ? wiederOeffnen(a) : erledigen(a, jetzt());
  await speichern('aufgabe', neu);
  return neu;
}

/** Ordnet eine Aufgabe einem Projekt zu. Fehlt dem Projekt ein nächster Schritt, wird sie es. */
export async function zuProjekt(a: Aufgabe, p: Projekt, als: 'naechster_schritt' | 'spaeter' | 'auto' = 'auto') {
  const aufgaben = await alle('aufgabe');
  const hatSchritt = !!naechsterSchritt(p, aufgaben.filter((x) => x.id !== a.id));
  const wirdSchritt = als === 'naechster_schritt' || (als === 'auto' && !hatSchritt);
  if (wirdSchritt && hatSchritt) {
    const alt = naechsterSchritt(p, aufgaben)!;
    await speichern('aufgabe', { ...alt, ist_naechster_schritt: false, status: 'spaeter' });
  }
  await speichern('aufgabe', {
    ...a,
    projekt_id: p.id,
    bereich_id: a.bereich_id ?? p.bereich_id,
    status: wirdSchritt ? 'offen' : 'spaeter',
    ist_naechster_schritt: wirdSchritt,
  });
  return wirdSchritt;
}

export async function naechsterSchrittSetzen(p: Projekt, titel: string) {
  if (!titel.trim()) return;
  await speichern('aufgabe', neueAufgabe(titel, { projekt_id: p.id, bereich_id: p.bereich_id, status: 'offen', ist_naechster_schritt: true }));
}

export async function zumNaechstenSchritt(a: Aufgabe, p: Projekt) {
  await zuProjekt(a, p, 'naechster_schritt');
}

export async function projektAnlegen(titel: string, bereich_id: string, status: Projekt['status'] = 'aktiv'): Promise<Projekt> {
  const p = anlegen('projekt', { titel: titel.trim(), bereich_id, ziel_id: null, status, frist: null, link: null });
  await speichern('projekt', p);
  return p;
}

export async function projektSpeichern(p: Projekt) {
  await speichern('projekt', p);
}

export async function wartenAuf(titel: string, wer: string, nachfassen_am: string, projekt?: Projekt) {
  await speichern(
    'aufgabe',
    neueAufgabe(titel, { status: 'wartet', warten_auf: wer, nachfassen_am, projekt_id: projekt?.id ?? null, bereich_id: projekt?.bereich_id ?? null }),
  );
}

// Gewohnheiten

export async function gewohnheitEintragen(g: Gewohnheit, art: EintragArt, datum: string) {
  const d = db();
  if (art === 'pause') {
    // Ein Pausentag ersetzt die Einträge dieses Tages
    const vorhanden = (await d.gewohnheitseintrag.where('datum').equals(datum).toArray()).filter(
      (e) => e.gewohnheit_id === g.id && !e.geloescht_am,
    );
    for (const e of vorhanden) await loeschen('gewohnheitseintrag', e);
  }
  await speichern('gewohnheitseintrag', anlegen('gewohnheitseintrag', { gewohnheit_id: g.id, datum, art, menge: 1 }));
}

export async function letztenEintragEntfernen(g: Gewohnheit, von: string, bis: string) {
  const eintraege = (await alle('gewohnheitseintrag'))
    .filter((e) => e.gewohnheit_id === g.id && e.datum >= von && e.datum <= bis)
    .sort((a, b) => b.erstellt_am.localeCompare(a.erstellt_am));
  if (eintraege[0]) await loeschen('gewohnheitseintrag', eintraege[0]);
}

// Tag und Morgen-Check

export async function tagHolen(datum: string): Promise<Tag> {
  const vorhanden = (await db().tag.where('datum').equals(datum).toArray()).find((t) => !t.geloescht_am);
  return vorhanden ?? anlegen('tag', { datum, energie: null, erholung_prozent: null, ampel: null, tagesabschluss_am: null });
}

export async function morgenCheckSpeichern(datum: string, energie: number | null, erholung: number | null) {
  const t = await tagHolen(datum);
  await speichern('tag', { ...t, energie, erholung_prozent: erholung, ampel: ampelAus(energie, erholung) });
}

export async function tagesabschlussVermerken(datum: string) {
  const t = await tagHolen(datum);
  await speichern('tag', { ...t, tagesabschluss_am: jetzt().toISOString() });
}

// Standardwoche

export async function blockAusnahme(b: Block, datum: string, aktion: 'entfaellt' | 'verschoben' | 'zuruecksetzen', neuer_beginn?: string) {
  const vorhanden = (await alle('block_ausnahme')).filter((a) => a.block_id === b.id && a.datum === datum);
  for (const a of vorhanden) await loeschen('block_ausnahme', a);
  if (aktion === 'zuruecksetzen') return;
  await speichern('block_ausnahme', anlegen('block_ausnahme', { block_id: b.id, datum, aktion, neuer_beginn: neuer_beginn ?? null }));
}

export function heute(): string {
  return datumBerlin(jetzt());
}

/** Ein fälliges „Warten auf“ als Priorität: eigene Aufgabe zum Nachfassen, das Warten läuft eine Woche weiter. */
export async function nachfassenEinplanen(a: Aufgabe, datum: string) {
  await speichern('aufgabe', { ...a, nachfassen_am: plusTage(datum, 7) });
  await einplanen(neueAufgabe(`Nachfassen: ${a.titel}${a.warten_auf ? ` (${a.warten_auf})` : ''}`, { projekt_id: a.projekt_id, bereich_id: a.bereich_id }), {
    datum,
    prioritaet: true,
  });
}
