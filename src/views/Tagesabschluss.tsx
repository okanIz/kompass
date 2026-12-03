import { useState } from 'react';
import * as akt from '../data/aktionen';
import type { Aufgabe } from '../data/typen';
import { jetzt } from '../data/uhr';
import { bonusFuer, prioritaetenFuer } from '../domain/aufgaben';
import { datumBerlin, plusTage, wochenbeginn } from '../domain/kalender';
import { abschlussPruefen, entscheidungAnwenden, feierabendGewohnheit, offeneVonHeute, type Entscheidung } from '../domain/tagesabschluss';
import { useDaten, useJetzt } from '../ui/daten';
import { AufgabeZeile, ErfassenInline } from './gemeinsam';
import { Prioritaetenwahl } from './Prioritaetenwahl';

const SCHRITTE = ['Erledigtes abhaken', 'Offenes entscheiden', 'Kopf leeren', '3 für morgen', 'Feierabend'];

/** Geführter Tagesabschluss, etwa 3 Minuten. */
export function Tagesabschluss() {
  const d = useDaten();
  const zeit = useJetzt();
  // Das Datum steht zu Beginn fest, auch wenn der Abschluss über Mitternacht geht
  const [heute] = useState(() => datumBerlin(zeit));
  const morgen = plusTage(heute, 1);
  const [schritt, setSchritt] = useState(0);
  const pruefung = abschlussPruefen(d.aufgaben, heute, morgen);
  const tagesAufgaben = [...prioritaetenFuer(d.aufgaben, heute), ...bonusFuer(d.aufgaben, heute)];
  const offen = offeneVonHeute(d.aufgaben, heute);

  const weiter = async () => {
    if (schritt === 3) await akt.tagesabschlussVermerken(heute);
    setSchritt(schritt + 1);
  };
  const kannWeiter = schritt === 1 ? offen.length === 0 : schritt === 3 ? pruefung.moeglich : true;

  return (
    <>
      <div className="kopf">
        <div>
          <div className="datum">Schritt {schritt + 1} von 5</div>
          <h1>{schritt < 4 ? 'Tagesabschluss' : 'Feierabend'}</h1>
        </div>
      </div>
      <div className="schritte" aria-hidden="true">{SCHRITTE.map((s, i) => <span key={s} className={i <= schritt ? 'fertig' : ''} />)}</div>
      <h2>{SCHRITTE[schritt]}</h2>

      {schritt === 0 && (
        <div className="liste">
          {tagesAufgaben.length === 0 && <div className="leer">Heute war nichts eingeplant.</div>}
          {tagesAufgaben.map((a) => <AufgabeZeile key={a.id} a={a} />)}
        </div>
      )}

      {schritt === 1 && (
        <>
          <p className="ruhig">Jede offene Aufgabe bekommt einen neuen Zustand. Nichts verschwindet still.</p>
          <div className="liste" data-testid="offen-heute">
            {offen.length === 0 && <div className="leer">Alles entschieden.</div>}
            {offen.map((a) => <OffeneZeile key={a.id} a={a} morgen={morgen} />)}
          </div>
        </>
      )}

      {schritt === 2 && (
        <>
          <p className="ruhig">Alles, was noch im Kopf ist, kommt in die Inbox. Entscheiden musst du heute nichts mehr davon.</p>
          <ErfassenInline />
        </>
      )}

      {schritt === 3 && <Prioritaetenwahl datum={morgen} />}

      {schritt === 4 && <Feierabend heute={heute} />}

      {schritt < 4 && (
        <div className="fuss">
          <button className="knopf leise" onClick={() => (schritt === 0 ? history.back() : setSchritt(schritt - 1))}>Zurück</button>
          <button className="knopf primaer" disabled={!kannWeiter} onClick={weiter}>
            {schritt === 3 ? 'Abschließen' : 'Weiter'}
          </button>
        </div>
      )}
      {schritt === 1 && offen.length > 0 && <p className="ruhig klein">Noch {offen.length} offen.</p>}
      {schritt === 3 && !pruefung.moeglich && <p className="ruhig klein">Wähle 3 Prioritäten für morgen.</p>}
    </>
  );
}

function OffeneZeile({ a, morgen }: { a: Aufgabe; morgen: string }) {
  const [datumWahl, setDatumWahl] = useState(false);
  const anwenden = (e: Entscheidung) => akt.aufgabeSpeichern(entscheidungAnwenden(a, e, morgen, jetzt()));
  return (
    <div className="zeile" style={{ flexWrap: 'wrap' }}>
      <div className="inhalt" style={{ minWidth: 160 }}>
        <div className="titel">{a.titel}</div>
      </div>
      <div className="reihe">
        <button className="knopf" onClick={() => anwenden({ art: 'morgen' })}>Morgen</button>
        {datumWahl ? (
          <input className="eingabe" type="date" min={morgen} aria-label="Neues Datum" style={{ width: 160 }} onChange={(e) => e.target.value && anwenden({ art: 'datum', datum: e.target.value })} />
        ) : (
          <button className="knopf" onClick={() => setDatumWahl(true)}>Datum</button>
        )}
        <button className="knopf" onClick={() => anwenden({ art: 'spaeter' })}>Später</button>
        <button className="knopf gefahr" onClick={() => anwenden({ art: 'loeschen' })}>Löschen</button>
      </div>
    </div>
  );
}

function Feierabend({ heute }: { heute: string }) {
  const { gewohnheiten, eintraege } = useDaten();
  const g = feierabendGewohnheit(gewohnheiten, eintraege, wochenbeginn(heute));
  return (
    <div className="karte" data-testid="feierabend">
      <h3>Der Tag ist abgeschlossen.</h3>
      <p className="ruhig">Morgen starten 3 festgelegte Prioritäten.</p>
      {g && (
        <p style={{ marginTop: 12 }}>
          Als Nächstes: <strong>{g.titel}</strong>
          {g.minimalversion && <span className="ruhig">. Minimalversion: {g.minimalversion}.</span>}
        </p>
      )}
      <a className="knopf primaer" style={{ marginTop: 12 }} href="#/">Zu Heute</a>
    </div>
  );
}
