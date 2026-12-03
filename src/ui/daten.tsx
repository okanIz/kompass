import { liveQuery } from 'dexie';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { db } from '../data/db';
import type {
  Aufgabe, Bereich, Block, BlockAusnahme, Einstellung, Etappe, Gewohnheit, Gewohnheitseintrag, Projekt, Sperre, Tag, Wochenrueckblick, Ziel, Zielbild,
} from '../data/typen';
import { jetzt } from '../data/uhr';

export interface Daten {
  geladen: boolean;
  zielbild?: Zielbild;
  bereiche: Bereich[];
  etappen: Etappe[];
  ziele: Ziel[];
  projekte: Projekt[];
  aufgaben: Aufgabe[];
  gewohnheiten: Gewohnheit[];
  eintraege: Gewohnheitseintrag[];
  bloecke: Block[];
  ausnahmen: BlockAusnahme[];
  tage: Tag[];
  rueckblicke: Wochenrueckblick[];
  sperre?: Sperre;
  einstellung?: Einstellung;
}

const LEER: Daten = {
  geladen: false, bereiche: [], etappen: [], ziele: [], projekte: [], aufgaben: [], gewohnheiten: [], eintraege: [],
  bloecke: [], ausnahmen: [], tage: [], rueckblicke: [],
};

const lebt = <T extends { geloescht_am: string | null }>(l: T[]) => l.filter((x) => !x.geloescht_am);

async function ladeAlles(): Promise<Daten> {
  const d = db();
  const [zb, bereiche, etappen, ziele, projekte, aufgaben, gewohnheiten, eintraege, bloecke, ausnahmen, tage, rueckblicke, sperren, einstellungen] =
    await Promise.all([
      d.zielbild.toArray(), d.bereich.toArray(), d.etappe.toArray(), d.ziel.toArray(), d.projekt.toArray(), d.aufgabe.toArray(),
      d.gewohnheit.toArray(), d.gewohnheitseintrag.toArray(), d.block.toArray(), d.block_ausnahme.toArray(), d.tag.toArray(),
      d.wochenrueckblick.toArray(), d.sperre.toArray(), d.einstellung.toArray(),
    ]);
  const neuste = <T extends { aktualisiert_am: string; geloescht_am: string | null }>(l: T[]) =>
    lebt(l).sort((a, b) => b.aktualisiert_am.localeCompare(a.aktualisiert_am))[0];
  return {
    geladen: true,
    zielbild: neuste(zb),
    bereiche: lebt(bereiche).sort((a, b) => a.reihenfolge - b.reihenfolge),
    etappen: lebt(etappen).sort((a, b) => a.nummer - b.nummer),
    ziele: lebt(ziele),
    projekte: lebt(projekte).sort((a, b) => a.erstellt_am.localeCompare(b.erstellt_am)),
    aufgaben: lebt(aufgaben).sort((a, b) => a.erstellt_am.localeCompare(b.erstellt_am)),
    gewohnheiten: lebt(gewohnheiten).sort(
      (a, b) =>
        (bereiche.find((x) => x.id === a.bereich_id)?.reihenfolge ?? 9) - (bereiche.find((x) => x.id === b.bereich_id)?.reihenfolge ?? 9) ||
        a.erstellt_am.localeCompare(b.erstellt_am),
    ),
    eintraege: lebt(eintraege),
    bloecke: lebt(bloecke),
    ausnahmen: lebt(ausnahmen),
    tage: lebt(tage),
    rueckblicke: lebt(rueckblicke),
    sperre: neuste(sperren),
    einstellung: neuste(einstellungen),
  };
}

const DatenKontext = createContext<Daten>(LEER);
const JetztKontext = createContext<Date>(new Date());

export function DatenAnbieter({ children }: { children: ReactNode }) {
  const [daten, setDaten] = useState<Daten>(LEER);
  const [zeit, setZeit] = useState(() => jetzt());
  useEffect(() => {
    const sub = liveQuery(ladeAlles).subscribe({ next: setDaten, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
  }, []);
  useEffect(() => {
    const t = setInterval(() => setZeit(jetzt()), 15_000);
    const sichtbar = () => setZeit(jetzt());
    document.addEventListener('visibilitychange', sichtbar);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', sichtbar);
    };
  }, []);
  return (
    <JetztKontext.Provider value={zeit}>
      <DatenKontext.Provider value={daten}>{children}</DatenKontext.Provider>
    </JetztKontext.Provider>
  );
}

export const useDaten = () => useContext(DatenKontext);
/** Aktuelle Zeit, aktualisiert alle 15 Sekunden. */
export const useJetzt = () => useContext(JetztKontext);
