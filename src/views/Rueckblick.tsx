import { datumBerlin, wochentag } from '../domain/kalender';
import { erfolgsliste } from '../domain/wochenrueckblick';
import { useDaten, useJetzt } from '../ui/daten';
import { rueckblickDerWoche } from './Wochenrueckblick';

export function Rueckblick() {
  const { rueckblicke, bereiche } = useDaten();
  const heute = datumBerlin(useJetzt());
  const diese = rueckblickDerWoche(rueckblicke, heute);
  const erfolge = erfolgsliste(rueckblicke);
  const vergangene = rueckblicke.filter((r) => r.abgeschlossen_am).sort((a, b) => b.jahr - a.jahr || b.kalenderwoche - a.kalenderwoche);
  const letzter = vergangene[0];
  return (
    <>
      <h1>Rückblick</h1>
      <div className="spalten zwei" style={{ marginTop: 12 }}>
        <div>
          <div className="karte">
            {diese?.abgeschlossen_am ? (
              <p>Der Wochenrückblick dieser Woche ist abgeschlossen, in {diese.dauer_minuten} Minuten.</p>
            ) : (
              <>
                <h3>Wochenrückblick</h3>
                <p className="ruhig">Sonntag, höchstens 20 Minuten. Danach stehen Fokus und Montag fest.</p>
                <a className={`knopf ${wochentag(heute) === 7 ? 'primaer' : ''}`} href="#/rueckblick/woche" style={{ marginTop: 8 }}>
                  {diese ? 'Wochenrückblick fortsetzen' : 'Wochenrückblick starten'}
                </a>
              </>
            )}
          </div>
          {letzter && (
            <>
              <h2>Fokus aus KW {letzter.kalenderwoche}</h2>
              <div className="liste">
                {bereiche.filter((b) => letzter.fokus_je_bereich[b.id]).map((b) => (
                  <div className="zeile" key={b.id}><div className="inhalt"><div className="unter">{b.name}</div><div className="titel">{letzter.fokus_je_bereich[b.id]}</div></div></div>
                ))}
              </div>
            </>
          )}
          <h2>Vergangene Wochen</h2>
          <div className="liste">
            {vergangene.length === 0 && <div className="leer">Noch keine.</div>}
            {vergangene.map((r) => (
              <details key={r.id} className="zeile" style={{ display: 'block' }}>
                <summary>KW {r.kalenderwoche} / {r.jahr} · {r.dauer_minuten} Minuten</summary>
                {r.lief_gut && <p><span className="ruhig">Lief gut:</span> {r.lief_gut}</p>}
                {r.blockiert && <p><span className="ruhig">Blockiert:</span> {r.blockiert}</p>}
              </details>
            ))}
          </div>
        </div>
        <div>
          <h2 style={{ marginTop: 0 }}>Erfolgsliste für Karrieregespräche</h2>
          <div className="liste" data-testid="erfolgsliste">
            {erfolge.length === 0 && <div className="leer">Erfolge aus den Wochenrückblicken erscheinen hier.</div>}
            {erfolge.map((e, i) => (
              <div className="zeile" key={i}><span className="zeit">KW {e.kalenderwoche}</span><div className="inhalt">{e.text}</div></div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
