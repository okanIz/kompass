import { useEffect, useState } from 'react';
import { datensatz, speichern } from '../data/speicher';
import { jetzt } from '../data/uhr';
import { datumBerlin, datumLang, naechsterMontag, plusTage, WOCHENTAG_KURZ, WOCHENTAG_NAMEN } from '../domain/kalender';
import { BEREICHE, fehlendeAngaben, startdaten, startdatensaetze, trainingsAusloeser, type Einrichtungsdaten } from '../domain/startdaten';
import { trainingUndLernenGleicherTag } from '../domain/standardwoche';
import { BereichMarke, Hinweis } from '../ui/bausteine';
import { useDaten, useJetzt } from '../ui/daten';

const SCHRITTE = ['Zielbild', 'Bereiche und Ziele', 'Gewohnheiten', 'Standardwoche', 'Projekte', 'Fertig'];
const SPEICHER = 'kompass-einrichtung';

function Feld({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="feld"><span>{label}</span>{children}</label>;
}

function Tage({ wert, aendern, label }: { wert: number[]; aendern: (t: number[]) => void; label: string }) {
  return (
    <div className="auswahl" role="group" aria-label={label}>
      {WOCHENTAG_KURZ.map((k, i) => {
        const an = wert.includes(i + 1);
        return (
          <button key={k} type="button" className={an ? 'an' : ''} aria-pressed={an} aria-label={`${label} ${WOCHENTAG_NAMEN[i]}`}
            onClick={() => aendern(an ? wert.filter((t) => t !== i + 1) : [...wert, i + 1].sort())}>{k}</button>
        );
      })}
    </div>
  );
}

/** Einrichtungsassistent: einmal festlegen, vorbefüllt mit den Startdaten. Danach greift die Umbausperre. */
export function Einrichtung() {
  const { einstellung } = useDaten();
  const heute = datumBerlin(useJetzt());
  const [d, setD] = useState<Einrichtungsdaten>(() => {
    try {
      return { ...startdaten(), ...JSON.parse(localStorage.getItem(SPEICHER) ?? '{}') };
    } catch {
      return startdaten();
    }
  });
  const [schritt, setSchritt] = useState(0);
  const [zeigeFehler, setZeigeFehler] = useState(false);
  const [laeuft, setLaeuft] = useState(false);
  useEffect(() => localStorage.setItem(SPEICHER, JSON.stringify(d)), [d]);
  const fehler = schritt < 5 ? fehlendeAngaben(d, schritt) : [];
  const setze = <K extends keyof Einrichtungsdaten>(k: K, v: Einrichtungsdaten[K]) => setD({ ...d, [k]: v });
  const montag = naechsterMontag(heute);

  const abschliessen = async () => {
    setLaeuft(true);
    // Reihenfolge der Eingabe erhalten: jeder Datensatz eine Millisekunde später angelegt
    const start = jetzt().getTime();
    let n = 0;
    const neu = <T,>(x: object): T => {
      const t = new Date(start + n++).toISOString();
      return { ...datensatz<T>(x), erstellt_am: t, aktualisiert_am: t };
    };
    const r = startdatensaetze(d, heute, jetzt().toISOString(), neu, einstellung);
    await speichern('zielbild', r.zielbild);
    await speichern('bereich', r.bereiche);
    await speichern('etappe', r.etappen);
    await speichern('ziel', r.ziele);
    await speichern('gewohnheit', r.gewohnheiten);
    await speichern('block', r.bloecke);
    await speichern('projekt', r.projekte);
    await speichern('aufgabe', r.aufgaben);
    await speichern('einstellung', r.einstellung);
    localStorage.removeItem(SPEICHER);
    window.location.hash = '/';
  };

  const weiter = () => {
    if (fehler.length) return setZeigeFehler(true);
    setZeigeFehler(false);
    setSchritt(schritt + 1);
    window.scrollTo(0, 0);
  };

  const konflikt = trainingUndLernenGleicherTag([
    { wochentage: d.trainingTage, art: 'training', geloescht_am: null },
    { wochentage: d.lernTage, art: 'lernen', geloescht_am: null },
  ] as never);

  return (
    <div style={{ maxWidth: 760 }}>
      <div className="datum ruhig">Einrichtung · Schritt {schritt + 1} von {SCHRITTE.length}</div>
      <h1>{SCHRITTE[schritt]}</h1>
      <div className="schritte" aria-hidden="true">{SCHRITTE.map((s, i) => <span key={s} className={i <= schritt ? 'fertig' : ''} />)}</div>

      {schritt === 0 && (
        <>
          <p className="ruhig">Du legst das einmal fest. Danach entscheidet die App vor, und du bestätigst nur noch.</p>
          <Feld label="Zielbild"><textarea className="eingabe" value={d.zielbild} onChange={(e) => setze('zielbild', e.target.value)} /></Feld>
          <Feld label="Zieldatum"><input className="eingabe" type="date" value={d.zieldatum} onChange={(e) => setze('zieldatum', e.target.value)} /></Feld>
        </>
      )}

      {schritt === 1 && (
        <>
          <p className="ruhig">Ziele für Etappe 1, also die 13 Wochen ab {datumLang(montag)}. Jedes Ziel hat einen Zielwert.</p>
          <div className="karte">
            <BereichMarke bereich={{ name: BEREICHE[0].name, farbe: 'blau' } as never} />
            <Feld label="Ziel"><input className="eingabe" value={d.beruf.titel} placeholder="zum Beispiel Weiterbildung abgeschlossen" onChange={(e) => setze('beruf', { ...d.beruf, titel: e.target.value })} /></Feld>
            <div className="reihe">
              <Feld label="Zielwert"><input className="eingabe" inputMode="decimal" value={d.beruf.zielwert} onChange={(e) => setze('beruf', { ...d.beruf, zielwert: e.target.value })} /></Feld>
              <Feld label="Einheit"><input className="eingabe" value={d.beruf.einheit} placeholder="zum Beispiel Module" onChange={(e) => setze('beruf', { ...d.beruf, einheit: e.target.value })} /></Feld>
            </div>
          </div>
          <div className="karte">
            <BereichMarke bereich={{ name: BEREICHE[1].name, farbe: 'orange' } as never} />
            <div className="reihe">
              <Feld label="Trainings pro Woche, mindestens"><input className="eingabe" inputMode="numeric" value={d.sport.trainings} onChange={(e) => setze('sport', { ...d.sport, trainings: e.target.value })} /></Feld>
              <Feld label="Zielgewicht in Kilogramm"><input className="eingabe" inputMode="decimal" value={d.sport.zielgewicht} onChange={(e) => setze('sport', { ...d.sport, zielgewicht: e.target.value })} /></Feld>
              <Feld label="Startgewicht (optional)"><input className="eingabe" inputMode="decimal" value={d.sport.startgewicht} onChange={(e) => setze('sport', { ...d.sport, startgewicht: e.target.value })} /></Feld>
            </div>
          </div>
          <div className="karte">
            <BereichMarke bereich={{ name: BEREICHE[2].name, farbe: 'petrol' } as never} />
            <div className="reihe">
              <Feld label="Bücher pro Monat"><input className="eingabe" inputMode="numeric" value={d.lesen.buecher} onChange={(e) => setze('lesen', { ...d.lesen, buecher: e.target.value })} /></Feld>
              <Feld label="Lernzeit in Minuten pro Woche"><input className="eingabe" inputMode="numeric" value={d.lesen.lernminuten} onChange={(e) => setze('lesen', { ...d.lesen, lernminuten: e.target.value })} /></Feld>
            </div>
          </div>
          <div className="karte">
            <BereichMarke bereich={{ name: BEREICHE[3].name, farbe: 'violett' } as never} />
            <Feld label="Treffen pro Woche"><input className="eingabe" inputMode="numeric" value={d.sozial.treffen} onChange={(e) => setze('sozial', { ...d.sozial, treffen: e.target.value })} /></Feld>
          </div>
          <div className="karte">
            <BereichMarke bereich={{ name: BEREICHE[4].name, farbe: 'grau' } as never} />
            <p className="ruhig klein">Alltag, ohne Ziel: Wohnung, Haushalt, Verwaltung.</p>
          </div>
        </>
      )}

      {schritt === 2 && (
        <>
          <p className="ruhig">Wochenziele mit Untergrenze und Obergrenze. Die Minimalversion zählt mit.</p>
          {d.gewohnheiten.map((g, i) => {
            const aendern = (x: Partial<typeof g>) => setze('gewohnheiten', d.gewohnheiten.map((y, j) => (j === i ? { ...y, ...x } : y)));
            return (
              <div className="karte" key={i}>
                <Feld label="Gewohnheit"><input className="eingabe" value={g.titel} onChange={(e) => aendern({ titel: e.target.value })} /></Feld>
                <div className="reihe">
                  <Feld label="Wochenziel"><input className="eingabe" inputMode="numeric" aria-label={`Wochenziel ${g.titel}`} value={g.wochenziel} onChange={(e) => aendern({ wochenziel: e.target.value })} style={{ maxWidth: 110 }} /></Feld>
                  <Feld label="Obergrenze"><input className="eingabe" inputMode="numeric" value={g.obergrenze} placeholder="keine" onChange={(e) => aendern({ obergrenze: e.target.value })} style={{ maxWidth: 110 }} /></Feld>
                  <Feld label="Minimalversion"><input className="eingabe" value={g.minimalversion} onChange={(e) => aendern({ minimalversion: e.target.value })} /></Feld>
                </div>
                {g.ausTraining ? (
                  <p className="ruhig klein">Auslöser: deine Trainingsabende aus der Standardwoche{trainingsAusloeser(d) ? ` (${trainingsAusloeser(d)})` : ''}.</p>
                ) : (
                  <Feld label="Wenn-dann-Auslöser"><input className="eingabe" value={g.ausloeser} onChange={(e) => aendern({ ausloeser: e.target.value })} /></Feld>
                )}
              </div>
            );
          })}
        </>
      )}

      {schritt === 3 && (
        <>
          <p className="ruhig">Diese Blöcke erscheinen jede Woche automatisch.</p>
          <div className="karte">
            <h3>Täglich</h3>
            <div className="reihe">
              <Feld label="Morgen-Check"><input className="eingabe" type="time" value={d.morgencheck} onChange={(e) => setze('morgencheck', e.target.value)} /></Feld>
              <Feld label="Tagesabschluss, danach Lesen"><input className="eingabe" type="time" value={d.abschluss} onChange={(e) => setze('abschluss', e.target.value)} /></Feld>
            </div>
          </div>
          <div className="karte">
            <h3>Kraft oder Boxen</h3>
            <p className="ruhig klein">2 bis 3 Abende.</p>
            <Tage label="Training" wert={d.trainingTage} aendern={(t) => setze('trainingTage', t)} />
            <div className="reihe">
              <Feld label="Beginn"><input className="eingabe" type="time" value={d.trainingBeginn} onChange={(e) => setze('trainingBeginn', e.target.value)} /></Feld>
              <Feld label="Ende"><input className="eingabe" type="time" value={d.trainingEnde} onChange={(e) => setze('trainingEnde', e.target.value)} /></Feld>
            </div>
          </div>
          <div className="karte">
            <h3>Lernfenster</h3>
            <p className="ruhig klein">Vorschlag: 3 Abende.</p>
            <Tage label="Lernfenster" wert={d.lernTage} aendern={(t) => setze('lernTage', t)} />
            <div className="reihe">
              <Feld label="Beginn"><input className="eingabe" type="time" value={d.lernBeginn} onChange={(e) => setze('lernBeginn', e.target.value)} /></Feld>
              <Feld label="Ende"><input className="eingabe" type="time" value={d.lernEnde} onChange={(e) => setze('lernEnde', e.target.value)} /></Feld>
            </div>
          </div>
          {konflikt.length > 0 && (
            <Hinweis>Training und Lernfenster liegen am selben Abend ({konflikt.map((t) => WOCHENTAG_NAMEN[t - 1]).join(', ')}). Deine Energie lässt am späten Nachmittag nach. Besser getrennte Abende.</Hinweis>
          )}
          <div className="karte">
            <h3>Sonntag</h3>
            <div className="reihe">
              <Feld label="Meal Prep"><input className="eingabe" type="time" value={d.mealprep} onChange={(e) => setze('mealprep', e.target.value)} /></Feld>
              <Feld label="Wochenrückblick (20 Minuten)"><input className="eingabe" type="time" value={d.rueckblick} onChange={(e) => setze('rueckblick', e.target.value)} /></Feld>
            </div>
          </div>
          <div className="karte">
            <h3>Ruhezeit während der Arbeit</h3>
            <p className="ruhig klein">Keine Erinnerungen in dieser Zeit.</p>
            <Tage label="Arbeitstage" wert={d.ruheTage} aendern={(t) => setze('ruheTage', t)} />
            <div className="reihe">
              <Feld label="von"><input className="eingabe" type="time" value={d.ruheBeginn} onChange={(e) => setze('ruheBeginn', e.target.value)} /></Feld>
              <Feld label="bis"><input className="eingabe" type="time" value={d.ruheEnde} onChange={(e) => setze('ruheEnde', e.target.value)} /></Feld>
            </div>
          </div>
        </>
      )}

      {schritt === 4 && (
        <>
          <p className="ruhig">Prüfe, was schon erledigt ist. Jedes aktive Projekt braucht genau einen nächsten Schritt.</p>
          {d.projekte.map((p, i) => {
            const aendern = (x: Partial<typeof p>) => setze('projekte', d.projekte.map((y, j) => (j === i ? { ...y, ...x } : y)));
            return (
              <div className="karte" key={i}>
                <label className="reihe" style={{ minHeight: 44 }}>
                  <input type="checkbox" checked={p.uebernehmen} onChange={(e) => aendern({ uebernehmen: e.target.checked })} style={{ width: 22, height: 22 }} />
                  <strong>{p.titel}</strong>
                </label>
                {p.uebernehmen && (
                  <>
                    <Feld label="Nächster Schritt"><input className="eingabe" aria-label={`Nächster Schritt ${p.titel}`} value={p.naechsterSchritt} onChange={(e) => aendern({ naechsterSchritt: e.target.value })} /></Feld>
                    <p className="ruhig klein">Für die Später-Liste, Erledigtes abwählen:</p>
                    {p.spaeter.map((s, j) => (
                      <label className="reihe" key={j} style={{ minHeight: 40 }}>
                        <input type="checkbox" checked={s.an} style={{ width: 20, height: 20 }} onChange={(e) => aendern({ spaeter: p.spaeter.map((x, k) => (k === j ? { ...x, an: e.target.checked } : x)) })} />
                        {s.titel}
                      </label>
                    ))}
                  </>
                )}
              </div>
            );
          })}
        </>
      )}

      {schritt === 5 && (
        <div className="karte">
          <p>Etappe 1 beginnt am {datumLang(montag)} und dauert 13 Wochen.</p>
          <p>Bis {datumLang(plusTage(montag, 6))} ist das Quartalsfenster offen. Danach greift die Umbausperre: Bereiche, Ziele, Gewohnheiten und Standardwoche bleiben bis zur nächsten Etappe, wie sie sind.</p>
          <p className="ruhig" style={{ marginTop: 8 }}>Ab jetzt zählt die Nutzung, nicht das Feintuning.</p>
        </div>
      )}

      {zeigeFehler && fehler.length > 0 && <Hinweis>Es fehlt noch: {fehler.join(', ')}.</Hinweis>}

      <div className="fuss">
        <button className="knopf leise" disabled={schritt === 0} onClick={() => setSchritt(schritt - 1)}>Zurück</button>
        {schritt < 5 ? (
          <button className="knopf primaer" onClick={weiter}>Weiter</button>
        ) : (
          <button className="knopf primaer" disabled={laeuft} onClick={abschliessen}>Einrichtung abschließen</button>
        )}
      </div>
    </div>
  );
}
