import { useEffect, useRef, useState } from 'react';
import { erfassen } from './data/aktionen';
import { aufSyncHoeren, MIT_SERVER, supabase, syncStarten, syncStatus, jetztSynchronisieren, type SyncStatus } from './data/fern';
import { datumBerlin, uhrzeitBerlin } from './domain/kalender';
import { offeneEntscheidungen } from './domain/entscheidungen';
import { DatenAnbieter, useDaten, useJetzt } from './ui/daten';
import { SymbolEinstellungen, SymbolGewohnheit, SymbolHeute, SymbolInbox, SymbolKompass, SymbolMikrofon, SymbolProjekte, SymbolRueckblick, SymbolWoche } from './ui/symbole';
import { useWeg } from './ui/weg';
import { Anmeldung, NeuesPasswort } from './views/Anmeldung';
import { Einrichtung } from './views/Einrichtung';
import { Einstellungen } from './views/Einstellungen';
import { Gewohnheiten } from './views/Gewohnheiten';
import { Heute } from './views/Heute';
import { Inbox } from './views/Inbox';
import { Kompass } from './views/Kompass';
import { Projekte } from './views/Projekte';
import { Rueckblick } from './views/Rueckblick';
import { Standardwoche } from './views/Standardwoche';
import { Tagesabschluss } from './views/Tagesabschluss';
import { Wochenrueckblick } from './views/Wochenrueckblick';

