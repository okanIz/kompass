import { describe, expect, it } from 'vitest';
import { ampelAus } from './ampel';
import { alsPrioritaetEinplanen, keinZielbereich, prioritaetenFuer } from './aufgaben';
import { offeneEntscheidungen } from './entscheidungen';
import { anteiligesZiel, wochenstand } from './gewohnheiten';
import { bloeckeFuer, trainingUndLernenGleicherTag } from './standardwoche';
import { etappenPlanen, notfallAnfordern, sperrStatus } from './sperre';
import { abschlussPruefen, entscheidungAnwenden, offeneVonHeute, vorschlaegeFuer } from './tagesabschluss';
import { erfolgsliste, offenesInNaechsteWoche, rueckblickPruefen } from './wochenrueckblick';
import { aufgabe, bereich, eintrag, einstellung, etappe, gewohnheit, projekt } from './testdaten';
import type { Block, Wochenrueckblick } from '../data/typen';

describe('Ampel', () => {
  it('Energie 1 bis 5', () => {
    expect([1, 2, 3, 4, 5].map((e) => ampelAus(e, null))).toEqual(['rot', 'rot', 'gelb', 'gruen', 'gruen']);
  });
  it('Erholung in Prozent', () => {
    expect(ampelAus(null, 100)).toBe('gruen');
    expect(ampelAus(null, 67)).toBe('gruen');
    expect(ampelAus(null, 66)).toBe('gelb');
    expect(ampelAus(null, 34)).toBe('gelb');
    expect(ampelAus(null, 33)).toBe('rot');
    expect(ampelAus(null, 0)).toBe('rot');
    expect(ampelAus(null, null)).toBeNull();
  });
});

describe('Prioritäten', () => {
  const tag = '2026-12-03';
  it('eine vierte Priorität landet automatisch im Bonus', () => {
    let liste = [aufgabe(), aufgabe(), aufgabe(), aufgabe()];
    const ergebnisse = liste.map((a) => {
      const r = alsPrioritaetEinplanen(a, tag, liste);
      liste = liste.map((x) => (x.id === a.id ? r.aufgabe : x));
      return r;
    });
    expect(ergebnisse.map((r) => r.imBonus)).toEqual([false, false, false, true]);
    expect(prioritaetenFuer(liste, tag).map((a) => a.prioritaet_rang)).toEqual([1, 2, 3]);
    expect(ergebnisse[3].aufgabe.bonus).toBe(true);
    expect(ergebnisse[3].aufgabe.prioritaet_rang).toBeNull();
  });
  it('füllt freie Ränge auf', () => {
    const a1 = aufgabe({ geplant_fuer: tag, prioritaet_rang: 1 });
    const a3 = aufgabe({ geplant_fuer: tag, prioritaet_rang: 3 });
    const neu = aufgabe();
    expect(alsPrioritaetEinplanen(neu, tag, [a1, a3, neu]).aufgabe.prioritaet_rang).toBe(2);
  });
  it('Hinweis, wenn keine Priorität zu einem Zielbereich gehört', () => {
    const ziel = bereich({ art: 'ziel' });
    const alltag = bereich({ art: 'alltag' });
    const p = projekt({ bereich_id: ziel.id });
    const prios = [aufgabe({ bereich_id: alltag.id }), aufgabe()];
    expect(keinZielbereich(prios, [ziel, alltag], [p])).toBe(true);
    expect(keinZielbereich([...prios, aufgabe({ projekt_id: p.id })], [ziel, alltag], [p])).toBe(false);
    expect(keinZielbereich([], [ziel], [])).toBe(false);
  });
});

describe('Offene Entscheidungen', () => {
  it('zählen Inbox, Überfälliges, Projekte ohne Schritt und fälliges Nachfassen', () => {
    const p1 = projekt();
    const p2 = projekt();
    const aufgaben = [
      aufgabe({ status: 'inbox' }),
      aufgabe({ status: 'inbox', geloescht_am: '2026-12-01T00:00:00Z' }),
      aufgabe({ frist: '2026-12-01' }),
      aufgabe({ geplant_fuer: '2026-12-02' }),
      aufgabe({ geplant_fuer: '2026-12-03' }),
      aufgabe({ projekt_id: p1.id, ist_naechster_schritt: true }),
      aufgabe({ status: 'wartet', nachfassen_am: '2026-12-03' }),
      aufgabe({ status: 'wartet', nachfassen_am: '2026-12-10' }),
    ];
    const r = offeneEntscheidungen(aufgaben, [p1, p2, projekt({ status: 'spaeter' })], '2026-12-03');
    expect(r).toEqual({ inbox: 1, ueberfaellig: 2, projekteOhneSchritt: 1, nachfassen: 1, gesamt: 5 });
  });
});

