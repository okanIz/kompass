import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { datenbankOeffnen, type KompassDB } from './db';
import { alle, anlegen, GesperrtFehler, loeschen, speichern } from './speicher';
import { SpeicherFern, synchronisieren, zusammenfuehren } from './sync';
import { exportieren, exportPruefen, importieren, istLeer } from './austausch';
import { uhrSetzen } from './uhr';
import { TABELLEN } from './typen';
import { etappenPlanen } from '../domain/sperre';

let zaehler = 0;
const neueDb = () => datenbankOeffnen(`test-${++zaehler}`);
let zeit = Date.parse('2026-12-03T10:00:00Z');
const tick = (ms = 1000) => (zeit += ms);

beforeEach(() => uhrSetzen(() => new Date(zeit)));
afterEach(() => uhrSetzen(null));

const inbox = (titel: string) =>
  anlegen('aufgabe', {
    titel, notiz: null, bereich_id: null, projekt_id: null, status: 'inbox', ist_naechster_schritt: false,
    frist: null, geplant_fuer: null, prioritaet_rang: null, bonus: false, minuten_geschaetzt: null,
    warten_auf: null, nachfassen_am: null, quelle: 'app', erledigt_am: null,
  });

describe('Synchronisation', () => {
  let iphone: KompassDB;
  let pc: KompassDB;
  let fern: SpeicherFern;
  beforeEach(() => {
    iphone = neueDb();
    pc = neueDb();
    fern = new SpeicherFern();
  });

  it('ohne Netz erfasste Einträge kommen nach der Wiederverbindung auf dem anderen Gerät an', async () => {
    fern.erreichbar = false;
    await speichern('aufgabe', inbox('Couch verkaufen'), { d: iphone });
    await expect(synchronisieren(iphone, fern)).rejects.toThrow();
    expect(await iphone.warteschlange.count()).toBe(1);

    fern.erreichbar = true;
    const r = await synchronisieren(iphone, fern);
    expect(r.hochgeladen).toBe(1);
    expect(await iphone.warteschlange.count()).toBe(0);

    await synchronisieren(pc, fern);
    expect((await alle('aufgabe', pc)).map((a) => a.titel)).toEqual(['Couch verkaufen']);
  });

  it('die jüngste Änderung gewinnt, Löschungen sind Markierungen', async () => {
    const a = inbox('Entwurf');
    await speichern('aufgabe', a, { d: iphone });
    await synchronisieren(iphone, fern);
    await synchronisieren(pc, fern);

    tick();
    await speichern('aufgabe', { ...a, titel: 'vom iPhone' }, { d: iphone });
    tick();
    const amPc = (await pc.aufgabe.get(a.id))!;
    await speichern('aufgabe', { ...amPc, titel: 'vom PC (jünger)' }, { d: pc });

    await synchronisieren(pc, fern);
    await synchronisieren(iphone, fern); // lädt die ältere Änderung hoch, der Server verwirft sie
    await synchronisieren(pc, fern);
    expect((await iphone.aufgabe.get(a.id))!.titel).toBe('vom PC (jünger)');
    expect((await pc.aufgabe.get(a.id))!.titel).toBe('vom PC (jünger)');

    tick();
    await loeschen('aufgabe', (await iphone.aufgabe.get(a.id))!, { d: iphone });
    await synchronisieren(iphone, fern);
    await synchronisieren(pc, fern);
    expect(await alle('aufgabe', pc)).toEqual([]);
    expect((await pc.aufgabe.get(a.id))!.geloescht_am).not.toBeNull();
  });

  it('holt nur Änderungen seit dem letzten Abgleich', async () => {
    await speichern('aufgabe', inbox('eins'), { d: iphone });
    await synchronisieren(iphone, fern);
    expect((await synchronisieren(pc, fern)).geholt).toBe(1);
    expect((await synchronisieren(pc, fern)).geholt).toBe(0);
  });
});

describe('Zeitstempel vom Server', () => {
  it('werden vereinheitlicht, Datumsfelder bleiben', async () => {
    const d = neueDb();
    const a = { ...inbox('x'), aktualisiert_am: '2026-12-03T10:00:00.5+00:00', nachfassen_am: '2026-12-10' };
    await zusammenfuehren(d, 'aufgabe', [a as never]);
    const z = (await d.aufgabe.get(a.id))!;
    expect(z.aktualisiert_am).toBe('2026-12-03T10:00:00.500Z');
    expect(z.nachfassen_am).toBe('2026-12-10');
  });
});

describe('Umbausperre beim Speichern', () => {
  it('verhindert Änderungen an der Struktur außerhalb des Quartalsfensters', async () => {
    const d = neueDb();
    const e = etappenPlanen('2026-12-07', '2027-10-31').map((x) => anlegen('etappe', x));
    await speichern('etappe', e, { d });
    await speichern('einstellung', anlegen('einstellung', {
      ruhezeiten: { tage: [1, 2, 3, 4, 5], beginn: '08:30', ende: '17:30' }, kurzbefehl_token_hash: null,
      zeitzone: 'Europe/Berlin', dunkel_automatisch: true, eingerichtet_am: '2026-12-03T10:00:00Z',
    }), { d });
    const b = anlegen('bereich', { name: 'Sport und Körper', art: 'ziel', farbe: 'orange', reihenfolge: 2 });
    await speichern('bereich', b, { d }); // vor Etappe 1: offen
    zeit = Date.parse('2027-01-15T10:00:00Z');
    await expect(speichern('bereich', { ...b, name: 'Sport' }, { d })).rejects.toBeInstanceOf(GesperrtFehler);
    // Aufgaben bleiben immer änderbar
    await speichern('aufgabe', inbox('geht immer'), { d });
    zeit = Date.parse('2026-12-03T10:00:00Z');
  });
});

describe('Export und Import', () => {
  it('ein Export, in ein leeres Konto importiert, stellt alle Daten vollständig wieder her', async () => {
    const quelle = neueDb();
    const a = inbox('Bettgestell auswählen');
    await speichern('aufgabe', [a, inbox('Streichen planen')], { d: quelle });
    await loeschen('aufgabe', a, { d: quelle });
    await speichern('bereich', anlegen('bereich', { name: 'Sozialleben', art: 'ziel', farbe: 'violett', reihenfolge: 4 }), { d: quelle });
    const datei = exportPruefen(JSON.parse(JSON.stringify(await exportieren(quelle, new Date(zeit)))));

    const ziel = neueDb();
    expect(await istLeer(ziel)).toBe(true);
    await importieren(ziel, datei);
    for (const t of TABELLEN) {
      const sortiert = async (d: KompassDB) => ((await d[t].toArray()) as { id: string }[]).sort((x, y) => x.id.localeCompare(y.id));
      expect(await sortiert(ziel)).toEqual(await sortiert(quelle));
    }
    // und geht anschließend in die Synchronisation
    const fern = new SpeicherFern();
    expect((await synchronisieren(ziel, fern)).hochgeladen).toBe(3);
  });

  it('lehnt fremde Dateien ab', () => {
    expect(() => exportPruefen({ foo: 1 })).toThrow();
  });
});
