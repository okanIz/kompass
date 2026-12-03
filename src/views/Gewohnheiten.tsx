import { useState } from 'react';
import { anlegen, GesperrtFehler, speichern } from '../data/speicher';
import type { Gewohnheit } from '../data/typen';
import { wochenstand } from '../domain/gewohnheiten';
import { datumBerlin, wochenbeginn } from '../domain/kalender';
import { BereichMarke, Blatt } from '../ui/bausteine';
import { useDaten, useJetzt } from '../ui/daten';
import { GewohnheitKarte } from './GewohnheitKarte';
import { Sperrhinweis, useSperre } from './Sperrhinweis';

export function Gewohnheiten() {
  const { gewohnheiten, bereiche, eintraege } = useDaten();
  const heute = datumBerlin(useJetzt());
  const wb = wochenbeginn(heute);
  const sperre = useSperre();
  const [bearbeiten, setBearbeiten] = useState<Gewohnheit | 'neu' | null>(null);
  return (
    <>
      <div className="kopf">
        <h1>Gewohnheiten</h1>
        {!sperre.gesperrt && <button className="knopf" onClick={() => setBearbeiten('neu')}>Neue Gewohnheit</button>}
      </div>
      <p className="ruhig">Wochenziele statt Tagesserien. Minimalversionen zählen mit, Pausentage senken das Ziel anteilig.</p>
      <Sperrhinweis mitNotfall />
      <div className="gewohnheiten" style={{ marginTop: 12 }}>
        {gewohnheiten.filter((g) => g.aktiv).map((g) => <GewohnheitKarte key={g.id} g={g} heute={heute} wochenbeginn={wb} />)}
      </div>
      <h2>Übersicht</h2>
      <div className="liste">
        {gewohnheiten.map((g) => {
          const s = wochenstand(g, eintraege, wb);
          return (
            <div className="zeile" key={g.id}>
              <div className="inhalt">
                <div className="titel">{g.titel}{!g.aktiv && ' (pausiert)'}</div>
                <div className="unter">
                  <BereichMarke bereich={bereiche.find((b) => b.id === g.bereich_id)} />
                  <span>{g.wochenziel} pro Woche{g.obergrenze != null ? `, höchstens ${g.obergrenze}` : ''}</span>
                  <span>minimal: {g.minimalversion}</span>
                  <span>Auslöser: {g.ausloeser}</span>
                  <span>diese Woche {s.erfuellt} von {s.ziel}</span>
                </div>
              </div>
              {!sperre.gesperrt && <button className="knopf leise" onClick={() => setBearbeiten(g)}>Bearbeiten</button>}
            </div>
          );
        })}
      </div>
      {bearbeiten && <GewohnheitBlatt g={bearbeiten === 'neu' ? undefined : bearbeiten} schliessen={() => setBearbeiten(null)} />}
    </>
  );
}

function GewohnheitBlatt({ g, schliessen }: { g?: Gewohnheit; schliessen: () => void }) {
  const { bereiche } = useDaten();
  const [x, setX] = useState<Gewohnheit>(
    g ?? anlegen('gewohnheit', { bereich_id: bereiche[0]?.id ?? '', titel: '', wochenziel: 1, obergrenze: null, minimalversion: '', ausloeser: '', aktiv: true }),
  );
  const [fehler, setFehler] = useState('');
  const sichern = async (neu: Gewohnheit) => {
    try {
      await speichern('gewohnheit', neu);
      schliessen();
    } catch (e) {
      setFehler(e instanceof GesperrtFehler ? e.message : String(e));
    }
  };
  return (
    <Blatt titel={g ? 'Gewohnheit bearbeiten' : 'Neue Gewohnheit'} schliessen={schliessen}>
      <form onSubmit={(e) => { e.preventDefault(); void sichern(x); }}>
        <label className="feld"><span>Titel</span><input className="eingabe" value={x.titel} onChange={(e) => setX({ ...x, titel: e.target.value })} /></label>
        <label className="feld">
          <span>Bereich</span>
          <select className="eingabe" value={x.bereich_id} onChange={(e) => setX({ ...x, bereich_id: e.target.value })}>
            {bereiche.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <div className="reihe">
          <label className="feld" style={{ flex: 1 }}><span>Wochenziel (Untergrenze)</span><input className="eingabe" type="number" min={0} max={14} value={x.wochenziel} onChange={(e) => setX({ ...x, wochenziel: Number(e.target.value) })} /></label>
          <label className="feld" style={{ flex: 1 }}><span>Obergrenze (leer = keine)</span><input className="eingabe" type="number" min={0} max={14} value={x.obergrenze ?? ''} onChange={(e) => setX({ ...x, obergrenze: e.target.value ? Number(e.target.value) : null })} /></label>
        </div>
        <label className="feld"><span>Minimalversion</span><input className="eingabe" value={x.minimalversion} onChange={(e) => setX({ ...x, minimalversion: e.target.value })} /></label>
        <label className="feld"><span>Wenn-dann-Auslöser</span><input className="eingabe" value={x.ausloeser} onChange={(e) => setX({ ...x, ausloeser: e.target.value })} /></label>
        {fehler && <div className="hinweis">{fehler}</div>}
        <div className="aktionen">
          {g && <button type="button" className="knopf" onClick={() => sichern({ ...x, aktiv: !x.aktiv })}>{x.aktiv ? 'Pausieren' : 'Wieder aktivieren'}</button>}
          <button type="button" className="knopf leise" onClick={schliessen}>Abbrechen</button>
          <button type="submit" className="knopf primaer" disabled={!x.titel.trim()}>Speichern</button>
        </div>
      </form>
    </Blatt>
  );
}