describe('Gewohnheiten', () => {
  const montag = '2026-12-07';
  it('Minimalversion zählt als erfüllt und bleibt gekennzeichnet', () => {
    const g = gewohnheit({ id: 'g', wochenziel: 2 });
    const s = wochenstand(g, [eintrag({ art: 'voll' }), eintrag({ art: 'minimal', datum: '2026-12-08' })], montag);
    expect(s).toMatchObject({ voll: 1, minimal: 1, erfuellt: 2, erreicht: true });
  });
  it('Pausentag senkt das Wochenziel anteilig', () => {
    expect(anteiligesZiel(7, 1)).toBe(6);
    expect(anteiligesZiel(7, 7)).toBe(0);
    expect(anteiligesZiel(2, 4)).toBe(1);
    const g = gewohnheit({ id: 'g', wochenziel: 7 });
    const s = wochenstand(g, [eintrag({ art: 'pause', datum: '2026-12-08' }), eintrag({ art: 'pause', datum: '2026-12-09' })], montag);
    expect(s.pausentage).toBe(2);
    expect(s.ziel).toBe(5);
  });
  it('Obergrenze überschritten', () => {
    const g = gewohnheit({ id: 'g', wochenziel: 2, obergrenze: 3 });
    const vier = [7, 8, 9, 10].map((d) => eintrag({ datum: `2026-12-${String(d).padStart(2, '0')}` }));
    expect(wochenstand(g, vier.slice(0, 3), montag).ueberObergrenze).toBe(false);
    expect(wochenstand(g, vier, montag).ueberObergrenze).toBe(true);
  });
  it('zählt nur Einträge der Woche', () => {
    const g = gewohnheit({ id: 'g' });
    expect(wochenstand(g, [eintrag({ datum: '2026-12-06' }), eintrag({ datum: '2026-12-14' })], montag).erfuellt).toBe(0);
  });
});

describe('Standardwoche', () => {
  const block = (x: Partial<Block>): Block => ({
    id: x.id ?? 'b',
    erstellt_am: '', aktualisiert_am: '', geloescht_am: null,
    titel: 'Block', bereich_id: null, wochentage: [1, 2, 3, 4, 5, 6, 7], beginn: '07:00', ende: '07:10', art: 'sonstiges', ...x,
  });
  it('liefert die Blöcke des Tages mit Ausnahmen', () => {
    const b1 = block({ id: 'a', beginn: '21:00', ende: '21:10' });
    const b2 = block({ id: 'b', wochentage: [4], beginn: '18:00', ende: '19:00' });
    const b3 = block({ id: 'c', wochentage: [4], beginn: '07:00', ende: '07:05' });
    const r = bloeckeFuer('2026-12-03', [b1, b2, b3], [
      { id: 'x', erstellt_am: '', aktualisiert_am: '', geloescht_am: null, block_id: 'b', datum: '2026-12-03', aktion: 'verschoben', neuer_beginn: '19:30' },
      { id: 'y', erstellt_am: '', aktualisiert_am: '', geloescht_am: null, block_id: 'c', datum: '2026-12-03', aktion: 'entfaellt', neuer_beginn: null },
    ]);
    expect(r.map((x) => [x.block.id, x.beginn, x.ende])).toEqual([['b', '19:30', '20:30'], ['a', '21:00', '21:10']]);
    expect(bloeckeFuer('2026-12-04', [b2], []).length).toBe(0);
  });
  it('erkennt Training und Lernfenster am selben Abend', () => {
    expect(trainingUndLernenGleicherTag([block({ art: 'training', wochentage: [1, 3] }), block({ art: 'lernen', wochentage: [2, 3, 4] })])).toEqual([3]);
  });
});

