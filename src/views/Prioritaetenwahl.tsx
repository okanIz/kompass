import { useState } from 'react';
import * as akt from '../data/aktionen';
import { prioritaetenFuer } from '../domain/aufgaben';
import { datumLang } from '../domain/kalender';
import { vorschlaegeFuer, type Vorschlag } from '../domain/tagesabschluss';
import { useDaten } from '../ui/daten';
import { AufgabeZeile } from './gemeinsam';

const GRUND: Record<Vorschlag['grund'], string> = {
  frist: 'Frist',
  zielschritt: 'nächster Schritt eines Ziels',
  nachfassen: 'nachfassen',
  geplant: 'schon eingeplant',
  schritt: 'nächster Schritt',
};

/** 3 Prioritäten für einen Tag wählen: Vorschläge übernehmen oder neu anlegen. */
export function Prioritaetenwahl({ datum }: { datum: string }) {
  const { aufgaben, projekte, bereiche } = useDaten();
  const [neu, setNeu] = useState('');
  const [bereich, setBereich] = useState('');
  const prios = prioritaetenFuer(aufgaben, datum);
  const voll = prios.length >= 3;
  const vorschlaege = vorschlaegeFuer(datum, aufgaben, projekte, bereiche).slice(0, 8);
  return (
    <div>
      <p className="ruhig">Für {datumLang(datum)}: {prios.length} von 3 festgelegt.</p>
      <div className="liste" data-testid="prios-auswahl">
        {prios.length === 0 && <div className="leer">Noch keine.</div>}
        {prios.map((a) => (
          <AufgabeZeile key={a.id} a={a} ohneHaken zusatz={<button className="knopf leise" onClick={() => akt.inDenBonus(a)}>Entfernen</button>} />
        ))}
      </div>
      {!voll && (
        <>
          <h2>Vorschläge</h2>
          <div className="liste">
            {vorschlaege.length === 0 && <div className="leer">Keine Vorschläge. Lege unten eine Priorität an.</div>}
            {vorschlaege.map((v) => (
              <div className="zeile" key={v.aufgabe.id}>
                <div className="inhalt">
                  <div className="titel">{v.aufgabe.titel}</div>
                  <div className="unter">{GRUND[v.grund]}</div>
                </div>
                <button
                  className="knopf"
                  onClick={() => (v.aufgabe.status === 'wartet' ? akt.nachfassenEinplanen(v.aufgabe, datum) : akt.einplanen(v.aufgabe, { datum, prioritaet: true }))}
                >
                  Übernehmen
                </button>
              </div>
            ))}
          </div>
          <h2>Neue Priorität</h2>
          <form
            className="reihe"
            onSubmit={async (e) => {
              e.preventDefault();
              const titel = neu.trim();
              if (!titel) return;
              setNeu('');
              await akt.einplanen(akt.neueAufgabe(titel, { bereich_id: bereich || null }), { datum, prioritaet: true });
            }}
          >
            <input className="eingabe" style={{ flex: 2, minWidth: 180 }} value={neu} onChange={(e) => setNeu(e.target.value)} placeholder="Titel" aria-label="Titel der neuen Priorität" />
            <select className="eingabe" style={{ flex: 1, minWidth: 140 }} value={bereich} onChange={(e) => setBereich(e.target.value)} aria-label="Bereich">
              <option value="">ohne Bereich</option>
              {bereiche.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <button className="knopf primaer" type="submit">Hinzufügen</button>
          </form>
        </>
      )}
    </div>
  );
}
