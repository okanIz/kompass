// Startdaten des Einrichtungsassistenten und Umwandlung in Datensätze.
import type { Block, Bereich, BereichFarbe, Einstellung, Etappe, Gewohnheit, Projekt, Aufgabe, Ziel, Zielbild } from '../data/typen';
import { minutenAus, naechsterMontag, WOCHENTAG_KURZ } from './kalender';
import { etappenPlanen } from './sperre';

export type BereichSchluessel = 'beruf' | 'sport' | 'lesen' | 'sozial' | 'alltag';

export const BEREICHE: { schluessel: BereichSchluessel; name: string; art: 'ziel' | 'alltag'; farbe: BereichFarbe }[] = [
  { schluessel: 'beruf', name: 'Beruf und Aufstieg', art: 'ziel', farbe: 'blau' },
  { schluessel: 'sport', name: 'Sport und Körper', art: 'ziel', farbe: 'orange' },
  { schluessel: 'lesen', name: 'Lesen und Weiterbildung', art: 'ziel', farbe: 'petrol' },
  { schluessel: 'sozial', name: 'Sozialleben', art: 'ziel', farbe: 'violett' },
  { schluessel: 'alltag', name: 'Alltag und Projekte', art: 'alltag', farbe: 'grau' },
];

export interface GewohnheitEingabe {
  titel: string;
  bereich: BereichSchluessel;
  wochenziel: string;
  obergrenze: string;
  minimalversion: string;
  ausloeser: string;
  /** Auslöser wird aus den Trainingsabenden gebildet */
  ausTraining?: boolean;
}

export interface ProjektEingabe {
  titel: string;
  uebernehmen: boolean;
  naechsterSchritt: string;
  spaeter: { titel: string; an: boolean }[];
}

export interface Einrichtungsdaten {
  zielbild: string;
  zieldatum: string;
  beruf: { titel: string; zielwert: string; einheit: string };
  sport: { trainings: string; zielgewicht: string; startgewicht: string };
  lesen: { buecher: string; lernminuten: string };
  sozial: { treffen: string };
  gewohnheiten: GewohnheitEingabe[];
  morgencheck: string;
  trainingTage: number[];
  trainingBeginn: string;
  trainingEnde: string;
  lernTage: number[];
  lernBeginn: string;
  lernEnde: string;
  abschluss: string;
  mealprep: string;
  rueckblick: string;
  ruheTage: number[];
  ruheBeginn: string;
  ruheEnde: string;
  projekte: ProjektEingabe[];
}

export function startdaten(): Einrichtungsdaten {
  return {
    zielbild: 'Oktober 2027: aktiveres Sozialleben, regelmäßiger Sport, mehr Lesen und Weiterbildung, beruflicher Aufstieg.',
    zieldatum: '2027-10-31',
    beruf: { titel: '', zielwert: '', einheit: '' },
    sport: { trainings: '2', zielgewicht: '', startgewicht: '' },
    lesen: { buecher: '1', lernminuten: '' },
    sozial: { treffen: '1' },
    gewohnheiten: [
      { titel: 'Kraft oder Boxen am Abend', bereich: 'sport', wochenziel: '2', obergrenze: '3', minimalversion: '15 Minuten Mobility', ausloeser: '', ausTraining: true },
      { titel: 'Ausdauer am Morgen', bereich: 'sport', wochenziel: '', obergrenze: '', minimalversion: '10 Minuten locker', ausloeser: 'nach dem Aufstehen' },
      { titel: 'Lesen', bereich: 'lesen', wochenziel: '7', obergrenze: '', minimalversion: '5 Minuten', ausloeser: 'nach dem Tagesabschluss um 21:00 Uhr' },
      { titel: 'Lernfenster', bereich: 'lesen', wochenziel: '3', obergrenze: '', minimalversion: '15 Minuten', ausloeser: '19:30 Uhr am Schreibtisch' },
      { titel: 'Kontakt pflegen', bereich: 'sozial', wochenziel: '1', obergrenze: '', minimalversion: 'eine Nachricht schreiben', ausloeser: 'Person aus dem Wochenrückblick' },
      { titel: 'Meal Prep', bereich: 'alltag', wochenziel: '1', obergrenze: '', minimalversion: 'Einkauf für 3 Abendessen', ausloeser: 'Sonntag' },
    ],
    morgencheck: '07:00',
    trainingTage: [],
    trainingBeginn: '18:00',
    trainingEnde: '19:15',
    lernTage: [],
    lernBeginn: '19:30',
    lernEnde: '21:00',
    abschluss: '21:00',
    mealprep: '16:00',
    rueckblick: '18:00',
    ruheTage: [1, 2, 3, 4, 5],
    ruheBeginn: '08:30',
    ruheEnde: '17:30',
    projekte: [
      {
        titel: 'Umzug in die neue Wohnung',
        uebernehmen: true,
        naechsterSchritt: '',
        spaeter: [
          'Couch verkaufen', 'Fernsehmöbel verkaufen', 'Fernseher verkaufen', 'Bettgestell mit Bettkasten auswählen', 'Streichen planen',
          'Küchenfronten mit neuen Griffen und Lichtleisten aufarbeiten', 'Holzfliesen für den Balkon',
        ].map((titel) => ({ titel, an: true })),
      },
      {
        titel: 'Webseite des Tierschutzvereins neu gestalten',
        uebernehmen: true,
        naechsterSchritt: '',
        spaeter: [{ titel: 'Hosting klären', an: true }],
      },
    ],
  };
}