describe('Umbausperre', () => {
  const etappen = etappenPlanen('2026-12-07', '2027-10-31').map((e) => etappe(e));
  const um = (iso: string) => new Date(iso);
  it('plant Etappen zu 13 Wochen bis Oktober 2027', () => {
    expect(etappen[0]).toMatchObject({ nummer: 1, beginn: '2026-12-07', ende: '2027-03-07' });
    expect(etappen[1].beginn).toBe('2027-03-08');
    expect(etappen.at(-1)!.beginn <= '2027-10-31').toBe(true);
    expect(etappen.at(-1)!.ende >= '2027-10-31').toBe(true);
  });
  it('offen während der Einrichtung und vor der ersten Etappe', () => {
    expect(sperrStatus(um('2026-12-03T12:00:00Z'), etappen, einstellung({ eingerichtet_am: null }), undefined).gesperrt).toBe(false);
    expect(sperrStatus(um('2026-12-05T12:00:00Z'), etappen, einstellung(), undefined)).toMatchObject({ gesperrt: false, grund: 'vor_etappe' });
  });
  it('offen in den ersten 7 Tagen jeder Etappe, sonst gesperrt', () => {
    expect(sperrStatus(um('2026-12-13T12:00:00Z'), etappen, einstellung(), undefined).gesperrt).toBe(false);
    expect(sperrStatus(um('2026-12-14T12:00:00Z'), etappen, einstellung(), undefined).gesperrt).toBe(true);
    expect(sperrStatus(um('2027-03-10T12:00:00Z'), etappen, einstellung(), undefined).gesperrt).toBe(false);
  });
  it('Notfall-Entsperrung greift frühestens nach 24 Stunden', () => {
    const anfrage = um('2027-01-10T10:00:00Z');
    const n = notfallAnfordern(anfrage);
    const sperre = { id: 's', erstellt_am: '', aktualisiert_am: '', geloescht_am: null, ...n };
    expect(sperrStatus(um('2027-01-10T10:00:00Z'), etappen, einstellung(), sperre).gesperrt).toBe(true);
    expect(sperrStatus(um('2027-01-11T09:59:00Z'), etappen, einstellung(), sperre).gesperrt).toBe(true);
    expect(sperrStatus(um('2027-01-11T10:00:00Z'), etappen, einstellung(), sperre)).toMatchObject({ gesperrt: false, grund: 'notfall' });
    expect(sperrStatus(um('2027-01-12T10:00:00Z'), etappen, einstellung(), sperre).gesperrt).toBe(true);
  });
});

