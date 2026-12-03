import { useState } from 'react';
import * as akt from '../data/aktionen';
import type { Aufgabe } from '../data/typen';
import { AMPEL_TEXT } from '../domain/ampel';
import { bonusFuer, keinZielbereich, prioritaetenFuer } from '../domain/aufgaben';
import { offeneEntscheidungen } from '../domain/entscheidungen';
import { wochenstand } from '../domain/gewohnheiten';
import { datumBerlin, datumLang, minutenAus, uhrzeitBerlin, wochenbeginn } from '../domain/kalender';
import { bloeckeFuer, uhrzeitFuer, type GeplanterBlock } from '../domain/standardwoche';
import { Blatt, Hinweis } from '../ui/bausteine';
import { useDaten, useJetzt } from '../ui/daten';
import { gehe } from '../ui/weg';
import { AufgabeBlatt, AufgabeZeile } from './gemeinsam';
import { GewohnheitKarte } from './GewohnheitKarte';
import { MorgenCheck } from './MorgenCheck';

export function Heute() {
  const d = useDaten();
  const zeit = useJetzt();
  const heute = datumBerlin(zeit);
  const uhr = uhrzeitBerlin(zeit);
  const [bearbeiten, setBearbeiten] = useState<Aufgabe | null>(null);
  const [block, setBlock] = useState<GeplanterBlock | null>(null);

  const tag = d.tage.find((t) => t.datum === heute);
  const prios = prioritaetenFuer(d.aufgaben, heute);
  const bonus = bonusFuer(d.aufgaben, heute);
  const offen = offeneEntscheidungen(d.aufgaben, d.projekte, heute);
  const bloecke = bloeckeFuer(heute, d.bloecke, d.ausnahmen);
  const wb = wochenbeginn(heute);
  const gewohnheiten = d.gewohnheiten.filter((g) => g.aktiv);
  const abschlussZeit = uhrzeitFuer('tagesabschluss', d.bloecke, '21:00');
  const abschlussFaellig = !tag?.tagesabschluss_am && minutenAus(uhr) >= minutenAus(abschlussZeit) - 60;

  // Höchstens ein Hinweis gleichzeitig
  const ueberGrenze = gewohnheiten.find((g) => wochenstand(g, d.eintraege, wb).ueberObergrenze);
  const hinweis = ueberGrenze
    ? `${ueberGrenze.titel}: mehr als ${ueberGrenze.obergrenze} pro Woche. Erholung zählt auch zum Training.`
    : keinZielbereich(prios, d.bereiche, d.projekte)
      ? 'Keine deiner 3 gehört zu einem Zielbereich. Vielleicht passt eine davon besser zu deinen Zielen.'
      : null;

  return (
    <>
      <div className="kopf">
        <div>
          <div className="datum">{datumLang(heute)}</div>
          <h1>Heute</h1>
        </div>
        <div className="chips">
          {tag?.ampel && (
            <span className="chip akzent"><span className={`punkt ${tag.ampel}`} /> {AMPEL_TEXT[tag.ampel]}{tag.energie ? ` · Energie ${tag.energie}` : tag.erholung_prozent != null ? ` · ${tag.erholung_prozent} %` : ''}</span>
          )}
          <a className="chip" href="#/inbox" data-testid="offene-entscheidungen">
            {offen.gesamt} {offen.gesamt === 1 ? 'offene Entscheidung' : 'offene Entscheidungen'}
          </a>
        </div>
      </div>

      {!tag?.ampel && <MorgenCheck heute={heute} prios={prios} />}

      {hinweis && <Hinweis>{hinweis}</Hinweis>}

      <h2>Deine 3 für heute</h2>
      <div className="liste" data-testid="prioritaeten">
        {prios.map((a) => <AufgabeZeile key={a.id} a={a} beiTitel={() => setBearbeiten(a)} />)}
        {prios.length < 3 && (
          <div className="leer">
            {prios.length === 0 ? 'Noch keine Prioritäten. ' : `Noch ${3 - prios.length} frei. `}
            <a href="#/inbox">Aus der Inbox einplanen</a>
            {bonus.some((b) => b.status === 'offen') && ' oder aus dem Bonus hochziehen.'}
          </div>
        )}
      </div>

      <details style={{ marginTop: 8 }} data-testid="bonus">
        <summary className="ruhig">Bonus ({bonus.length})</summary>
        <div className="liste">
          {bonus.length === 0 && <div className="leer">Kein Bonus. Gut so.</div>}
          {bonus.map((a) => (
            <AufgabeZeile
              key={a.id}
              a={a}
              beiTitel={() => setBearbeiten(a)}
              zusatz={prios.length < 3 && a.status === 'offen' ? (
                <button className="knopf leise" onClick={() => akt.einplanen(a, { datum: heute, prioritaet: true })}>Hochziehen</button>
              ) : undefined}
            />
          ))}
        </div>
      </details>

      <h2>Automatisch eingeplant</h2>
      <div className="liste">
        {bloecke.length === 0 && <div className="leer">Heute keine festen Blöcke.</div>}
        {bloecke.map((g) => (
          <div className="zeile" key={g.block.id}>
            <span className="zeit">{g.beginn}</span>
            <div className="inhalt">
              <button className="textlink" onClick={() => (g.block.art === 'tagesabschluss' ? gehe('/abschluss') : g.block.art === 'rueckblick' ? gehe('/rueckblick') : setBlock(g))}>
                {g.block.titel}
              </button>
              {g.verschoben && <div className="unter">verschoben</div>}
              {g.block.art === 'tagesabschluss' && tag?.tagesabschluss_am && <div className="unter">erledigt</div>}
            </div>
          </div>
        ))}
      </div>

      <h2>Gewohnheiten diese Woche</h2>
      <div className="gewohnheiten">
        {gewohnheiten.map((g) => <GewohnheitKarte key={g.id} g={g} heute={heute} wochenbeginn={wb} />)}
      </div>
      <p className="ruhig klein">Tippen trägt ein. Lange drücken für Minimalversion oder Pausentag.</p>

      <div className="reihe" style={{ marginTop: 20 }}>
        {tag?.tagesabschluss_am ? (
          <span className="ruhig">Tagesabschluss erledigt. Feierabend.</span>
        ) : (
          <a className={`knopf ${abschlussFaellig ? 'primaer' : ''}`} href="#/abschluss">Tagesabschluss starten</a>
        )}
      </div>
      <div className="reihe" style={{ marginTop: 12 }}>
        <a className="knopf leise" href="#/projekte">Projekte</a>
        <a className="knopf leise" href="#/gewohnheiten">Gewohnheiten</a>
        <a className="knopf leise" href="#/standardwoche">Standardwoche</a>
        <a className="knopf leise" href="#/einstellungen">Einstellungen</a>
      </div>

      {bearbeiten && <AufgabeBlatt a={bearbeiten} heute={heute} schliessen={() => setBearbeiten(null)} />}
      {block && <BlockBlatt g={block} datum={heute} schliessen={() => setBlock(null)} />}
    </>
  );
}

