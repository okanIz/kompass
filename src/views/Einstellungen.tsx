import { useEffect, useState } from 'react';
import { exportieren, exportPruefen, importieren, istLeer } from '../data/austausch';
import { db } from '../data/db';
import { abmelden, aufSyncHoeren, jetztSynchronisieren, MIT_SERVER, SUPABASE_SCHLUESSEL, SUPABASE_URL, supabase, syncStatus } from '../data/fern';
import { tokenErzeugen, tokenHash } from '../data/kurzbefehl';
import { speichern } from '../data/speicher';
import type { Einstellung } from '../data/typen';
import { jetzt } from '../data/uhr';
import { datumBerlin, WOCHENTAG_KURZ } from '../domain/kalender';
import { Hinweis } from '../ui/bausteine';
import { useDaten } from '../ui/daten';
import { Sperrhinweis } from './Sperrhinweis';

export function Einstellungen() {
  const { einstellung } = useDaten();
  if (!einstellung) return null;
  return (
    <>
      <h1>Einstellungen</h1>
      <div className="spalten zwei" style={{ marginTop: 12 }}>
        <div>
          <Konto />
          <Kurzbefehl e={einstellung} />
        </div>
        <div>
          <Ruhezeiten e={einstellung} />
          <Darstellung e={einstellung} />
          <Daten />
          <h2>Umbausperre</h2>
          <Sperrhinweis mitNotfall />
        </div>
      </div>
    </>
  );
}

function Konto() {
  const [email, setEmail] = useState('');
  const [s, setS] = useState(syncStatus());
  useEffect(() => {
    if (MIT_SERVER) supabase().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''));
    return aufSyncHoeren((status, info) => setS({ status, info: info ?? '' }));
  }, []);
  return (
    <>
      <h2>Konto und Abgleich</h2>
      <div className="karte">
        {MIT_SERVER ? (
          <>
            <p>Angemeldet als {email}</p>
            <p className="ruhig klein">
              {s.status === 'synchron' && `Zuletzt abgeglichen um ${new Date(s.info).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr.`}
              {s.status === 'offline' && 'Ohne Netz. Änderungen werden abgeglichen, sobald wieder Netz da ist.'}
              {s.status === 'laeuft' && 'Gleicht gerade ab.'}
              {s.status === 'fehler' && `Abgleich gestört: ${s.info}`}
            </p>
            <div className="reihe" style={{ marginTop: 8 }}>
              <button className="knopf" onClick={() => jetztSynchronisieren()}>Jetzt abgleichen</button>
              <button className="knopf leise gefahr" onClick={() => confirm('Abmelden? Die Daten auf diesem Gerät werden entfernt, auf dem Server bleiben sie.') && abmelden()}>Abmelden</button>
            </div>
          </>
        ) : (
          <p className="ruhig">Diese Version läuft nur auf diesem Gerät, ohne Server.</p>
        )}
      </div>
    </>
  );
}