describe('Tagesabschluss', () => {
  const heute = '2026-12-03';
  const morgen = '2026-12-04';
  const jetzt = new Date('2026-12-03T20:00:00Z');
  it('jede offene Aufgabe von heute bekommt einen neuen Zustand, morgen startet mit 3 Prioritäten', () => {
    let aufgaben = [
      aufgabe({ geplant_fuer: heute, prioritaet_rang: 1 }),
      aufgabe({ geplant_fuer: heute, prioritaet_rang: 2, status: 'erledigt' }),
      aufgabe({ geplant_fuer: heute, bonus: true }),
      aufgabe({ geplant_fuer: '2026-12-01' }),
      aufgabe({ status: 'inbox' }),
    ];
    expect(offeneVonHeute(aufgaben, heute).length).toBe(3);
    expect(abschlussPruefen(aufgaben, heute, morgen).moeglich).toBe(false);
    const [a, , c, d] = aufgaben;
    const neu = new Map([
      [a.id, entscheidungAnwenden(a, { art: 'morgen' }, morgen, jetzt)],
      [c.id, entscheidungAnwenden(c, { art: 'spaeter' }, morgen, jetzt)],
      [d.id, entscheidungAnwenden(d, { art: 'loeschen' }, morgen, jetzt)],
    ]);
    aufgaben = aufgaben.map((x) => neu.get(x.id) ?? x);
    expect(offeneVonHeute(aufgaben, heute).length).toBe(0);
    expect(aufgaben[0]).toMatchObject({ geplant_fuer: morgen, prioritaet_rang: null });
    expect(aufgaben[2].status).toBe('spaeter');
    expect(aufgaben[3].geloescht_am).not.toBeNull();
    // drei Prioritäten für morgen
    const extra = [aufgabe(), aufgabe()];
    aufgaben = [...aufgaben, ...extra];
    for (const id of [aufgaben[0].id, extra[0].id, extra[1].id]) {
      const x = aufgaben.find((y) => y.id === id)!;
      const r = alsPrioritaetEinplanen(x, morgen, aufgaben).aufgabe;
      aufgaben = aufgaben.map((y) => (y.id === id ? r : y));
    }
    expect(abschlussPruefen(aufgaben, heute, morgen)).toEqual({ offenOhneEntscheidung: 0, prioritaetenMorgen: 3, moeglich: true });
  });
  it('Vorschläge: Fristen, nächste Schritte der Ziele, fälliges Nachfassen', () => {
    const ziel = bereich({ art: 'ziel' });
    const alltag = bereich({ art: 'alltag' });
    const pz = projekt({ bereich_id: ziel.id });
    const pa = projekt({ bereich_id: alltag.id });
    const frist = aufgabe({ titel: 'Frist', frist: morgen });
    const sz = aufgabe({ titel: 'Zielschritt', projekt_id: pz.id, ist_naechster_schritt: true });
    const sa = aufgabe({ titel: 'Alltagsschritt', projekt_id: pa.id, ist_naechster_schritt: true });
    const warten = aufgabe({ titel: 'Nachfassen', status: 'wartet', nachfassen_am: heute });
    const v = vorschlaegeFuer(morgen, [sa, warten, sz, frist, aufgabe({ status: 'spaeter' })], [pz, pa], [ziel, alltag]);
    expect(v.map((x) => [x.aufgabe.titel, x.grund])).toEqual([
      ['Frist', 'frist'],
      ['Zielschritt', 'zielschritt'],
      ['Nachfassen', 'nachfassen'],
      ['Alltagsschritt', 'schritt'],
    ]);
  });
});

describe('Wochenrückblick', () => {
  const montag = '2026-12-07';
  it('abschließen nur mit Fokus je Zielbereich und 3 Prioritäten für Montag', () => {
    const b1 = bereich({ art: 'ziel' });
    const b2 = bereich({ art: 'ziel' });
    const b3 = bereich({ art: 'alltag' });
    const prios = [1, 2, 3].map((r) => aufgabe({ geplant_fuer: montag, prioritaet_rang: r }));
    expect(rueckblickPruefen({ fokus_je_bereich: { [b1.id]: 'x' } }, [b1, b2, b3], prios, montag).moeglich).toBe(false);
    expect(rueckblickPruefen({ fokus_je_bereich: { [b1.id]: 'x', [b2.id]: 'y' } }, [b1, b2, b3], prios.slice(0, 2), montag).moeglich).toBe(false);
    expect(rueckblickPruefen({ fokus_je_bereich: { [b1.id]: 'x', [b2.id]: ' ' } }, [b1, b2, b3], prios, montag).fehlenderFokus).toEqual([b2]);
    expect(rueckblickPruefen({ fokus_je_bereich: { [b1.id]: 'x', [b2.id]: 'y' } }, [b1, b2, b3], prios, montag).moeglich).toBe(true);
  });
  it('nach 20 Minuten wandert Offenes in die nächste Woche, Inbox bleibt', () => {
    const aufgaben = [aufgabe({ geplant_fuer: '2026-12-05', prioritaet_rang: 2 }), aufgabe({ status: 'inbox' }), aufgabe({ geplant_fuer: montag })];
    const r = offenesInNaechsteWoche(aufgaben, montag);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ geplant_fuer: montag, prioritaet_rang: null, bonus: true });
  });
  it('Erfolgsliste aus allen Rückblicken', () => {
    const r = (kw: number, erfolge: string[]) => ({ jahr: 2026, kalenderwoche: kw, erfolge, geloescht_am: null }) as unknown as Wochenrueckblick;
    expect(erfolgsliste([r(48, ['A']), r(49, ['B', ' '])]).map((e) => e.text)).toEqual(['B', 'A']);
  });
});