/** Ausnahme für einen Block an einem Tag: entfällt oder verschoben. Immer erlaubt. */
export function BlockBlatt({ g, datum, schliessen }: { g: GeplanterBlock; datum: string; schliessen: () => void }) {
  const [zeit, setZeit] = useState(g.beginn);
  return (
    <Blatt titel={`${g.block.titel} · ${datumLang(datum)}`} schliessen={schliessen}>
      <p className="ruhig">{g.beginn} bis {g.ende}. Ausnahmen gelten nur für diesen Tag, die Standardwoche bleibt.</p>
      <label className="feld"><span>Verschieben auf</span><input className="eingabe" type="time" value={zeit} onChange={(e) => setZeit(e.target.value)} /></label>
      <div className="aktionen">
        {g.verschoben && <button className="knopf" onClick={async () => { await akt.blockAusnahme(g.block, datum, 'zuruecksetzen'); schliessen(); }}>Zurücksetzen</button>}
        <button className="knopf" onClick={async () => { await akt.blockAusnahme(g.block, datum, 'entfaellt'); schliessen(); }}>Entfällt an diesem Tag</button>
        <button className="knopf primaer" disabled={!zeit || zeit === g.beginn} onClick={async () => { await akt.blockAusnahme(g.block, datum, 'verschoben', zeit); schliessen(); }}>Verschieben</button>
      </div>
    </Blatt>
  );
}

