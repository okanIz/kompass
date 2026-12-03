import { useState } from 'react';
import { APP_ADRESSE, supabase } from '../data/fern';

/** Anmeldung mit E-Mail und Passwort, einmal pro Gerät. Danach bleibt das Gerät angemeldet. */
export function Anmeldung() {
  const [email, setEmail] = useState(() => localStorage.getItem('kompass-email') ?? '');
  const [passwort, setPasswort] = useState('');
  const [neu, setNeu] = useState(false);
  const [meldung, setMeldung] = useState('');
  const [laeuft, setLaeuft] = useState(false);

  const absenden = async () => {
    setLaeuft(true);
    setMeldung('');
    localStorage.setItem('kompass-email', email.trim());
    const zugang = { email: email.trim(), password: passwort };
    if (neu) {
      const { data, error } = await supabase().auth.signUp({ ...zugang, options: { emailRedirectTo: APP_ADRESSE } });
      setLaeuft(false);
      if (error) return setMeldung(fehlerText(error.message));
      if (!data.session) {
        setNeu(false);
        setMeldung('Konto angelegt. Bestätige einmal den Link in der E-Mail, egal auf welchem Gerät. Danach meldest du dich hier mit deinem Passwort an.');
      }
      return;
    }
    const { error } = await supabase().auth.signInWithPassword(zugang);
    setLaeuft(false);
    if (error) setMeldung(fehlerText(error.message));
  };

  const vergessen = async () => {
    if (!email.includes('@')) return setMeldung('Trage zuerst deine E-Mail-Adresse ein.');
    setLaeuft(true);
    localStorage.setItem('kompass-email', email.trim());
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: APP_ADRESSE });
    setLaeuft(false);
    setMeldung(error ? fehlerText(error.message) : 'Wir haben dir einen Link geschickt. Öffne ihn, egal auf welchem Gerät, und setze dort dein Passwort. Schau auch im Spam-Ordner nach.');
  };

  return (
    <main className="haupt" style={{ maxWidth: 440, paddingTop: '12vh' }}>
      <h1>Kompass</h1>
      <p className="ruhig">Melde dich einmal pro Gerät an. Danach bleibst du angemeldet.</p>
      <form onSubmit={(e) => { e.preventDefault(); void absenden(); }}>
        <label className="feld"><span>E-Mail-Adresse</span><input className="eingabe" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="feld">
          <span>{neu ? 'Neues Passwort, mindestens 10 Zeichen' : 'Passwort'}</span>
          <input className="eingabe" type="password" autoComplete={neu ? 'new-password' : 'current-password'} required minLength={neu ? 10 : 1} value={passwort} onChange={(e) => setPasswort(e.target.value)} />
        </label>
        <button className="knopf primaer breit" disabled={laeuft || !email.includes('@') || !passwort}>{neu ? 'Konto anlegen' : 'Anmelden'}</button>
        <button type="button" className="knopf leise breit" onClick={() => { setNeu(!neu); setMeldung(''); }}>
          {neu ? 'Ich habe schon ein Konto' : 'Erstes Mal hier? Konto anlegen'}
        </button>
        {!neu && <button type="button" className="knopf leise breit" disabled={laeuft} onClick={vergessen}>Passwort vergessen oder noch keins gesetzt</button>}
      </form>
      {meldung && <div className="hinweis">{meldung}</div>}
    </main>
  );
}

function fehlerText(m: string): string {
  if (/invalid login/i.test(m)) return 'E-Mail-Adresse oder Passwort stimmen nicht.';
  if (/not confirmed/i.test(m)) return 'Die E-Mail-Adresse ist noch nicht bestätigt. Öffne einmal den Link aus der E-Mail.';
  if (/rate|too many/i.test(m)) return 'Zu viele Versuche. Warte etwas und versuche es dann noch einmal.';
  if (/already registered|already exists/i.test(m)) return 'Für diese Adresse gibt es schon ein Konto. Melde dich an.';
  if (/signups not allowed|signup.*disabled/i.test(m)) return 'Neue Konten sind gesperrt. Melde dich mit deinem bestehenden Konto an.';
  return `Das hat nicht geklappt: ${m}`;
}

/** Nach dem Link aus der Mail „Passwort zurücksetzen“: neues Passwort setzen. */
export function NeuesPasswort({ fertig }: { fertig: () => void }) {
  const [passwort, setPasswort] = useState('');
  const [meldung, setMeldung] = useState('');
  const [gesetzt, setGesetzt] = useState(false);
  return (
    <main className="haupt" style={{ maxWidth: 440, paddingTop: '12vh' }}>
      <h1>Passwort setzen</h1>
      {gesetzt ? (
        <>
          <p>Dein Passwort ist gesetzt.</p>
          <p className="ruhig">Öffne jetzt Kompass vom Home-Bildschirm und melde dich dort mit E-Mail-Adresse und Passwort an.</p>
          <button className="knopf primaer breit" style={{ marginTop: 12 }} onClick={fertig}>Hier weiter</button>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supabase().auth.updateUser({ password: passwort });
            if (error) setMeldung(fehlerText(error.message));
            else setGesetzt(true);
          }}
        >
          <label className="feld">
            <span>Neues Passwort, mindestens 10 Zeichen</span>
            <input className="eingabe" type="password" autoComplete="new-password" required minLength={10} value={passwort} onChange={(e) => setPasswort(e.target.value)} />
          </label>
          <button className="knopf primaer breit" disabled={passwort.length < 10}>Passwort speichern</button>
        </form>
      )}
      {meldung && <div className="hinweis">{meldung}</div>}
    </main>
  );
}