const zahl = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
const istZahl = (s: string) => Number.isFinite(zahl(s)) && zahl(s) >= 0;

/** Fehlende Pflichtangaben je Schritt (0 Zielbild … 4 Projekte). */
export function fehlendeAngaben(d: Einrichtungsdaten, schritt: number): string[] {
  const f: string[] = [];
  if (schritt === 0) {
    if (!d.zielbild.trim()) f.push('Zielbild');
    if (!d.zieldatum) f.push('Zieldatum');
  }
  if (schritt === 1) {
    if (!d.beruf.titel.trim()) f.push('Ziel für Beruf und Aufstieg');
    if (!istZahl(d.beruf.zielwert)) f.push('Zielwert für Beruf und Aufstieg');
    if (!istZahl(d.sport.trainings)) f.push('Trainings pro Woche');
    if (!istZahl(d.sport.zielgewicht) || zahl(d.sport.zielgewicht) === 0) f.push('Zielgewicht');
    if (d.sport.startgewicht.trim() && !istZahl(d.sport.startgewicht)) f.push('Startgewicht als Zahl');
    if (!istZahl(d.lesen.buecher)) f.push('Bücher pro Monat');
    if (!istZahl(d.lesen.lernminuten) || zahl(d.lesen.lernminuten) === 0) f.push('Lernzeit in Minuten pro Woche');
    if (!istZahl(d.sozial.treffen)) f.push('Treffen pro Woche');
  }
  if (schritt === 2) {
    d.gewohnheiten.forEach((g) => {
      if (!g.titel.trim()) f.push('Titel einer Gewohnheit');
      if (!istZahl(g.wochenziel) || zahl(g.wochenziel) === 0) f.push(`Wochenziel für ${g.titel || 'eine Gewohnheit'}`);
      if (g.obergrenze.trim() && (!istZahl(g.obergrenze) || zahl(g.obergrenze) < zahl(g.wochenziel))) f.push(`Obergrenze für ${g.titel}`);
    });
  }
  if (schritt === 3) {
    if (d.trainingTage.length < 2 || d.trainingTage.length > 3) f.push('2 bis 3 Trainingsabende');
    if (d.lernTage.length < 1) f.push('Abende für das Lernfenster');
    if (!d.morgencheck) f.push('Uhrzeit des Morgen-Checks');
    if (!d.mealprep || !d.rueckblick) f.push('Uhrzeiten am Sonntag');
    if (d.trainingBeginn >= d.trainingEnde) f.push('Ende des Trainings nach dem Beginn');
  }
  if (schritt === 4) {
    d.projekte.filter((p) => p.uebernehmen).forEach((p) => {
      if (!p.naechsterSchritt.trim()) f.push(`Nächster Schritt für „${p.titel}“`);
    });
  }
  return f;
}

