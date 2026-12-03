// Verbindung zu Supabase: Anmeldung und Synchronisation.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { db } from './db';
import { beiAenderung } from './speicher';
import { synchronisieren, type Fernspeicher, type Zeile } from './sync';
import type { TabellenName } from './typen';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SCHLUESSEL = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Ohne Zugangsdaten läuft Kompass rein lokal, etwa in den End-to-End-Tests. */
export const MIT_SERVER = !!(URL && SCHLUESSEL);
export const SUPABASE_URL = URL ?? '';
export const SUPABASE_SCHLUESSEL = SCHLUESSEL ?? '';

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(URL!, SCHLUESSEL!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'kompass-anmeldung' },
    });
  }
  return client;
}

const SEITE = 1000;

export const supabaseFern: Fernspeicher = {
  async hochladen(tabelle: TabellenName, zeilen: Zeile[]) {
    for (let i = 0; i < zeilen.length; i += 500) {
      const { error } = await supabase().from(tabelle).upsert(zeilen.slice(i, i + 500), { onConflict: 'id' });
      if (error) throw new Error(`${tabelle}: ${error.message}`);
    }
  },
  async holen(tabelle: TabellenName, seit: string | null) {
    const alle: Zeile[] = [];
    let ab = seit;
    for (;;) {
      let q = supabase().from(tabelle).select('*').order('server_geaendert_am', { ascending: true }).limit(SEITE);
      if (ab) q = q.gt('server_geaendert_am', ab);
      const { data, error } = await q;
      if (error) throw new Error(`${tabelle}: ${error.message}`);
      alle.push(...(data as Zeile[]));
      if (!data || data.length < SEITE) break;
      ab = (data[data.length - 1] as Zeile).server_geaendert_am!;
    }
    return alle;
  },
};

/** Adresse der App, für Links in E-Mails von Supabase. */
export const APP_ADRESSE = `${window.location.origin}${import.meta.env.BASE_URL}`;

export type SyncStatus = 'lokal' | 'offline' | 'laeuft' | 'synchron' | 'fehler';

type Hoerer = (s: SyncStatus, info?: string) => void;
const hoerer = new Set<Hoerer>();
let status: SyncStatus = MIT_SERVER ? 'offline' : 'lokal';
let info = '';
let laeuft: Promise<void> | null = null;
let nochmal = false;

function melden(s: SyncStatus, i = '') {
  status = s;
  info = i;
  hoerer.forEach((h) => h(s, i));
}

export function syncStatus() {
  return { status, info };
}

export function aufSyncHoeren(h: Hoerer): () => void {
  hoerer.add(h);
  return () => hoerer.delete(h);
}

/** Einmal abgleichen. Läuft schon ein Abgleich, folgt direkt danach ein weiterer. */
export async function jetztSynchronisieren(): Promise<void> {
  if (!MIT_SERVER) return;
  if (laeuft) {
    nochmal = true;
    return laeuft;
  }
  laeuft = (async () => {
    do {
      nochmal = false;
      if (!navigator.onLine) {
        melden('offline');
        return;
      }
      const { data } = await supabase().auth.getSession();
      if (!data.session) {
        melden('offline', 'nicht angemeldet');
        return;
      }
      melden('laeuft');
      try {
        await synchronisieren(db(), supabaseFern);
        melden('synchron', new Date().toISOString());
      } catch (e) {
        melden(navigator.onLine ? 'fehler' : 'offline', e instanceof Error ? e.message : String(e));
      }
    } while (nochmal);
  })().finally(() => {
    laeuft = null;
  });
  return laeuft;
}

let gestartet = false;
/** Abgleich beim Start, nach jeder Änderung, bei Rückkehr in die App, bei Wiederverbindung und alle 30 Sekunden. */
export function syncStarten() {
  if (!MIT_SERVER || gestartet) return;
  gestartet = true;
  let verzoegerung: number | undefined;
  beiAenderung(() => {
    window.clearTimeout(verzoegerung);
    verzoegerung = window.setTimeout(() => void jetztSynchronisieren(), 800);
  });
  window.addEventListener('online', () => void jetztSynchronisieren());
  window.addEventListener('offline', () => melden('offline'));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void jetztSynchronisieren());
  window.setInterval(() => document.visibilityState === 'visible' && void jetztSynchronisieren(), 30_000);
  void jetztSynchronisieren();
}

export async function abmelden() {
  await supabase().auth.signOut();
  await db().delete();
  window.location.reload();
}
