import { speichern, anlegen } from '../data/speicher';
import { jetzt } from '../data/uhr';
import { datumLang, datumBerlin } from '../domain/kalender';
import { notfallAnfordern, sperrStatus, type SperrStatus } from '../domain/sperre';
import { SymbolSchloss } from '../ui/symbole';
import { useDaten, useJetzt } from '../ui/daten';

export function useSperre(): SperrStatus {
  const { etappen, einstellung, sperre } = useDaten();
  return sperrStatus(useJetzt(), etappen, einstellung, sperre);
}

function zeitText(iso: string) {
  const d = new Date(iso);
  return `${datumLang(datumBerlin(d))}, ${d.toLocaleTimeString('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' })} Uhr`;
}

/** Zeigt, ob die Struktur gerade geändert werden darf. */
export function Sperrhinweis({ mitNotfall = false }: { mitNotfall?: boolean }) {
  const s = useSperre();
  const { sperre } = useDaten();
  if (!s.gesperrt) {
    if (s.grund === 'einrichtung') return null;
    const text = s.grund === 'notfall' ? 'Notfall-Entsperrung aktiv' : 'Quartalsfenster offen';
    return <div className="hinweis">{text}{s.bis ? ` bis ${s.bis.length > 10 ? zeitText(s.bis) : datumLang(s.bis)}` : ''}. Danach greift die Umbausperre.</div>;
  }
  return (
    <div className="hinweis" data-testid="umbausperre">
      <div className="reihe"><SymbolSchloss /> <strong>Umbausperre</strong></div>
      <p>Bereiche, Ziele, Gewohnheiten und Standardwoche ändern sich nur im Quartalsfenster{s.naechstesFenster ? `, das nächste beginnt am ${datumLang(s.naechstesFenster)}` : ''}. Benutze das System, statt es umzubauen.</p>
      {s.notfallAb && <p>Notfall-Entsperrung angefordert. Sie greift ab {zeitText(s.notfallAb)}.</p>}
      {mitNotfall && !s.notfallAb && (
        <button
          className="knopf"
          style={{ marginTop: 8 }}
          onClick={async () => {
            const n = notfallAnfordern(jetzt());
            await speichern('sperre', sperre ? { ...sperre, ...n } : anlegen('sperre', n));
          }}
        >
          Notfall-Entsperrung anfordern (wirkt nach 24 Stunden)
        </button>
      )}
    </div>
  );
}
