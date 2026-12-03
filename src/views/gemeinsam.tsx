import { useState } from 'react';
import * as akt from '../data/aktionen';
import type { Aufgabe, Projekt } from '../data/typen';
import { naechsterSchritt, prioritaetenFuer } from '../domain/aufgaben';
import { datumLang, naechsterMontag, plusTage } from '../domain/kalender';
import { Auswahl, Blatt, BereichMarke, bereichDerAufgabe, Haken, Minuten } from '../ui/bausteine';
import { useDaten } from '../ui/daten';

export function AufgabeZeile({
  a, beiTitel, zusatz, ohneHaken,
}: { a: Aufgabe; beiTitel?: () => void; zusatz?: React.ReactNode; ohneHaken?: boolean }) {
  const { bereiche, projekte } = useDaten();
  const [schritt, setSchritt] = useState<Projekt | null>(null);
  const projekt = projekte.find((p) => p.id === a.projekt_id);
  const umschalten = async () => {
    const neu = await akt.umschalten(a);
    if (neu.status === 'erledigt' && a.ist_naechster_schritt && projekt && projekt.status === 'aktiv') setSchritt(projekt);
  };
  const b = bereichDerAufgabe(a, bereiche, projekte);
  return (
    <div className={`zeile${a.status === 'erledigt' ? ' erledigt' : ''}`}>
      {!ohneHaken && <Haken an={a.status === 'erledigt'} beiKlick={umschalten} label={`${a.titel} erledigt`} />}
      <div className="inhalt">
        {beiTitel ? (
          <button type="button" className="textlink titel" onClick={beiTitel}>{a.titel}</button>
        ) : (
          <div className="titel">{a.titel}</div>
        )}
        <div className="unter">
          <BereichMarke bereich={b} />
          {projekt && <span>{projekt.titel}</span>}
          <Minuten m={a.minuten_geschaetzt} />
          {a.frist && <span>Frist {datumLang(a.frist)}</span>}
          {a.status === 'wartet' && a.warten_auf && <span>wartet auf {a.warten_auf}</span>}
        </div>
      </div>
      {zusatz}
      {schritt && <NaechsterSchrittBlatt projekt={schritt} schliessen={() => setSchritt(null)} />}
    </div>
  );
}

