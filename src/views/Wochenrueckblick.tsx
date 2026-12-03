import { useEffect, useRef, useState } from 'react';
import * as akt from '../data/aktionen';
import { anlegen, speichern } from '../data/speicher';
import type { Wochenrueckblick as WR } from '../data/typen';
import { jetzt } from '../data/uhr';
import { aktiveProjekteOhneSchritt, istNachfassenFaellig, naechsterSchritt } from '../domain/aufgaben';
import { datumBerlin, datumLang, kalenderwoche, naechsterMontag, plusTage, wochenTage } from '../domain/kalender';
import { bloeckeFuer, type GeplanterBlock } from '../domain/standardwoche';
import { offenesInNaechsteWoche, RUECKBLICK_MINUTEN, rueckblickPruefen, verstricheneMinuten } from '../domain/wochenrueckblick';
import { BereichMarke, Hinweis } from '../ui/bausteine';
import { useDaten, useJetzt } from '../ui/daten';
import { gehe } from '../ui/weg';
import { BlockBlatt } from './Heute';
import { InboxVerarbeiten } from './Inbox';
import { Prioritaetenwahl } from './Prioritaetenwahl';

const SCHRITTE = [
  'Inbox leeren',
  'Woche bewerten',
  'Erfolge notieren',
  'Projekte durchgehen',
  'Fokus je Zielbereich',
  'Standardwoche prüfen',
  '3 Prioritäten für Montag',
];

export function rueckblickDerWoche(rueckblicke: WR[], heute: string): WR | undefined {
  const { jahr, kw } = kalenderwoche(heute);
  return rueckblicke.find((r) => r.jahr === jahr && r.kalenderwoche === kw);
}

