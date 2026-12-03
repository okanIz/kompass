import { useState } from 'react';
import { anlegen, GesperrtFehler, loeschen, speichern } from '../data/speicher';
import type { Block, BlockArt } from '../data/typen';
import { datumBerlin, datumLang, wochenbeginn, wochenTage, WOCHENTAG_KURZ, WOCHENTAG_NAMEN } from '../domain/kalender';
import { bloeckeFuer, trainingUndLernenGleicherTag, type GeplanterBlock } from '../domain/standardwoche';
import { Blatt, BereichMarke, Hinweis } from '../ui/bausteine';
import { useDaten, useJetzt } from '../ui/daten';
import { BlockBlatt } from './Heute';
import { Sperrhinweis, useSperre } from './Sperrhinweis';

export const ART_TEXT: Record<BlockArt, string> = {
  morgencheck: 'Morgen-Check', training: 'Training', lernen: 'Lernfenster', tagesabschluss: 'Tagesabschluss',
  rueckblick: 'Wochenrückblick', mealprep: 'Meal Prep', sonstiges: 'Sonstiges',
};

export function Standardwoche() {
  const { bloecke, ausnahmen, bereiche } = useDaten();
  const heute = datumBerlin(useJetzt());
  const sperre = useSperre();
  const [bearbeiten, setBearbeiten] = useState<Block | 'neu' | null>(null);
  const [ausnahme, setAusnahme] = useState<{ g: GeplanterBlock; datum: string } | null>(null);
  const konflikt = trainingUndLernenGleicherTag(bloecke);
  return (
    <>
      <div className="kopf">
        <h1>Standardwoche</h1>
        {!sperre.gesperrt && <button className="knopf" onClick={() => setBearbeiten('neu')}>Neuer Block</button>}
      </div>
      <p className="ruhig">Diese Blöcke erscheinen jede Woche automatisch. Ausnahmen für einzelne Tage gehen immer.</p>
      <Sperrhinweis mitNotfall />
      {konflikt.length > 0 && (
        <Hinweis>Training und Lernfenster liegen am selben Abend ({konflikt.map((t) => WOCHENTAG_NAMEN[t - 1]).join(', ')}). Deine Energie lässt am späten Nachmittag nach.</Hinweis>
      )}
      <h2>Vorlage</h2>
      <div className="liste">
        {[...bloecke].sort((a, b) => a.beginn.localeCompare(b.beginn)).map((b) => (
          <div className="zeile" key={b.id}>
            <span className="zeit">{b.beginn}</span>
            <div className="inhalt">
              <div className="titel">{b.titel}</div>
              <div className="unter">
                <span>{b.wochentage.length === 7 ? 'täglich' : b.wochentage.map((t) => WOCHENTAG_KURZ[t - 1]).join(', ')}</span>
                <span>bis {b.ende}</span>
                <BereichMarke bereich={bereiche.find((x) => x.id === b.bereich_id)} />
              </div>
            </div>
            {!sperre.gesperrt && <button className="knopf leise" onClick={() => setBearbeiten(b)}>Bearbeiten</button>}
          </div>
        ))}
      </div>
      <h2>Diese Woche</h2>
      <p className="ruhig klein">Tippe auf einen Block, um ihn für einen Tag zu verschieben oder ausfallen zu lassen.</p>
      <div className="spalten zwei">
        {wochenTage(wochenbeginn(heute)).filter((t) => t >= heute).map((tag) => (
          <div key={tag}>
            <h3 style={{ margin: '8px 0' }}>{datumLang(tag)}</h3>
            <div className="liste">
              {bloeckeFuer(tag, bloecke, ausnahmen).map((g) => (
                <div className="zeile" key={g.block.id}>
                  <span className="zeit">{g.beginn}</span>
                  <div className="inhalt">
                    <button className="textlink" onClick={() => setAusnahme({ g, datum: tag })}>{g.block.titel}</button>
                    {g.verschoben && <div className="unter">verschoben</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {bearbeiten && <BlockVorlageBlatt b={bearbeiten === 'neu' ? undefined : bearbeiten} schliessen={() => setBearbeiten(null)} />}
      {ausnahme && <BlockBlatt g={ausnahme.g} datum={ausnahme.datum} schliessen={() => setAusnahme(null)} />}
    </>
  );
}

function BlockVorlageBlatt({ b, schliessen }: { b?: Block; schliessen: () => void }) {
  const { bereiche } = useDaten();
  const [x, setX] = useState<Block>(b ?? anlegen('block', { titel: '', bereich_id: null, wochentage: [], beginn: '19:00', ende: '20:00', art: 'sonstiges' }));
  const [fehler, setFehler] = useState('');
  const versuch = async (f: () => Promise<void>) => {
    try {
      await f();
      schliessen();
    } catch (e) {
      setFehler(e instanceof GesperrtFehler ? e.message : String(e));
    }
  };
  const tagUmschalten = (t: number) =>
    setX({ ...x, wochentage: x.wochentage.includes(t) ? x.wochentage.filter((y) => y !== t) : [...x.wochentage, t].sort() });
  return (
    <Blatt titel={b ? 'Block bearbeiten' : 'Neuer Block'} schliessen={schliessen}>
      <form onSubmit={(e) => { e.preventDefault(); void versuch(() => speichern('block', x)); }}>
        <label className="feld"><span>Titel</span><input className="eingabe" value={x.titel} onChange={(e) => setX({ ...x, titel: e.target.value })} /></label>
        <label className="feld">
          <span>Art</span>
          <select className="eingabe" value={x.art} onChange={(e) => setX({ ...x, art: e.target.value as BlockArt })}>
            {(Object.keys(ART_TEXT) as BlockArt[]).map((a) => <option key={a} value={a}>{ART_TEXT[a]}</option>)}
          </select>
        </label>
        <label className="feld"><span>Wochentage</span></label>
        <div className="auswahl" role="group" aria-label="Wochentage">
          {WOCHENTAG_KURZ.map((k, i) => (
            <button type="button" key={k} className={x.wochentage.includes(i + 1) ? 'an' : ''} aria-pressed={x.wochentage.includes(i + 1)} onClick={() => tagUmschalten(i + 1)}>{k}</button>
          ))}
        </div>
        <div className="reihe">
          <label className="feld" style={{ flex: 1 }}><span>Beginn</span><input className="eingabe" type="time" value={x.beginn} onChange={(e) => setX({ ...x, beginn: e.target.value })} /></label>
          <label className="feld" style={{ flex: 1 }}><span>Ende</span><input className="eingabe" type="time" value={x.ende} onChange={(e) => setX({ ...x, ende: e.target.value })} /></label>
        </div>
        <label className="feld">
          <span>Bereich</span>
          <select className="eingabe" value={x.bereich_id ?? ''} onChange={(e) => setX({ ...x, bereich_id: e.target.value || null })}>
            <option value="">ohne Bereich</option>
            {bereiche.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
          </select>
        </label>
        {fehler && <div className="hinweis">{fehler}</div>}
        <div className="aktionen">
          {b && <button type="button" className="knopf gefahr" onClick={() => versuch(() => loeschen('block', b))}>Löschen</button>}
          <button type="button" className="knopf leise" onClick={schliessen}>Abbrechen</button>
          <button type="submit" className="knopf primaer" disabled={!x.titel.trim() || x.wochentage.length === 0}>Speichern</button>
        </div>
      </form>
    </Blatt>
  );
}