function plusMinuten(uhr: string, m: number): string {
  const t = Math.min(minutenAus(uhr) + m, 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function trainingsAusloeser(d: Einrichtungsdaten): string {
  return d.trainingTage.length ? `${d.trainingTage.map((t) => WOCHENTAG_KURZ[t - 1]).join(', ')} um ${d.trainingBeginn} Uhr` : '';
}

type Neu<T> = Omit<T, 'id' | 'erstellt_am' | 'aktualisiert_am' | 'geloescht_am'>;
type Anleger = <T>(felder: Neu<T>) => T;

export interface Startdatensaetze {
  zielbild: Zielbild;
  bereiche: Bereich[];
  etappen: Etappe[];
  ziele: Ziel[];
  gewohnheiten: Gewohnheit[];
  bloecke: Block[];
  projekte: Projekt[];
  aufgaben: Aufgabe[];
  einstellung: Einstellung;
}

/** Wandelt die Eingaben in Datensätze. Etappe 1 beginnt am Montag nach der Einrichtung. */
export function startdatensaetze(d: Einrichtungsdaten, heute: string, jetztIso: string, neu: Anleger, einstellungAlt?: Einstellung): Startdatensaetze {
  const bereiche = BEREICHE.map((b, i) => neu<Bereich>({ name: b.name, art: b.art, farbe: b.farbe, reihenfolge: i + 1 }));
  const bid = (s: BereichSchluessel) => bereiche[BEREICHE.findIndex((b) => b.schluessel === s)].id;
  const etappen = etappenPlanen(naechsterMontag(heute), d.zieldatum).map((e) => neu<Etappe>(e));
  const e1 = etappen[0].id;
  const ziel = (b: BereichSchluessel, titel: string, zielwert: string, einheit: string, messart: Ziel['messart'] = 'eintraege', startwert: string = '') =>
    neu<Ziel>({ bereich_id: bid(b), etappe_id: e1, titel, zielwert: zahl(zielwert), einheit, startwert: startwert.trim() ? zahl(startwert) : null, messart, link: null });
  const ziele = [
    ziel('beruf', d.beruf.titel.trim(), d.beruf.zielwert, d.beruf.einheit.trim()),
    ziel('sport', 'Trainings', d.sport.trainings, 'pro Woche'),
    ziel('sport', 'Zielgewicht', d.sport.zielgewicht, 'kg', 'messwert', d.sport.startgewicht),
    ziel('lesen', 'Bücher', d.lesen.buecher, 'pro Monat'),
    ziel('lesen', 'Lernzeit', d.lesen.lernminuten, 'Minuten pro Woche'),
    ziel('sozial', 'Treffen', d.sozial.treffen, 'pro Woche'),
  ];
  const gewohnheiten = d.gewohnheiten.map((g) =>
    neu<Gewohnheit>({
      bereich_id: bid(g.bereich),
      titel: g.titel.trim(),
      wochenziel: zahl(g.wochenziel),
      obergrenze: g.obergrenze.trim() ? zahl(g.obergrenze) : null,
      minimalversion: g.minimalversion.trim(),
      ausloeser: g.ausTraining ? trainingsAusloeser(d) : g.ausloeser.trim(),
      aktiv: true,
    }),
  );
  const alle = [1, 2, 3, 4, 5, 6, 7];
  const block = (titel: string, art: Block['art'], wochentage: number[], beginn: string, ende: string, b: BereichSchluessel | null) =>
    neu<Block>({ titel, art, wochentage, beginn, ende, bereich_id: b ? bid(b) : null });
  const bloecke = [
    block('Morgen-Check', 'morgencheck', alle, d.morgencheck, plusMinuten(d.morgencheck, 5), null),
    block('Kraft oder Boxen', 'training', d.trainingTage, d.trainingBeginn, d.trainingEnde, 'sport'),
    block('Lernfenster', 'lernen', d.lernTage, d.lernBeginn, d.lernEnde, 'lesen'),
    block('Tagesabschluss, danach Lesen', 'tagesabschluss', alle, d.abschluss, plusMinuten(d.abschluss, 10), null),
    block('Meal Prep', 'mealprep', [7], d.mealprep, plusMinuten(d.mealprep, 90), 'alltag'),
    block('Wochenrückblick', 'rueckblick', [7], d.rueckblick, plusMinuten(d.rueckblick, 20), null),
  ];
  const projekte: Projekt[] = [];
  const aufgaben: Aufgabe[] = [];
  const aufgabe = (titel: string, x: Partial<Aufgabe>) =>
    neu<Aufgabe>({
      titel, notiz: null, bereich_id: null, projekt_id: null, status: 'offen', ist_naechster_schritt: false, frist: null, geplant_fuer: null,
      prioritaet_rang: null, bonus: false, minuten_geschaetzt: null, warten_auf: null, nachfassen_am: null, quelle: 'app', erledigt_am: null, ...x,
    });
  for (const p of d.projekte.filter((x) => x.uebernehmen)) {
    const projekt = neu<Projekt>({ bereich_id: bid('alltag'), ziel_id: null, titel: p.titel.trim(), status: 'aktiv', frist: null, link: null });
    projekte.push(projekt);
    aufgaben.push(aufgabe(p.naechsterSchritt.trim(), { projekt_id: projekt.id, bereich_id: projekt.bereich_id, ist_naechster_schritt: true }));
    for (const s of p.spaeter.filter((x) => x.an && x.titel.trim())) {
      aufgaben.push(aufgabe(s.titel.trim(), { projekt_id: projekt.id, bereich_id: projekt.bereich_id, status: 'spaeter' }));
    }
  }
  const basisEinstellung = einstellungAlt ?? neu<Einstellung>({
    ruhezeiten: { tage: [], beginn: '', ende: '' }, kurzbefehl_token_hash: null, zeitzone: 'Europe/Berlin', dunkel_automatisch: true, eingerichtet_am: null,
  });
  const einstellung: Einstellung = {
    ...basisEinstellung,
    ruhezeiten: { tage: d.ruheTage, beginn: d.ruheBeginn, ende: d.ruheEnde },
    zeitzone: 'Europe/Berlin',
    eingerichtet_am: jetztIso,
  };
  return {
    zielbild: neu<Zielbild>({ text: d.zielbild.trim(), zieldatum: d.zieldatum }),
    bereiche, etappen, ziele, gewohnheiten, bloecke, projekte, aufgaben, einstellung,
  };
}
