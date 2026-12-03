import { useState } from 'react';
import * as akt from '../data/aktionen';
import type { Aufgabe } from '../data/typen';
import { datumBerlin } from '../domain/kalender';
import { useDaten, useJetzt } from '../ui/daten';
import { EinplanenBlatt, ProjektWahlBlatt } from './gemeinsam';

/** Inbox verarbeiten: jeder Eintrag einzeln, fünf große Knöpfe. */
export function InboxVerarbeiten({ standardDatum, kompakt }: { standardDatum?: string; kompakt?: boolean }) {
  const { aufgaben } = useDaten();
  const heute = datumBerlin(useJetzt());
  const inbox = aufgaben.filter((a) => a.status === 'inbox');
  const [blatt, setBlatt] = useState<{ art: 'einplanen' | 'projekt'; a: Aufgabe } | null>(null);
  const [titel, setTitel] = useState<{ id: string; text: string } | null>(null);
  const a = inbox[0];
  if (!a) return <div className="karte"><p>Die Inbox ist leer.</p></div>;
  const aktuellerTitel = titel?.id === a.id ? titel.text : a.titel;
  const mitTitel = async (): Promise<Aufgabe> => {
    if (aktuellerTitel.trim() && aktuellerTitel !== a.titel) {
      const neu = { ...a, titel: aktuellerTitel.trim() };
      await akt.aufgabeSpeichern(neu);
      return neu;
    }
    return a;
  };
  return (
    <div>
      <div className="inbox-karte">
        <p className="ruhig klein">{inbox.length === 1 ? 'Letzter Eintrag' : `1 von ${inbox.length}`}{a.quelle === 'kurzbefehl' ? ' · per Kurzbefehl' : ''}</p>
        <input
          className="eingabe titel"
          aria-label="Titel des Eintrags"
          value={aktuellerTitel}
          onChange={(e) => setTitel({ id: a.id, text: e.target.value })}
          style={{ border: 0, padding: 0, fontSize: '1.2rem', fontWeight: 500 }}
        />
      </div>
      <div className="knopfgitter">
        <button className="knopf" onClick={async () => akt.sofortErledigt(await mitTitel())}>Erledigt<small>dauert unter 2 Minuten</small></button>
        <button className="knopf primaer" onClick={async () => setBlatt({ art: 'einplanen', a: await mitTitel() })}>Einplanen<small>Tag und Bereich</small></button>
        <button className="knopf" onClick={async () => setBlatt({ art: 'projekt', a: await mitTitel() })}>Zu Projekt<small>nächster Schritt oder Später-Liste</small></button>
        <button className="knopf" onClick={async () => akt.spaeter(await mitTitel())}>Später<small>auf die Später-Liste</small></button>
        <button className="knopf gefahr" style={{ gridColumn: kompakt ? undefined : '1 / -1' }} onClick={() => akt.aufgabeLoeschen(a)}>Löschen</button>
      </div>
      {blatt?.art === 'einplanen' && <EinplanenBlatt a={blatt.a} heute={heute} standardDatum={standardDatum} schliessen={() => setBlatt(null)} />}
      {blatt?.art === 'projekt' && <ProjektWahlBlatt a={blatt.a} schliessen={() => setBlatt(null)} />}
    </div>
  );
}

export function Inbox() {
  const { aufgaben } = useDaten();
  const inbox = aufgaben.filter((a) => a.status === 'inbox');
  const spaeter = aufgaben.filter((a) => a.status === 'spaeter' && !a.projekt_id);
  return (
    <>
      <div className="kopf">
        <h1>Inbox</h1>
        <span className="chip">{inbox.length} offen</span>
      </div>
      <p className="ruhig">Jeder Eintrag bekommt eine Entscheidung. Ziel ist eine leere Inbox.</p>
      <div style={{ marginTop: 12 }}>
        <InboxVerarbeiten />
      </div>
      {inbox.length > 1 && (
        <>
          <h2>Danach</h2>
          <div className="liste">
            {inbox.slice(1).map((a) => (
              <div className="zeile" key={a.id}><div className="inhalt">{a.titel}</div></div>
            ))}
          </div>
        </>
      )}
      <details style={{ marginTop: 16 }}>
        <summary><h2 style={{ margin: 0 }}>Später-Liste ({spaeter.length})</h2></summary>
        <div className="liste">
          {spaeter.length === 0 && <div className="leer">Nichts auf der Später-Liste.</div>}
          {spaeter.map((a) => (
            <div className="zeile" key={a.id}>
              <div className="inhalt">{a.titel}</div>
              <button className="knopf leise" onClick={() => akt.aufgabeSpeichern({ ...a, status: 'inbox' })}>Zurück in die Inbox</button>
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
