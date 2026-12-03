import { useState } from 'react';
import * as akt from '../data/aktionen';
import type { Projekt, ProjektStatus } from '../data/typen';
import { naechsterSchritt } from '../domain/aufgaben';
import { datumBerlin, datumLang, plusTage } from '../domain/kalender';
import { Auswahl, BereichMarke, Blatt, Haken } from '../ui/bausteine';
import { useDaten, useJetzt } from '../ui/daten';
import { jetzt } from '../data/uhr';
import { NaechsterSchrittBlatt } from './gemeinsam';

const STATUS_TEXT: Record<ProjektStatus, string> = { aktiv: 'aktiv', wartet: 'wartet', spaeter: 'später', erledigt: 'erledigt' };

export function Projekte() {
  const { projekte, bereiche } = useDaten();
  const [neu, setNeu] = useState(false);
  const [erledigteZeigen, setErledigteZeigen] = useState(false);
  return (
    <>
      <div className="kopf">
        <h1>Projekte</h1>
        <button className="knopf" onClick={() => setNeu(true)}>Neues Projekt</button>
      </div>
      <p className="ruhig">Jedes aktive Projekt hat genau einen nächsten Schritt.</p>
      {bereiche.map((b) => {
        const liste = projekte.filter((p) => p.bereich_id === b.id && (erledigteZeigen || p.status !== 'erledigt'));
        if (!liste.length) return null;
        return (
          <section key={b.id}>
            <h2>{b.name}</h2>
            {liste.map((p) => <ProjektKarte key={p.id} p={p} />)}
          </section>
        );
      })}
      {projekte.length === 0 && <div className="karte ruhig">Noch keine Projekte.</div>}
      <button className="knopf leise" style={{ marginTop: 12 }} onClick={() => setErledigteZeigen(!erledigteZeigen)}>
        {erledigteZeigen ? 'Erledigte ausblenden' : 'Erledigte zeigen'}
      </button>
      {neu && <NeuesProjektBlatt schliessen={() => setNeu(false)} />}
    </>
  );
}

function ProjektKarte({ p }: { p: Projekt }) {
  const { aufgaben, bereiche } = useDaten();
  const heute = datumBerlin(useJetzt());
  const [schrittBlatt, setSchrittBlatt] = useState(false);
  const [bearbeiten, setBearbeiten] = useState(false);
  const [wartenBlatt, setWartenBlatt] = useState(false);
  const [spaeterText, setSpaeterText] = useState('');
  const schritt = naechsterSchritt(p, aufgaben);
  const warten = aufgaben.filter((a) => a.projekt_id === p.id && a.status === 'wartet');
  const spaeter = aufgaben.filter((a) => a.projekt_id === p.id && a.status === 'spaeter');
  const bereich = bereiche.find((b) => b.id === p.bereich_id);
  return (
    <div className="karte" data-testid="projekt">
      <div className="reihe" style={{ justifyContent: 'space-between' }}>
        <div>
          <h3>{p.titel}</h3>
          <div className="reihe klein ruhig">
            <BereichMarke bereich={bereich} />
            <span>{STATUS_TEXT[p.status]}</span>
            {p.frist && <span>Frist {datumLang(p.frist)}</span>}
          </div>
        </div>
        <button className="knopf leise" onClick={() => setBearbeiten(true)}>Bearbeiten</button>
      </div>

      {p.status === 'aktiv' && (
        schritt ? (
          <div className="zeile" style={{ paddingLeft: 0, paddingRight: 0 }}>
            <Haken an={false} label={`${schritt.titel} erledigt`} beiKlick={async () => { await akt.sofortErledigt(schritt); setSchrittBlatt(true); }} />
            <div className="inhalt">
              <div className="unter">Nächster Schritt</div>
              <div className="titel">{schritt.titel}</div>
            </div>
          </div>
        ) : (
          <div className="hinweis">
            Kein nächster Schritt. Das zählt als offene Entscheidung.{' '}
            <button className="knopf leise" onClick={() => setSchrittBlatt(true)}>Festlegen</button>
          </div>
        )
      )}

      {(warten.length > 0 || spaeter.length > 0 || p.status !== 'erledigt') && (
        <details>
          <summary className="ruhig klein">Warten auf ({warten.length}) · Später-Liste ({spaeter.length})</summary>
          {warten.map((a) => {
            const faellig = a.nachfassen_am != null && a.nachfassen_am <= heute;
            return (
              <div className="zeile" key={a.id} style={{ paddingLeft: 0, paddingRight: 0 }}>
                <div className="inhalt">
                  <div className="titel">{a.titel}</div>
                  <div className="unter">{a.warten_auf} · nachfassen {a.nachfassen_am ? datumLang(a.nachfassen_am) : ''}{faellig ? ' · fällig' : ''}</div>
                </div>
                <button className="knopf leise" onClick={() => akt.aufgabeSpeichern({ ...a, nachfassen_am: plusTage(heute, 7) })}>Nachgefasst</button>
                <button className="knopf leise" onClick={() => akt.sofortErledigt(a)}>Erledigt</button>
              </div>
            );
          })}
          <button className="knopf leise" onClick={() => setWartenBlatt(true)}>Warten auf hinzufügen</button>
          <h2>Später-Liste</h2>
          {spaeter.map((a) => (
            <div className="zeile" key={a.id} style={{ paddingLeft: 0, paddingRight: 0 }}>
              <div className="inhalt">{a.titel}</div>
              <button className="knopf leise" onClick={() => akt.zumNaechstenSchritt(a, p)}>Als nächsten Schritt</button>
              <button className="knopf leise gefahr" aria-label={`${a.titel} löschen`} onClick={() => akt.aufgabeLoeschen(a)}>Löschen</button>
            </div>
          ))}
          <form
            className="reihe"
            style={{ marginTop: 8 }}
            onSubmit={async (e) => {
              e.preventDefault();
              const t = spaeterText.trim();
              if (!t) return;
              setSpaeterText('');
              await akt.aufgabeSpeichern(akt.neueAufgabe(t, { projekt_id: p.id, bereich_id: p.bereich_id, status: 'spaeter' }));
            }}
          >
            <input className="eingabe" style={{ flex: 1 }} value={spaeterText} onChange={(e) => setSpaeterText(e.target.value)} placeholder="Auf die Später-Liste" aria-label="Auf die Später-Liste" />
            <button className="knopf" type="submit">Hinzufügen</button>
          </form>
        </details>
      )}
      {schrittBlatt && <NaechsterSchrittBlatt projekt={p} schliessen={() => setSchrittBlatt(false)} />}
      {bearbeiten && <ProjektBlatt p={p} schliessen={() => setBearbeiten(false)} />}
      {wartenBlatt && <WartenBlatt p={p} heute={heute} schliessen={() => setWartenBlatt(false)} />}
    </div>
  );
}