/** Nach einem erledigten Schritt fragt die App sofort nach dem nächsten. */
export function NaechsterSchrittBlatt({ projekt, schliessen }: { projekt: Projekt; schliessen: () => void }) {
  const [titel, setTitel] = useState('');
  const { aufgaben } = useDaten();
  const spaeterListe = aufgaben.filter((a) => a.projekt_id === projekt.id && a.status === 'spaeter');
  return (
    <Blatt titel={`Nächster Schritt für „${projekt.titel}“`} schliessen={schliessen}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await akt.naechsterSchrittSetzen(projekt, titel);
          schliessen();
        }}
      >
        <label className="feld">
          <span>Was ist der nächste konkrete Schritt?</span>
          <input className="eingabe" value={titel} onChange={(e) => setTitel(e.target.value)} />
        </label>
        {spaeterListe.length > 0 && (
          <>
            <p className="ruhig klein">Oder aus der Später-Liste:</p>
            <div className="liste">
              {spaeterListe.map((a) => (
                <div className="zeile" key={a.id}>
                  <div className="inhalt">{a.titel}</div>
                  <button type="button" className="knopf leise" onClick={async () => { await akt.zumNaechstenSchritt(a, projekt); schliessen(); }}>
                    Übernehmen
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="aktionen">
          <button type="button" className="knopf" onClick={async () => { await akt.projektSpeichern({ ...projekt, status: 'erledigt' }); schliessen(); }}>
            Projekt ist erledigt
          </button>
          <button type="button" className="knopf leise" onClick={schliessen}>Später entscheiden</button>
          <button type="submit" className="knopf primaer" disabled={!titel.trim()}>Speichern</button>
        </div>
      </form>
    </Blatt>
  );
}

export function EinplanenBlatt({ a, heute, schliessen, standardDatum }: { a: Aufgabe; heute: string; schliessen: () => void; standardDatum?: string }) {
  const { aufgaben, bereiche } = useDaten();
  const morgen = plusTage(heute, 1);
  const [datum, setDatum] = useState(standardDatum ?? heute);
  const [bereich, setBereich] = useState<string | null>(a.bereich_id);
  const [minuten, setMinuten] = useState<number | null>(a.minuten_geschaetzt);
  const frei = 3 - prioritaetenFuer(aufgaben.filter((x) => x.id !== a.id), datum).length;
  const [prio, setPrio] = useState(true);
  const optionen = [
    { wert: heute, text: 'Heute' },
    { wert: morgen, text: 'Morgen' },
    { wert: naechsterMontag(heute), text: 'Montag' },
  ].filter((o, i, l) => l.findIndex((x) => x.wert === o.wert) === i);
  return (
    <Blatt titel="Einplanen" schliessen={schliessen}>
      <p className="ruhig">{a.titel}</p>
      <label className="feld"><span>Wann</span></label>
      <Auswahl label="Datum" optionen={optionen} wert={optionen.some((o) => o.wert === datum) ? datum : null} aendern={setDatum} />
      <label className="feld">
        <span>Anderes Datum</span>
        <input className="eingabe" type="date" value={datum} min={heute} onChange={(e) => e.target.value && setDatum(e.target.value)} />
      </label>
      <label className="feld">
        <span>Bereich</span>
        <select className="eingabe" value={bereich ?? ''} onChange={(e) => setBereich(e.target.value || null)}>
          <option value="">ohne Bereich</option>
          {bereiche.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <label className="feld"><span>Geschätzte Minuten</span></label>
      <Auswahl label="Minuten" optionen={[5, 15, 30, 60, 90].map((m) => ({ wert: m, text: String(m) }))} wert={minuten} aendern={setMinuten} />
      <label className="feld"><span>Als</span></label>
      <Auswahl
        label="Priorität oder Bonus"
        optionen={[{ wert: 'p', text: frei > 0 ? `Priorität (${frei} frei)` : 'Priorität (voll)' }, { wert: 'b', text: 'Bonus' }]}
        wert={prio ? 'p' : 'b'}
        aendern={(w) => setPrio(w === 'p')}
      />
      {prio && frei <= 0 && <p className="ruhig klein">Die 3 Plätze sind belegt. Die Aufgabe landet im Bonus.</p>}
      <div className="aktionen">
        <button type="button" className="knopf leise" onClick={schliessen}>Abbrechen</button>
        <button
          type="button"
          className="knopf primaer"
          onClick={async () => {
            await akt.einplanen(a, { datum, prioritaet: prio, bereich_id: bereich, minuten });
            schliessen();
          }}
        >
          Einplanen für {datum === heute ? 'heute' : datum === morgen ? 'morgen' : datumLang(datum)}
        </button>
      </div>
    </Blatt>
  );
}

export function ProjektWahlBlatt({ a, schliessen }: { a: Aufgabe; schliessen: () => void }) {
  const { projekte, bereiche, aufgaben } = useDaten();
  const [neu, setNeu] = useState('');
  const [bereich, setBereich] = useState(bereiche.find((b) => b.art === 'alltag')?.id ?? bereiche[0]?.id ?? '');
  const offen = projekte.filter((p) => p.status !== 'erledigt');
  return (
    <Blatt titel="Zu Projekt" schliessen={schliessen}>
      <p className="ruhig">{a.titel}</p>
      <div className="liste">
        {offen.length === 0 && <div className="leer">Noch keine Projekte.</div>}
        {offen.map((p) => {
          const hat = !!naechsterSchritt(p, aufgaben);
          return (
            <div className="zeile" key={p.id}>
              <div className="inhalt">
                <div className="titel">{p.titel}</div>
                <div className="unter">{hat ? 'hat einen nächsten Schritt' : 'ohne nächsten Schritt'}</div>
              </div>
              {hat ? (
                <div className="reihe">
                  <button type="button" className="knopf leise" onClick={async () => { await akt.zuProjekt(a, p, 'spaeter'); schliessen(); }}>Später-Liste</button>
                  <button type="button" className="knopf" onClick={async () => { await akt.zuProjekt(a, p, 'naechster_schritt'); schliessen(); }}>Als nächsten Schritt</button>
                </div>
              ) : (
                <button type="button" className="knopf primaer" onClick={async () => { await akt.zuProjekt(a, p, 'naechster_schritt'); schliessen(); }}>Als nächsten Schritt</button>
              )}
            </div>
          );
        })}
      </div>
      <h2>Neues Projekt</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!neu.trim() || !bereich) return;
          const p = await akt.projektAnlegen(neu, bereich);
          await akt.zuProjekt(a, p, 'naechster_schritt');
          schliessen();
        }}
      >
        <label className="feld"><span>Titel</span><input className="eingabe" value={neu} onChange={(e) => setNeu(e.target.value)} /></label>
        <label className="feld">
          <span>Bereich</span>
          <select className="eingabe" value={bereich} onChange={(e) => setBereich(e.target.value)}>
            {bereiche.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <p className="ruhig klein">Der Eintrag wird der erste nächste Schritt.</p>
        <div className="aktionen">
          <button type="button" className="knopf leise" onClick={schliessen}>Abbrechen</button>
          <button type="submit" className="knopf primaer" disabled={!neu.trim()}>Projekt anlegen</button>
        </div>
      </form>
    </Blatt>
  );
}

export function AufgabeBlatt({ a, heute, schliessen }: { a: Aufgabe; heute: string; schliessen: () => void }) {
  const { bereiche } = useDaten();
  const [x, setX] = useState(a);
  const speichernUndZu = async (neu: Aufgabe) => { await akt.aufgabeSpeichern(neu); schliessen(); };
  return (
    <Blatt titel="Aufgabe" schliessen={schliessen}>
      <form onSubmit={(e) => { e.preventDefault(); void speichernUndZu(x); }}>
        <label className="feld"><span>Titel</span><input className="eingabe" value={x.titel} onChange={(e) => setX({ ...x, titel: e.target.value })} /></label>
        <label className="feld">
          <span>Bereich</span>
          <select className="eingabe" value={x.bereich_id ?? ''} onChange={(e) => setX({ ...x, bereich_id: e.target.value || null })}>
            <option value="">ohne Bereich</option>
            {bereiche.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <div className="reihe">
          <label className="feld" style={{ flex: 1 }}>
            <span>Geschätzte Minuten</span>
            <input className="eingabe" type="number" min={0} inputMode="numeric" value={x.minuten_geschaetzt ?? ''} onChange={(e) => setX({ ...x, minuten_geschaetzt: e.target.value ? Number(e.target.value) : null })} />
          </label>
          <label className="feld" style={{ flex: 1 }}>
            <span>Frist</span>
            <input className="eingabe" type="date" value={x.frist ?? ''} onChange={(e) => setX({ ...x, frist: e.target.value || null })} />
          </label>
        </div>
        <label className="feld"><span>Notiz oder Link</span><input className="eingabe" value={x.notiz ?? ''} onChange={(e) => setX({ ...x, notiz: e.target.value || null })} /></label>
        <div className="aktionen">
          <button type="button" className="knopf gefahr" onClick={async () => { await akt.aufgabeLoeschen(a); schliessen(); }}>Löschen</button>
          {a.prioritaet_rang != null && <button type="button" className="knopf" onClick={async () => { await akt.inDenBonus(x); schliessen(); }}>In den Bonus</button>}
          {a.geplant_fuer === heute && <button type="button" className="knopf" onClick={() => speichernUndZu({ ...x, geplant_fuer: plusTage(heute, 1), prioritaet_rang: null, bonus: true })}>Auf morgen</button>}
          <button type="button" className="knopf" onClick={async () => { await akt.spaeter(x); schliessen(); }}>Später</button>
          <button type="submit" className="knopf primaer">Speichern</button>
        </div>
      </form>
    </Blatt>
  );
}

/** Kleines Erfassungsfeld innerhalb eines Ablaufs (Kopf leeren). */
export function ErfassenInline({ platzhalter = 'Was ist noch im Kopf?' }: { platzhalter?: string }) {
  const [text, setText] = useState('');
  const [neu, setNeu] = useState<string[]>([]);
  return (
    <div>
      <form
        className="reihe"
        onSubmit={async (e) => {
          e.preventDefault();
          const t = text;
          setText('');
          const a = await akt.erfassen(t);
          if (a) setNeu((l) => [...l, a.titel]);
        }}
      >
        <input className="eingabe" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder={platzhalter} aria-label={platzhalter} />
        <button className="knopf primaer" type="submit">In die Inbox</button>
      </form>
      {neu.length > 0 && (
        <ul className="ruhig klein">
          {neu.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      )}
    </div>
  );
}
