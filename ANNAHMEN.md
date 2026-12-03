# Annahmen

Entscheidungen, die beim Bau von Phase 1 getroffen wurden. Maßgeblich bleibt der Entwicklungs-Prompt.

## Plattform und Betrieb

- **Hosting auf GitHub Pages statt Cloudflare Pages**, auf Okans Wunsch. Die App liegt unter `https://okaniz.github.io/kompass/`. Damit jede Ansicht direkt aufrufbar ist, nutzt die App Adressen mit `#`, etwa `#/inbox`.
- **Öffentliches Repository:** GitHub Pages ist im kostenlosen Tarif nur für öffentliche Repositories verfügbar. Im Code stehen keine Geheimnisse. Die Daten liegen bei Supabase und sind über Row Level Security geschützt.
- **Öffentlicher Supabase-Schlüssel im Repository:** Projekt-Adresse und `publishable`-Schlüssel stehen in `.env.production`. Supabase sieht diesen Schlüssel ausdrücklich für den Browser vor, er landet ohnehin in jeder ausgelieferten Seite. Geheim ist nur der `secret`- bzw. `service_role`-Schlüssel, und der kommt nirgends vor.
- **Anmeldung mit E-Mail und Passwort** statt E-Mail-Link oder Passkey. Ein Link würde auf dem iPhone in Safari statt in der App auf dem Home-Bildschirm landen, und beide haben getrennte Speicher. Ein Code per E-Mail scheitert daran, dass Supabase im kostenlosen Tarif die Mail-Vorlagen nicht ändern lässt. Nach der Anmeldung bleibt jedes Gerät dauerhaft angemeldet. Passkeys stehen in `IDEEN.md`.
- **Kurzbefehl-Endpunkt als Datenbankfunktion statt Edge Function.** `kurzbefehl_erfassen` ist eine Postgres-Funktion, die Supabase direkt als Adresse anbietet (`/rest/v1/rpc/kurzbefehl_erfassen`). Sie prüft das Token gegen den gespeicherten SHA-256-Hash und legt den Text in der Inbox ab. Vorteil: Sie wird mit dem SQL-Skript eingerichtet, ohne Werkzeuge auf einem Rechner und ohne geheimen Schlüssel. Verhalten und Schutz entsprechen der Vorgabe.
- **Ohne Supabase-Zugangsdaten** läuft die App rein lokal. Das nutzen die End-to-End-Tests.

## Fachliche Regeln

- **Pausentag senkt das Wochenziel anteilig:** Ziel × (7 − Pausentage) ÷ 7, kaufmännisch gerundet. Beispiel: Lesen 7 pro Woche, 1 Pausentag ergibt 6. Ein Pausentag ersetzt die Einträge desselben Tages.
- **Obergrenze überschritten** heißt: mehr erfüllte Einträge (voll und minimal) als die Obergrenze.
- **Überfällig** ist eine offene Aufgabe, deren Frist oder geplanter Tag vor heute liegt.
- **Erledigte Prioritäten belegen ihren Platz.** Eine vierte Priorität ist auch dann nicht möglich, wenn eine der drei schon erledigt ist.
- **Tagesabschluss** behandelt alle offenen Aufgaben, die für heute oder früher geplant sind. Abschließen geht erst, wenn alle entschieden sind und morgen genau 3 Prioritäten feststehen.
- **„Morgen“ im Tagesabschluss** plant die Aufgabe als Bonus für morgen ein. Sie erscheint dann in den Vorschlägen für die 3 Prioritäten.
- **Ein fälliges „Warten auf“ als Priorität** erzeugt eine eigene Aufgabe „Nachfassen: …“, das Warten läuft eine Woche weiter.
- **Morgen-Check:** Gibt Okan Energie und Erholung an, zählt die Energie. Bei Rot verschiebt der Minimalplan die Prioritäten 2 und 3 in den Bonus.
- **Wochenrückblick:** Der Timer startet beim ersten Öffnen und läuft auf beiden Geräten gleich. Wird nach mehr als 20 Minuten abgeschlossen, wandern offene Aufgaben dieser Woche als Bonus auf Montag. Die Inbox bleibt, wie sie ist.
- **Kalenderwoche des Rückblicks** ist die Woche des Tages, an dem er beginnt. „Montag“ ist der nächste Montag.
- **Umbausperre:** offen während der Einrichtung, vom Abschluss der Einrichtung bis zum Ende des ersten Quartalsfensters, in den ersten 7 Tagen jeder Etappe und nach einer Notfall-Entsperrung. Diese wirkt 24 Stunden nach der Anforderung und dann für 24 Stunden. Die Sperre wird in der App durchgesetzt, nicht zusätzlich in der Datenbank. Bei einem einzigen Nutzer reicht das.
- **Etappen** werden bei der Einrichtung bis zum Zieldatum angelegt, je 13 Wochen ab dem Montag nach der Einrichtung.
- **Ausnahmen der Standardwoche** (entfällt, verschoben) sind immer erlaubt, nur die Vorlage ist gesperrt.
- **Ruhezeiten** sind in Phase 1 nur gespeichert. Sie gelten für die Automationen aus der README und ab Phase 2 für Web Push.
- **Kompass-Reiter** zeigt in Phase 1 Zielbild, Etappe, Ziele und Fokus nur lesend. Fortschritt folgt in Phase 2.
- **Dunkles Design** von 20:00 bis 6:00 Uhr, abschaltbar.

## Synchronisation

- Jede Änderung landet zuerst in IndexedDB und in einer Warteschlange. Abgeglichen wird beim Start, kurz nach jeder Änderung, bei Rückkehr in die App, bei Wiederverbindung und alle 30 Sekunden.
- Ein Trigger in Postgres verwirft Änderungen, die älter sind als der gespeicherte Stand (`aktualisiert_am`). Damit gewinnt auf dem Server wie auf den Geräten die jüngste Änderung.
- Geholt wird nach einer Server-Zeitmarke `server_geaendert_am`, mit 10 Sekunden Überlappung.