function Kurzbefehl({ e }: { e: Einstellung }) {
  const [token, setToken] = useState<string | null>(null);
  const endpunkt = `${SUPABASE_URL}/rest/v1/rpc/kurzbefehl_erfassen`;
  const erneuern = async () => {
    const t = tokenErzeugen();
    await speichern('einstellung', { ...e, kurzbefehl_token_hash: await tokenHash(t) });
    setToken(t);
  };
  return (
    <>
      <h2>Siri-Kurzbefehl</h2>
      <div className="karte">
        <p className="ruhig klein">Erfasse Gedanken per Siri in die Inbox. Die Anleitung steht in der README.</p>
        {!MIT_SERVER && <p className="ruhig klein">Braucht die Verbindung zu Supabase.</p>}
        {MIT_SERVER && (
          <>
            <p>{e.kurzbefehl_token_hash ? 'Ein Token ist aktiv.' : 'Noch kein Token.'}</p>
            {token && (
              <Hinweis>
                <p>Dein neues Token. Es wird nur jetzt angezeigt. Trage es im Kurzbefehl ein.</p>
                <code style={{ wordBreak: 'break-all', display: 'block', margin: '6px 0' }}>{token}</code>
                <button className="knopf" onClick={() => navigator.clipboard.writeText(token)}>Token kopieren</button>
              </Hinweis>
            )}
            <details>
              <summary className="ruhig klein">Daten für den Kurzbefehl</summary>
              <p className="klein">Adresse (Methode POST):</p>
              <code className="klein" style={{ wordBreak: 'break-all' }}>{endpunkt}</code>
              <p className="klein">Header <code>apikey</code>:</p>
              <code className="klein" style={{ wordBreak: 'break-all' }}>{SUPABASE_SCHLUESSEL}</code>
              <p className="klein">JSON-Felder: <code>token</code> und <code>text</code>.</p>
              <button className="knopf" onClick={() => navigator.clipboard.writeText(endpunkt)}>Adresse kopieren</button>
            </details>
            <div className="reihe" style={{ marginTop: 8 }}>
              <button className="knopf" onClick={erneuern}>{e.kurzbefehl_token_hash ? 'Token erneuern' : 'Token erzeugen'}</button>
              {e.kurzbefehl_token_hash && (
                <button className="knopf leise gefahr" onClick={() => { void speichern('einstellung', { ...e, kurzbefehl_token_hash: null }); setToken(null); }}>Widerrufen</button>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Ruhezeiten({ e }: { e: Einstellung }) {
  const r = e.ruhezeiten;
  const sichern = (neu: Partial<Einstellung['ruhezeiten']>) => speichern('einstellung', { ...e, ruhezeiten: { ...r, ...neu } });
  return (
    <>
      <h2>Ruhezeiten während der Arbeit</h2>
      <div className="karte">
        <p className="ruhig klein">In dieser Zeit kommen keine Erinnerungen. Gilt für die Automationen aus der README und ab Phase 2 für Web Push.</p>
        <div className="auswahl" role="group" aria-label="Arbeitstage" style={{ marginTop: 8 }}>
          {WOCHENTAG_KURZ.map((k, i) => {
            const an = r.tage.includes(i + 1);
            return <button key={k} type="button" className={an ? 'an' : ''} aria-pressed={an} onClick={() => sichern({ tage: an ? r.tage.filter((t) => t !== i + 1) : [...r.tage, i + 1].sort() })}>{k}</button>;
          })}
        </div>
        <div className="reihe">
          <label className="feld" style={{ flex: 1 }}><span>von</span><input className="eingabe" type="time" value={r.beginn} onChange={(x) => sichern({ beginn: x.target.value })} /></label>
          <label className="feld" style={{ flex: 1 }}><span>bis</span><input className="eingabe" type="time" value={r.ende} onChange={(x) => sichern({ ende: x.target.value })} /></label>
        </div>
      </div>
    </>
  );
}

function Darstellung({ e }: { e: Einstellung }) {
  return (
    <>
      <h2>Darstellung</h2>
      <div className="karte">
        <label className="reihe" style={{ minHeight: 44 }}>
          <input type="checkbox" checked={e.dunkel_automatisch} onChange={(x) => speichern('einstellung', { ...e, dunkel_automatisch: x.target.checked })} style={{ width: 22, height: 22 }} />
          Ab 20:00 Uhr dunkles Design
        </label>
      </div>
    </>
  );
}

function Daten() {
  const [meldung, setMeldung] = useState('');
  const exportStarten = async () => {
    const datei = await exportieren(db(), jetzt());
    const blob = new Blob([JSON.stringify(datei, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kompass-export-${datumBerlin(jetzt())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMeldung('Export erstellt. Bewahre die Datei sicher auf, sie enthält alle deine Daten.');
  };
  const importStarten = async (f: File) => {
    try {
      const datei = exportPruefen(JSON.parse(await f.text()));
      if (!(await istLeer(db())) && !confirm('In diesem Konto sind schon Daten. Zusammenführen? Pro Eintrag gewinnt die jüngere Änderung.')) return;
      const n = await importieren(db(), datei);
      await jetztSynchronisieren();
      setMeldung(`${n} Datensätze importiert.`);
    } catch (e) {
      setMeldung(e instanceof Error ? e.message : 'Die Datei konnte nicht gelesen werden.');
    }
  };
  return (
    <>
      <h2>Export und Import</h2>
      <div className="karte">
        <p className="ruhig klein">Alle Daten als JSON-Datei. Ein Import in ein leeres Konto stellt alles wieder her.</p>
        <div className="reihe" style={{ marginTop: 8 }}>
          <button className="knopf" onClick={exportStarten}>Exportieren</button>
          <label className="knopf">
            Importieren
            <input type="file" accept="application/json,.json" className="versteckt" data-testid="import" onChange={(e) => e.target.files?.[0] && importStarten(e.target.files[0])} />
          </label>
        </div>
        {meldung && <p className="klein" style={{ marginTop: 8 }}>{meldung}</p>}
      </div>
    </>
  );
}