export function App() {
  const [angemeldet, setAngemeldet] = useState<boolean | null>(MIT_SERVER ? null : true);
  const [passwortNeu, setPasswortNeu] = useState(() => /type=recovery/.test(window.location.hash));
  useEffect(() => {
    if (!MIT_SERVER) return;
    supabase().auth.getSession().then(({ data }) => setAngemeldet(!!data.session));
    const { data } = supabase().auth.onAuthStateChange((e, s) => {
      setAngemeldet(!!s);
      if (e === 'PASSWORD_RECOVERY') setPasswortNeu(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (angemeldet) syncStarten();
  }, [angemeldet]);
  if (angemeldet === null) return null;
  if (passwortNeu && angemeldet) return <NeuesPasswort fertig={() => { setPasswortNeu(false); window.location.hash = '/'; }} />;
  if (!angemeldet) return <Anmeldung />;
  return (
    <DatenAnbieter>
      <Thema />
      <Rahmen />
    </DatenAnbieter>
  );
}

/** Ab 20:00 Uhr bis 6:00 Uhr dunkel, abschaltbar in den Einstellungen. */
function Thema() {
  const { einstellung } = useDaten();
  const zeit = useJetzt();
  const uhr = uhrzeitBerlin(zeit);
  const dunkel = (einstellung?.dunkel_automatisch ?? true) && (uhr >= '20:00' || uhr < '06:00');
  useEffect(() => {
    document.documentElement.dataset.thema = dunkel ? 'dunkel' : 'hell';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dunkel ? '#0e1416' : '#f3f5f7');
  }, [dunkel]);
  return null;
}

function useSync(): SyncStatus {
  const [s, setS] = useState(syncStatus().status);
  useEffect(() => aufSyncHoeren((x) => setS(x)), []);
  return s;
}

const SYNC_TEXT: Record<SyncStatus, string> = {
  lokal: 'Nur auf diesem Gerät',
  offline: 'Ohne Netz, wird später abgeglichen',
  laeuft: 'Gleicht ab',
  synchron: 'Abgeglichen',
  fehler: 'Abgleich gestört',
};

function Rahmen() {
  const d = useDaten();
  const weg = useWeg();
  const zeit = useJetzt();
  const sync = useSync();
  const [ersterAbgleich, setErsterAbgleich] = useState(!MIT_SERVER);
  useEffect(() => {
    if (ersterAbgleich) return;
    // Vor der Einrichtung erst schauen, ob es auf dem Server schon Daten gibt
    void jetztSynchronisieren().finally(() => setErsterAbgleich(true));
  }, [ersterAbgleich]);

  if (!d.geladen) return null;
  if (!d.einstellung?.eingerichtet_am) {
    if (!ersterAbgleich && !d.einstellung) return <main className="haupt"><p className="ruhig">Lade deine Daten…</p></main>;
    return <main className="haupt breit"><Einrichtung /></main>;
  }

  const heute = datumBerlin(zeit);
  const inbox = d.aufgaben.filter((a) => a.status === 'inbox').length;
  const offen = offeneEntscheidungen(d.aufgaben, d.projekte, heute).gesamt;
  const reiter = [
    { weg: '/', text: 'Heute', symbol: <SymbolHeute /> },
    { weg: '/kompass', text: 'Kompass', symbol: <SymbolKompass /> },
    { weg: '/inbox', text: inbox ? `Inbox · ${inbox}` : 'Inbox', symbol: <SymbolInbox />, zahl: inbox },
    { weg: '/rueckblick', text: 'Rückblick', symbol: <SymbolRueckblick /> },
  ];
  const mehr = [
    { weg: '/projekte', text: 'Projekte', symbol: <SymbolProjekte /> },
    { weg: '/gewohnheiten', text: 'Gewohnheiten', symbol: <SymbolGewohnheit /> },
    { weg: '/standardwoche', text: 'Standardwoche', symbol: <SymbolWoche /> },
    { weg: '/einstellungen', text: 'Einstellungen', symbol: <SymbolEinstellungen /> },
  ];
  const aktiv = (w: string) => (w === '/' ? weg === '/' : weg.startsWith(w));
  const breit = weg.startsWith('/rueckblick');

  let ansicht: React.ReactNode;
  if (weg === '/inbox') ansicht = <Inbox />;
  else if (weg === '/kompass') ansicht = <Kompass />;
  else if (weg === '/rueckblick/woche') ansicht = <Wochenrueckblick />;
  else if (weg === '/rueckblick') ansicht = <Rueckblick />;
  else if (weg === '/projekte') ansicht = <Projekte />;
  else if (weg === '/gewohnheiten') ansicht = <Gewohnheiten />;
  else if (weg === '/standardwoche') ansicht = <Standardwoche />;
  else if (weg === '/einstellungen') ansicht = <Einstellungen />;
  else if (weg === '/abschluss') ansicht = <Tagesabschluss />;
  else ansicht = <Heute />;

  return (
    <div className="rahmen">
      <nav className="seitenleiste" aria-label="Hauptnavigation">
        <div className="marke">Kompass</div>
        {reiter.map((r) => (
          <a key={r.weg} href={`#${r.weg}`} className={aktiv(r.weg) ? 'aktiv' : ''}>
            {r.symbol} {r.text.split(' · ')[0]} {r.zahl ? <span className="zahl chip">{r.zahl}</span> : null}
          </a>
        ))}
        <div className="trenner" />
        {mehr.map((r) => (
          <a key={r.weg} href={`#${r.weg}`} className={aktiv(r.weg) ? 'aktiv' : ''}>{r.symbol} {r.text}</a>
        ))}
        <div className="status">
          {offen} {offen === 1 ? 'offene Entscheidung' : 'offene Entscheidungen'}<br />
          {SYNC_TEXT[sync]}
        </div>
      </nav>
      <main className={`haupt${breit ? ' breit' : ''}`}>{ansicht}</main>
      <Erfassen />
      <nav className="unterleiste" aria-label="Reiter">
        {reiter.map((r) => (
          <a key={r.weg} href={`#${r.weg}`} className={aktiv(r.weg) ? 'aktiv' : ''} aria-current={aktiv(r.weg) ? 'page' : undefined}>
            {r.symbol}
            <span>{r.text}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

/** Erfassungsfeld, in jeder Ansicht unten fixiert. Diktat über die Tastatur des iPhones. */
function Erfassen() {
  const [text, setText] = useState('');
  const [meldung, setMeldung] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!meldung) return;
    const t = setTimeout(() => setMeldung(''), 2500);
    return () => clearTimeout(t);
  }, [meldung]);
  return (
    <div className="erfassen">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const t = text;
          if (!t.trim()) return;
          setText('');
          await erfassen(t);
          setMeldung('In der Inbox.');
        }}
      >
        <input
          ref={ref}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Gedanke ablegen – landet in der Inbox"
          aria-label="Gedanke erfassen"
          enterKeyHint="send"
          autoComplete="off"
        />
        <button className="knopf primaer rund" type="submit" aria-label="In die Inbox" onClick={(e) => { if (!text.trim()) { e.preventDefault(); ref.current?.focus(); } }}>
          <SymbolMikrofon />
        </button>
      </form>
      <div className="meldung" aria-live="polite">{meldung}</div>
    </div>
  );
}
