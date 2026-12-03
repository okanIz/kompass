import { useState } from 'react';
import * as akt from '../data/aktionen';
import type { Gewohnheit } from '../data/typen';
import { wochenstand } from '../domain/gewohnheiten';
import { plusTage } from '../domain/kalender';
import { Blatt, useLangDruck } from '../ui/bausteine';
import { useDaten } from '../ui/daten';

/** Eine Gewohnheit: Tippen trägt ein, langes Drücken wählt Minimalversion oder Pausentag. */
export function GewohnheitKarte({ g, heute, wochenbeginn }: { g: Gewohnheit; heute: string; wochenbeginn: string }) {
  const { eintraege } = useDaten();
  const [menue, setMenue] = useState(false);
  const s = wochenstand(g, eintraege, wochenbeginn);
  const { handler } = useLangDruck(() => akt.gewohnheitEintragen(g, 'voll', heute), () => setMenue(true));
  const woche = eintraege
    .filter((e) => e.gewohnheit_id === g.id && e.datum >= wochenbeginn && e.datum <= plusTage(wochenbeginn, 6))
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.erstellt_am.localeCompare(b.erstellt_am));
  const erfuellt = woche.filter((e) => e.art !== 'pause');
  const kaesten = Math.max(s.ziel, erfuellt.length);
  return (
    <>
      <button
        type="button"
        className="gewohnheit"
        {...handler}
        aria-label={`${g.titel}: ${s.erfuellt} von ${s.ziel}. Tippen trägt ein, lange drücken für Minimalversion oder Pausentag.`}
      >
        <div className="name">{g.titel}</div>
        <div className="kaestchen" aria-hidden="true">
          {Array.from({ length: kaesten }, (_, i) => {
            const e = erfuellt[i];
            const klasse = e ? (i >= s.ziel && g.obergrenze != null && i >= g.obergrenze ? 'extra' : e.art) : '';
            return <span key={i} className={klasse} />;
          })}
          {Array.from({ length: s.pausentage }, (_, i) => <span key={`p${i}`} className="pause" />)}
        </div>
        <div className="ruhig klein">
          {s.erfuellt} von {s.ziel}
          {s.minimal > 0 && ` · ${s.minimal} minimal`}
          {s.pausentage > 0 && ` · ${s.pausentage} Pause`}
        </div>
      </button>
      {menue && (
        <Blatt titel={g.titel} schliessen={() => setMenue(false)}>
          <div className="knopfgitter">
            <button className="knopf" onClick={async () => { await akt.gewohnheitEintragen(g, 'minimal', heute); setMenue(false); }}>
              Minimalversion<small>{g.minimalversion || 'zählt mit'}</small>
            </button>
            <button className="knopf" onClick={async () => { await akt.gewohnheitEintragen(g, 'pause', heute); setMenue(false); }}>
              Pausentag<small>Krankheit oder Urlaub</small>
            </button>
            <button className="knopf" onClick={async () => { await akt.gewohnheitEintragen(g, 'voll', heute); setMenue(false); }}>
              Voll eintragen<small>wie Tippen</small>
            </button>
            <button className="knopf" disabled={woche.length === 0} onClick={async () => { await akt.letztenEintragEntfernen(g, wochenbeginn, plusTage(wochenbeginn, 6)); setMenue(false); }}>
              Letzten Eintrag entfernen<small>diese Woche</small>
            </button>
          </div>
          {g.ausloeser && <p className="ruhig klein" style={{ marginTop: 12 }}>Auslöser: {g.ausloeser}</p>}
        </Blatt>
      )}
    </>
  );
}