function WartenBlatt({ p, heute, schliessen }: { p: Projekt; heute: string; schliessen: () => void }) {
  const [titel, setTitel] = useState('');
  const [wer, setWer] = useState('');
  const [datum, setDatum] = useState(plusTage(heute, 7));
  return (
    <Blatt titel="Warten auf" schliessen={schliessen}>
      <form onSubmit={async (e) => { e.preventDefault(); await akt.wartenAuf(titel, wer, datum, p); schliessen(); }}>
        <label className="feld"><span>Was</span><input className="eingabe" value={titel} onChange={(e) => setTitel(e.target.value)} /></label>
        <label className="feld"><span>Auf wen</span><input className="eingabe" value={wer} onChange={(e) => setWer(e.target.value)} /></label>
        <label className="feld"><span>Nachfassen am</span><input className="eingabe" type="date" value={datum} onChange={(e) => setDatum(e.target.value)} /></label>
        <div className="aktionen">
          <button type="button" className="knopf leise" onClick={schliessen}>Abbrechen</button>
          <button type="submit" className="knopf primaer" disabled={!titel.trim() || !datum}>Speichern</button>
        </div>
      </form>
    </Blatt>
  );
}

function ProjektBlatt({ p, schliessen }: { p: Projekt; schliessen: () => void }) {
  const { bereiche } = useDaten();
  const [x, setX] = useState(p);
  return (
    <Blatt titel="Projekt" schliessen={schliessen}>
      <form onSubmit={async (e) => { e.preventDefault(); await akt.projektSpeichern(x); schliessen(); }}>
        <label className="feld"><span>Titel</span><input className="eingabe" value={x.titel} onChange={(e) => setX({ ...x, titel: e.target.value })} /></label>
        <label className="feld">
          <span>Bereich</span>
          <select className="eingabe" value={x.bereich_id} onChange={(e) => setX({ ...x, bereich_id: e.target.value })}>
            {bereiche.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="feld"><span>Status</span></label>
        <Auswahl label="Status" optionen={(Object.keys(STATUS_TEXT) as ProjektStatus[]).map((s) => ({ wert: s, text: STATUS_TEXT[s] }))} wert={x.status} aendern={(s) => setX({ ...x, status: s })} />
        <label className="feld"><span>Frist</span><input className="eingabe" type="date" value={x.frist ?? ''} onChange={(e) => setX({ ...x, frist: e.target.value || null })} /></label>
        <label className="feld"><span>Link, etwa zu einer Obsidian-Notiz</span><input className="eingabe" value={x.link ?? ''} onChange={(e) => setX({ ...x, link: e.target.value || null })} /></label>
        <div className="aktionen">
          <button type="button" className="knopf gefahr" onClick={async () => { await akt.projektSpeichern({ ...p, geloescht_am: jetzt().toISOString() }); schliessen(); }}>Löschen</button>
          <button type="button" className="knopf leise" onClick={schliessen}>Abbrechen</button>
          <button type="submit" className="knopf primaer">Speichern</button>
        </div>
      </form>
    </Blatt>
  );
}

function NeuesProjektBlatt({ schliessen }: { schliessen: () => void }) {
  const { bereiche } = useDaten();
  const [titel, setTitel] = useState('');
  const [schritt, setSchritt] = useState('');
  const [bereich, setBereich] = useState(bereiche.find((b) => b.art === 'alltag')?.id ?? bereiche[0]?.id ?? '');
  return (
    <Blatt titel="Neues Projekt" schliessen={schliessen}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const p = await akt.projektAnlegen(titel, bereich);
          await akt.naechsterSchrittSetzen(p, schritt);
          schliessen();
        }}
      >
        <label className="feld"><span>Titel</span><input className="eingabe" value={titel} onChange={(e) => setTitel(e.target.value)} /></label>
        <label className="feld">
          <span>Bereich</span>
          <select className="eingabe" value={bereich} onChange={(e) => setBereich(e.target.value)}>
            {bereiche.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="feld"><span>Nächster Schritt</span><input className="eingabe" value={schritt} onChange={(e) => setSchritt(e.target.value)} /></label>
        <div className="aktionen">
          <button type="button" className="knopf leise" onClick={schliessen}>Abbrechen</button>
          <button type="submit" className="knopf primaer" disabled={!titel.trim() || !schritt.trim() || !bereich}>Anlegen</button>
        </div>
      </form>
    </Blatt>
  );
}
