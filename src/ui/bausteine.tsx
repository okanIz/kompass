import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Aufgabe, Bereich, Projekt } from '../data/typen';
import { SymbolHaken } from './symbole';

export function BereichMarke({ bereich }: { bereich?: Bereich }) {
  if (!bereich) return null;
  return <span className={`marke-bereich f-${bereich.farbe}`}>{bereich.name}</span>;
}

export function bereichDerAufgabe(a: Aufgabe, bereiche: Bereich[], projekte: Projekt[]): Bereich | undefined {
  const id = a.bereich_id ?? projekte.find((p) => p.id === a.projekt_id)?.bereich_id;
  return bereiche.find((b) => b.id === id);
}

export function Haken({ an, beiKlick, label }: { an: boolean; beiKlick: () => void; label: string }) {
  return (
    <button type="button" className={`haken${an ? ' an' : ''}`} onClick={beiKlick} aria-pressed={an} aria-label={label}>
      {an && <SymbolHaken />}
    </button>
  );
}

export function Hinweis({ children }: { children: ReactNode }) {
  return <div className="hinweis" role="status">{children}</div>;
}

export function Blatt({ titel, children, schliessen }: { titel: string; children: ReactNode; schliessen: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const taste = (e: KeyboardEvent) => e.key === 'Escape' && schliessen();
    window.addEventListener('keydown', taste);
    ref.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus();
    return () => window.removeEventListener('keydown', taste);
  }, [schliessen]);
  return (
    <div className="schleier" onClick={(e) => e.target === e.currentTarget && schliessen()}>
      <div className="blatt" role="dialog" aria-modal="true" aria-label={titel} ref={ref}>
        <h3>{titel}</h3>
        {children}
      </div>
    </div>
  );
}

export function Auswahl<T extends string | number>({
  optionen, wert, aendern, label,
}: { optionen: { wert: T; text: string }[]; wert: T | null; aendern: (w: T) => void; label: string }) {
  return (
    <div className="auswahl" role="group" aria-label={label}>
      {optionen.map((o) => (
        <button key={String(o.wert)} type="button" className={o.wert === wert ? 'an' : ''} aria-pressed={o.wert === wert} onClick={() => aendern(o.wert)}>
          {o.text}
        </button>
      ))}
    </div>
  );
}

/** Tippen und langes Drücken (oder Rechtsklick) unterscheiden. */
export function useLangDruck(kurz: () => void, lang: () => void, ms = 500) {
  const timer = useRef<number | null>(null);
  const ausgeloest = useRef(false);
  const [gedrueckt, setGedrueckt] = useState(false);
  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setGedrueckt(false);
  };
  return {
    gedrueckt,
    handler: {
      onPointerDown: () => {
        ausgeloest.current = false;
        setGedrueckt(true);
        timer.current = window.setTimeout(() => {
          ausgeloest.current = true;
          stop();
          lang();
        }, ms);
      },
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onClick: () => {
        if (!ausgeloest.current) kurz();
        ausgeloest.current = false;
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        if (ausgeloest.current) return;
        stop();
        ausgeloest.current = true;
        lang();
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'ContextMenu' || (e.key === 'Enter' && e.shiftKey)) {
          e.preventDefault();
          lang();
        }
      },
    },
  };
}

export function Minuten({ m }: { m: number | null }) {
  if (!m) return null;
  return <span>{m} Minuten</span>;
}
