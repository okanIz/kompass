// Einfaches Routing über den Hash, damit GitHub Pages jede Ansicht ausliefern kann.
import { useEffect, useState } from 'react';

export function aktuellerWeg(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h.split('?')[0] : '/';
}

export function useWeg(): string {
  const [weg, setWeg] = useState(aktuellerWeg);
  useEffect(() => {
    const f = () => {
      setWeg(aktuellerWeg());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return weg;
}

export function gehe(weg: string) {
  window.location.hash = weg;
}
