import { useState } from 'react';
import * as akt from '../data/aktionen';
import type { Aufgabe } from '../data/typen';
import { ampelAus, AMPEL_TEXT } from '../domain/ampel';
import { Auswahl } from '../ui/bausteine';

/** Morgen-Check: Energie oder Erholung, Ampel, dann die 3 vom Vorabend bestätigen oder Minimalplan. */
export function MorgenCheck({ heute, prios }: { heute: string; prios: Aufgabe[] }) {
  const [energie, setEnergie] = useState<number | null>(null);
  const [erholung, setErholung] = useState('');
  const erholungZahl = erholung.trim() === '' ? null : Math.min(100, Math.max(0, Number(erholung)));
  const ampel = ampelAus(energie, energie == null ? erholungZahl : null);

  const bestaetigen = async (minimalplan: boolean) => {
    if (minimalplan) {
      for (const a of prios.filter((x) => (x.prioritaet_rang ?? 0) > 1 && x.status === 'offen')) await akt.inDenBonus(a);
    }
    await akt.morgenCheckSpeichern(heute, energie, energie == null ? erholungZahl : null);
  };

  return (
    <div className="karte" data-testid="morgen-check" style={{ marginBottom: 8 }}>
      <h3>Morgen-Check</h3>
      <p className="ruhig klein">Wie ist deine Energie heute?</p>
      <Auswahl label="Energie von 1 bis 5" optionen={[1, 2, 3, 4, 5].map((e) => ({ wert: e, text: String(e) }))} wert={energie} aendern={(e) => { setEnergie(e); setErholung(''); }} />
      <label className="feld">
        <span>oder Erholung aus Whoop in Prozent</span>
        <input className="eingabe" inputMode="numeric" type="number" min={0} max={100} value={erholung} onChange={(e) => { setErholung(e.target.value); setEnergie(null); }} style={{ maxWidth: 140 }} />
      </label>
      {ampel && ampel !== 'rot' && (
        <>
          <p><span className={`punkt ${ampel}`} /> {AMPEL_TEXT[ampel]}. {prios.length ? 'Deine Prioritäten vom Vorabend stehen.' : 'Für heute sind noch keine Prioritäten festgelegt.'}</p>
          <button className="knopf primaer" onClick={() => bestaetigen(false)}>{prios.length ? 'Bestätigen und loslegen' : 'Weiter'}</button>
        </>
      )}
      {ampel === 'rot' && (
        <>
          <p><span className="punkt rot" /> Rot. Vorschlag für heute: ein Minimalplan.</p>
          <ul className="klein">
            <li>nur eine Priorität{prios[0] ? `: ${prios[0].titel}` : ''}, die anderen in den Bonus</li>
            <li>bei Gewohnheiten nur Minimalversionen</li>
            <li>leichtes Training oder Pause</li>
            <li>früherer Tagesabschluss</li>
          </ul>
          <div className="reihe">
            <button className="knopf primaer" onClick={() => bestaetigen(true)}>Minimalplan übernehmen</button>
            <button className="knopf leise" onClick={() => bestaetigen(false)}>Alle 3 behalten</button>
          </div>
        </>
      )}
    </div>
  );
}