/** Geführter Wochenrückblick mit sichtbarem 20-Minuten-Timer. */
export function Wochenrueckblick() {
  const d = useDaten();
  const zeit = useJetzt();
  const [heute] = useState(() => datumBerlin(zeit));
  const montag = naechsterMontag(heute);
  const gespeichert = rueckblickDerWoche(d.rueckblicke, heute);
  const [r, setR] = useState<WR | null>(null);
  const [schritt, setSchritt] = useState(0);
  const angelegt = useRef(false);

  // Beim ersten Öffnen anlegen oder laden; der Timer startet mit dem ersten Öffnen
  useEffect(() => {
    if (r || !d.geladen) return;
    if (gespeichert) {
      setR(gespeichert);
      return;
    }
    if (angelegt.current) return;
    angelegt.current = true;
    const { jahr, kw } = kalenderwoche(heute);
    const neu = anlegen('wochenrueckblick', {
      jahr, kalenderwoche: kw, lief_gut: '', blockiert: '', erfolge: [], fokus_je_bereich: {},
      abgeschlossen_am: null, dauer_minuten: null, beginn_am: jetzt().toISOString(),
    });
    setR(neu);
    void speichern('wochenrueckblick', neu);
  }, [d.geladen, gespeichert, r, heute]);

  if (!r) return null;
  const sichern = (neu: WR) => {
    setR(neu);
    void speichern('wochenrueckblick', neu);
  };
  const pruefung = rueckblickPruefen(r, d.bereiche, d.aufgaben, montag);
  const minuten = verstricheneMinuten(r.beginn_am ?? r.erstellt_am, jetzt());

  const abschliessen = async () => {
    if (minuten >= RUECKBLICK_MINUTEN) await speichern('aufgabe', offenesInNaechsteWoche(d.aufgaben, montag));
    await speichern('wochenrueckblick', { ...r, abgeschlossen_am: jetzt().toISOString(), dauer_minuten: Math.round(minuten) });
    gehe('/rueckblick');
  };

  if (r.abgeschlossen_am) {
    return (
      <>
        <h1>Wochenrückblick</h1>
        <div className="karte" style={{ marginTop: 12 }}>
          <p>Kalenderwoche {r.kalenderwoche} ist abgeschlossen, in {r.dauer_minuten} Minuten.</p>
          <a className="knopf" href="#/rueckblick" style={{ marginTop: 8 }}>Zur Übersicht</a>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="kopf">
        <div>
          <div className="datum">Kalenderwoche {r.kalenderwoche} · Schritt {schritt + 1} von 7</div>
          <h1>Wochenrückblick</h1>
        </div>
        <Timer beginn={r.beginn_am ?? r.erstellt_am} />
      </div>
      <div className="schritte" aria-hidden="true">{SCHRITTE.map((s, i) => <span key={s} className={i <= schritt ? 'fertig' : ''} />)}</div>
      {minuten >= RUECKBLICK_MINUTEN && (
        <Hinweis>
          Die 20 Minuten sind um. Lege Fokus und Montag fest und schließe ab. Offene Aufgaben dieser Woche wandern dann in die nächste Woche, die Inbox bleibt.
          {schritt < 4 && <> <button className="knopf leise" onClick={() => setSchritt(4)}>Zum Fokus</button></>}
        </Hinweis>
      )}
      <h2>{SCHRITTE[schritt]}</h2>

      {schritt === 0 && <InboxVerarbeiten standardDatum={montag} />}

      {schritt === 1 && (
        <div className="spalten zwei">
          <label className="feld"><span>Was lief gut? Ein bis zwei Sätze.</span>
            <textarea className="eingabe" value={r.lief_gut} onChange={(e) => setR({ ...r, lief_gut: e.target.value })} onBlur={() => sichern(r)} />
          </label>
          <label className="feld"><span>Was hat blockiert?</span>
            <textarea className="eingabe" value={r.blockiert} onChange={(e) => setR({ ...r, blockiert: e.target.value })} onBlur={() => sichern(r)} />
          </label>
        </div>
      )}

      {schritt === 2 && <Erfolge r={r} sichern={sichern} />}

      {schritt === 3 && <ProjekteDurchgehen heute={heute} />}

      {schritt === 4 && (
        <div className="spalten zwei">
          {d.bereiche.filter((b) => b.art === 'ziel').map((b) => {
            const ziele = d.ziele.filter((z) => z.bereich_id === b.id);
            return (
              <label className="feld" key={b.id}>
                <span><BereichMarke bereich={b} /> {ziele.map((z) => `${z.titel}: ${z.zielwert} ${z.einheit}`).join(' · ')}</span>
                <input
                  className="eingabe"
                  aria-label={`Fokus ${b.name}`}
                  value={r.fokus_je_bereich[b.id] ?? ''}
                  onChange={(e) => setR({ ...r, fokus_je_bereich: { ...r.fokus_je_bereich, [b.id]: e.target.value } })}
                  onBlur={() => sichern(r)}
                  placeholder="Fokus für die nächste Woche"
                />
              </label>
            );
          })}
        </div>
      )}

      {schritt === 5 && <NaechsteWoche montag={montag} />}

      {schritt === 6 && <Prioritaetenwahl datum={montag} />}

      <div className="fuss">
        <button className="knopf leise" onClick={() => { sichern(r); schritt === 0 ? gehe('/rueckblick') : setSchritt(schritt - 1); }}>Zurück</button>
        {schritt < 6 ? (
          <button className="knopf primaer" onClick={() => { sichern(r); setSchritt(schritt + 1); }}>Weiter</button>
        ) : (
          <button className="knopf primaer" disabled={!pruefung.moeglich} onClick={abschliessen}>Abschließen</button>
        )}
      </div>
      {schritt === 6 && !pruefung.moeglich && (
        <p className="ruhig klein">
          {pruefung.fehlenderFokus.length > 0 && `Es fehlt noch ein Fokus für: ${pruefung.fehlenderFokus.map((b) => b.name).join(', ')}. `}
          {pruefung.prioritaetenMontag < 3 && `Für Montag stehen ${pruefung.prioritaetenMontag} von 3 Prioritäten fest.`}
        </p>
      )}
    </>
  );
}

function Timer({ beginn }: { beginn: string }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const rest = Math.max(0, RUECKBLICK_MINUTEN * 60 - Math.floor(verstricheneMinuten(beginn, jetzt()) * 60));
  const mm = String(Math.floor(rest / 60)).padStart(2, '0');
  const ss = String(rest % 60).padStart(2, '0');
  return (
    <div className={`timer${rest === 0 ? ' um' : ''}`} role="timer" aria-label={`Noch ${mm} Minuten ${ss} Sekunden`} data-testid="timer">
      {mm}:{ss}
    </div>
  );
}

function Erfolge({ r, sichern }: { r: WR; sichern: (r: WR) => void }) {
  const [text, setText] = useState('');
  return (
    <>
      <p className="ruhig">Was hast du geschafft oder gelernt? Das landet in der Erfolgsliste für Karrieregespräche.</p>
      <div className="liste">
        {r.erfolge.length === 0 && <div className="leer">Noch keine Erfolge für diese Woche.</div>}
        {r.erfolge.map((e, i) => (
          <div className="zeile" key={i}>
            <div className="inhalt">{e}</div>
            <button className="knopf leise" onClick={() => sichern({ ...r, erfolge: r.erfolge.filter((_, j) => j !== i) })}>Entfernen</button>
          </div>
        ))}
      </div>
      <form
        className="reihe"
        style={{ marginTop: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          sichern({ ...r, erfolge: [...r.erfolge, text.trim()] });
          setText('');
        }}
      >
        <input className="eingabe" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Erfolg" aria-label="Erfolg" />
        <button className="knopf" type="submit">Hinzufügen</button>
      </form>
    </>
  );
}

function ProjekteDurchgehen({ heute }: { heute: string }) {
  const { projekte, aufgaben } = useDaten();
  const ohne = aktiveProjekteOhneSchritt(projekte, aufgaben);
  const nachfassen = aufgaben.filter((a) => istNachfassenFaellig(a, plusTage(heute, 1)));
  const aktive = projekte.filter((p) => p.status === 'aktiv');
  return (
    <>
      {ohne.map((p) => <SchrittFestlegen key={p.id} titel={p.titel} speichern={(t) => akt.naechsterSchrittSetzen(p, t)} />)}
      {nachfassen.length > 0 && (
        <>
          <h2>Warten auf: nachfassen</h2>
          <div className="liste">
            {nachfassen.map((a) => (
              <div className="zeile" key={a.id}>
                <div className="inhalt"><div className="titel">{a.titel}</div><div className="unter">{a.warten_auf}</div></div>
                <button className="knopf leise" onClick={() => akt.aufgabeSpeichern({ ...a, nachfassen_am: plusTage(heute, 7) })}>Nachgefasst</button>
                <button className="knopf leise" onClick={() => akt.sofortErledigt(a)}>Erledigt</button>
              </div>
            ))}
          </div>
        </>
      )}
      <h2>Aktive Projekte</h2>
      <div className="liste">
        {aktive.length === 0 && <div className="leer">Keine aktiven Projekte.</div>}
        {aktive.map((p) => (
          <div className="zeile" key={p.id}>
            <div className="inhalt"><div className="titel">{p.titel}</div><div className="unter">{naechsterSchritt(p, aufgaben)?.titel ?? 'ohne nächsten Schritt'}</div></div>
          </div>
        ))}
      </div>
    </>
  );
}

function SchrittFestlegen({ titel, speichern: sp }: { titel: string; speichern: (t: string) => Promise<void> }) {
  const [t, setT] = useState('');
  return (
    <form className="karte" onSubmit={async (e) => { e.preventDefault(); const x = t; setT(''); await sp(x); }}>
      <label className="feld" style={{ margin: 0 }}>
        <span>{titel}: nächster Schritt fehlt</span>
        <div className="reihe">
          <input className="eingabe" style={{ flex: 1 }} value={t} onChange={(e) => setT(e.target.value)} aria-label={`Nächster Schritt für ${titel}`} />
          <button className="knopf" type="submit" disabled={!t.trim()}>Speichern</button>
        </div>
      </label>
    </form>
  );
}

function NaechsteWoche({ montag }: { montag: string }) {
  const { bloecke, ausnahmen } = useDaten();
  const [wahl, setWahl] = useState<{ g: GeplanterBlock; datum: string } | null>(null);
  return (
    <>
      <p className="ruhig">Die Standardwoche gilt automatisch. Trage nur Ausnahmen ein.</p>
      <div className="spalten zwei">
        {wochenTage(montag).map((tag) => (
          <div key={tag}>
            <h3 style={{ margin: '8px 0' }}>{datumLang(tag)}</h3>
            <div className="liste">
              {bloeckeFuer(tag, bloecke, ausnahmen).map((g) => (
                <div className="zeile" key={g.block.id}>
                  <span className="zeit">{g.beginn}</span>
                  <div className="inhalt"><button className="textlink" onClick={() => setWahl({ g, datum: tag })}>{g.block.titel}</button>{g.verschoben && <div className="unter">verschoben</div>}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {wahl && <BlockBlatt g={wahl.g} datum={wahl.datum} schliessen={() => setWahl(null)} />}
    </>
  );
}
