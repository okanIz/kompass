import { useState } from 'react';
import { supabase } from '../data/fern';

/** Anmeldung per Code aus der E-Mail. Danach bleibt das Gerät angemeldet. */
export function Anmeldung() {
  const [email, setEmail] = useState(() => localStorage.getItem('kompass-email') ?? '');
  const [code, setCode] = useState('');
  const [gesendet, setGesendet] = useState(false);
  const [fehler, setFehler] = useState('');
  const [laeuft, setLaeuft] = useState(false);

  const senden = async () => {
    setLaeuft(true);
    setFehler('');
    const { error } = await supabase().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setLaeuft(false);
    if (error) return setFehler(error.message.includes('rate') ? 'Zu viele Versuche. Supabase verschickt nur etwa 2 Mails pro Stunde. Versuche es später noch einmal.' : `Das hat nicht geklappt: ${error.message}`);
    localStorage.setItem('kompass-email', email.trim());
    setGesendet(true);
  };
  const pruefen = async () => {
    setLaeuft(true);
    setFehler('');
    const { error } = await supabase().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setLaeuft(false);
    if (error) setFehler('Der Code stimmt nicht oder ist abgelaufen.');
  };

  return (
    <main className="haupt" style={{ maxWidth: 440, paddingTop: '12vh' }}>
      <h1>Kompass</h1>
      <p className="ruhig">Melde dich einmal pro Gerät an. Danach bleibst du angemeldet.</p>
      {!gesendet ? (
        <form onSubmit={(e) => { e.preventDefault(); void senden(); }}>
          <label className="feld"><span>E-Mail-Adresse</span><input className="eingabe" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button className="knopf primaer breit" disabled={laeuft || !email.includes('@')}>Code senden</button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void pruefen(); }}>
          <p>Wir haben dir einen Code an {email} geschickt. Schau auch im Spam-Ordner nach.</p>
          <label className="feld">
            <span>Code aus der E-Mail</span>
            <input className="eingabe" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} style={{ fontSize: '1.4rem', letterSpacing: '0.2em' }} />
          </label>
          <button className="knopf primaer breit" disabled={laeuft || code.length < 6}>Anmelden</button>
          <button type="button" className="knopf leise breit" onClick={() => { setGesendet(false); setCode(''); }}>Andere E-Mail-Adresse</button>
        </form>
      )}
      {fehler && <div className="hinweis">{fehler}</div>}
    </main>
  );
}
