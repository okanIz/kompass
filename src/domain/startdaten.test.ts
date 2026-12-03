import { describe, expect, it } from 'vitest';
import { fehlendeAngaben, startdaten, startdatensaetze } from './startdaten';

let n = 0;
const neu = <T,>(x: object) => ({ id: `id${++n}`, erstellt_am: '', aktualisiert_am: '', geloescht_am: null, ...x }) as T;

describe('Einrichtungsassistent', () => {
  it('verlangt die Werte in eckigen Klammern', () => {
    const d = startdaten();
    expect(fehlendeAngaben(d, 0)).toEqual([]);
    expect(fehlendeAngaben(d, 1)).toContain('Zielgewicht');
    expect(fehlendeAngaben(d, 1)).toContain('Lernzeit in Minuten pro Woche');
    expect(fehlendeAngaben(d, 2)).toEqual(['Wochenziel für Ausdauer am Morgen']);
    expect(fehlendeAngaben(d, 3)).toContain('2 bis 3 Trainingsabende');
    expect(fehlendeAngaben(d, 4)).toHaveLength(2);
  });

  it('erzeugt Bereiche, Etappen, Ziele, Gewohnheiten, Standardwoche und Projekte', () => {
    const d = startdaten();
    Object.assign(d.beruf, { titel: 'Gehaltsgespräch vorbereitet', zielwert: '1', einheit: 'Gespräch' });
    Object.assign(d.sport, { zielgewicht: '82' });
    Object.assign(d.lesen, { lernminuten: '180' });
    d.gewohnheiten[1].wochenziel = '3';
    d.trainingTage = [1, 3];
    d.lernTage = [2, 4, 5];
    d.projekte[0].naechsterSchritt = 'Couch fotografieren';
    d.projekte[1].uebernehmen = false;
    for (let s = 0; s <= 4; s++) expect(fehlendeAngaben(d, s)).toEqual([]);
    const r = startdatensaetze(d, '2026-12-03', '2026-12-03T20:00:00.000Z', neu);
    expect(r.bereiche.map((b) => b.name)).toEqual(['Beruf und Aufstieg', 'Sport und Körper', 'Lesen und Weiterbildung', 'Sozialleben', 'Alltag und Projekte']);
    expect(r.etappen[0]).toMatchObject({ nummer: 1, beginn: '2026-12-07' });
    expect(r.ziele.find((z) => z.titel === 'Zielgewicht')).toMatchObject({ zielwert: 82, messart: 'messwert', startwert: null });
    expect(r.gewohnheiten[0]).toMatchObject({ wochenziel: 2, obergrenze: 3, ausloeser: 'Mo, Mi um 18:00 Uhr' });
    expect(r.bloecke.find((b) => b.art === 'training')!.wochentage).toEqual([1, 3]);
    expect(r.projekte).toHaveLength(1);
    expect(r.aufgaben.filter((a) => a.ist_naechster_schritt).map((a) => a.titel)).toEqual(['Couch fotografieren']);
    expect(r.aufgaben.filter((a) => a.status === 'spaeter')).toHaveLength(7);
    expect(r.einstellung.eingerichtet_am).toBe('2026-12-03T20:00:00.000Z');
  });
});
