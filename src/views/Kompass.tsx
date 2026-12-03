import { datumBerlin, datumLang, datumMitJahr, tageZwischen } from '../domain/kalender';
import { etappeFuer } from '../domain/sperre';
import { BereichMarke } from '../ui/bausteine';
import { useDaten, useJetzt } from '../ui/daten';
import { Sperrhinweis } from './Sperrhinweis';

/** Phase 1: Zielbild, Bereiche und Ziele zum Nachlesen. Fortschritt und Etappen-Ansicht folgen in Phase 2. */
export function Kompass() {
  const { zielbild, bereiche, ziele, etappen, rueckblicke } = useDaten();
  const heute = datumBerlin(useJetzt());
  const etappe = etappeFuer(heute, etappen) ?? etappen[0];
  const woche = etappe && heute >= etappe.beginn ? Math.floor(tageZwischen(etappe.beginn, heute) / 7) + 1 : null;
  const fokus = rueckblicke.filter((r) => r.abgeschlossen_am).sort((a, b) => b.jahr - a.jahr || b.kalenderwoche - a.kalenderwoche)[0];
  return (
    <>
      <h1>Kompass</h1>
      <div className="zielbild" style={{ marginTop: 12 }}>
        <div className="ruhig klein">Zielbild {zielbild?.zieldatum ? datumMitJahr(zielbild.zieldatum) : ''}</div>
        <p style={{ fontSize: '1.15rem', marginTop: 6 }}>{zielbild?.text}</p>
      </div>
      {etappe && (
        <p className="ruhig" style={{ marginTop: 12 }}>
          Etappe {etappe.nummer}: {datumLang(etappe.beginn)} bis {datumLang(etappe.ende)}
          {woche ? ` · Woche ${woche} von 13` : ` · beginnt am ${datumLang(etappe.beginn)}`}
        </p>
      )}
      <Sperrhinweis />
      <div className="spalten zwei" style={{ marginTop: 8 }}>
        {bereiche.map((b) => {
          const zs = ziele.filter((z) => z.bereich_id === b.id && (!etappe || z.etappe_id === etappe.id));
          return (
            <div className="karte" key={b.id}>
              <BereichMarke bereich={b} />
              {b.art === 'alltag' && <p className="ruhig klein">Alltag, ohne Ziel.</p>}
              {zs.map((z) => (
                <p key={z.id}>
                  {z.titel}: <strong>{z.zielwert} {z.einheit}</strong>
                  {z.link && <> · <a href={z.link}>Notiz</a></>}
                </p>
              ))}
              {fokus?.fokus_je_bereich[b.id] && <p className="ruhig klein">Fokus diese Woche: {fokus.fokus_je_bereich[b.id]}</p>}
            </div>
          );
        })}
      </div>
      <div className="reihe" style={{ marginTop: 16 }}>
        <a className="knopf" href="#/projekte">Projekte</a>
        <a className="knopf" href="#/gewohnheiten">Gewohnheiten</a>
        <a className="knopf" href="#/standardwoche">Standardwoche</a>
        <a className="knopf leise" href="#/einstellungen">Einstellungen</a>
      </div>
    </>
  );
}
