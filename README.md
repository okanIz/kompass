# Kompass

Kompass plant deinen Alltag mit möglichst wenigen Entscheidungen: Gedanken in Sekunden erfassen, jeden Tag höchstens 3 Prioritäten, eine Standardwoche, Gewohnheiten mit Wochenzielen, ein geführter Tagesabschluss und ein geführter Wochenrückblick.

Kompass ist eine Webseite, die du auf dem iPhone und unter Windows wie eine App installieren kannst. Beide Geräte gleichen sich über Supabase ab, Rechenzentrum Frankfurt.

- **Adresse:** https://okaniz.github.io/kompass/
- **Code:** dieses Repository. Jeder Push auf `main` wird getestet und automatisch veröffentlicht.

Inhalt:

1. [Supabase einrichten](#1-supabase-einrichten)
2. [Auf GitHub Pages veröffentlichen](#2-auf-github-pages-veröffentlichen)
3. [Auf iPhone und Windows installieren](#3-auf-iphone-und-windows-installieren)
4. [Siri-Kurzbefehl einrichten](#4-siri-kurzbefehl-einrichten)
5. [Erinnerungen in Phase 1](#5-erinnerungen-in-phase-1)
6. [Exportieren und wiederherstellen](#6-exportieren-und-wiederherstellen)
7. [Grenzen des kostenlosen Tarifs](#7-grenzen-des-kostenlosen-tarifs)
8. [Entwicklung](#8-entwicklung)

---

## 1. Supabase einrichten

Das Projekt `fgflhxaxlemvaevnwbch` ist schon angelegt. Es fehlen nur noch vier Schritte im Browser auf supabase.com.

### 1.1 Region prüfen

Öffne **Project Settings**, dann **General**. Bei **Region** muss „Central EU (Frankfurt)“ beziehungsweise `eu-central-1` stehen. Steht dort etwas anderes, lege ein neues Projekt in Frankfurt an und trage dessen Adresse und öffentlichen Schlüssel in `.env.production` ein. Wie das geht, steht in Abschnitt 8.

### 1.2 Datenbank anlegen

1. Öffne links **SQL Editor** und dann **New query**.
2. Kopiere den gesamten Inhalt der Datei [`supabase/schema.sql`](supabase/schema.sql) hinein.
3. Klicke auf **Run**. Erwartet: „Success. No rows returned“.

Das Skript legt alle Tabellen an und schaltet Row Level Security ein, sodass jedes Konto nur seine eigenen Daten sieht. Außerdem richtet es den Endpunkt für den Kurzbefehl ein. Du kannst es gefahrlos erneut ausführen.

### 1.3 Anmeldung

Kompass meldet dich mit E-Mail-Adresse und Passwort an, einmal pro Gerät. Danach bleibst du angemeldet. Ein Code per E-Mail ist im kostenlosen Tarif nicht möglich, weil Supabase dort die Mail-Vorlagen nicht ändern lässt.

Unter **Authentication**, dann **URL Configuration**, ist bei **Site URL** `https://okaniz.github.io/kompass/` eingetragen. Dahin führen die Links aus den Mails von Supabase.

**Erstes Mal:**

- **Noch kein Konto:** Tippe auf **Erstes Mal hier? Konto anlegen**, gib E-Mail-Adresse und Passwort ein und bestätige einmal den Link aus der Mail, egal auf welchem Gerät.
- **Konto ohne Passwort**, etwa aus einem früheren Versuch mit Code: Tippe auf **Passwort vergessen oder noch keins gesetzt**. Öffne den Link aus der Mail und setze dort dein Passwort.

Danach meldest du dich in der App auf dem Home-Bildschirm und in der Windows-App mit E-Mail-Adresse und Passwort an. Am besten speicherst du das Passwort im iCloud-Schlüsselbund bzw. im Passwort-Manager deines Browsers.

### 1.4 Nach der ersten Anmeldung: Registrierung schließen

Sobald du dich auf iPhone und PC einmal angemeldet hast:

**Authentication**, dann **Sign In / Providers** (oder **Settings**): Schalte **Allow new users to sign up** aus.

Damit kann sich niemand sonst ein Konto anlegen. Deine Daten wären zwar ohnehin geschützt, aber so bleibt Kompass wirklich dein System.

---

## 2. Auf GitHub Pages veröffentlichen

Einmalig im Repository auf github.com:

1. **Settings**, dann **Pages**.
2. Bei **Source** „GitHub Actions“ wählen.

Ab jetzt testet die Action [`.github/workflows/veroeffentlichen.yml`](.github/workflows/veroeffentlichen.yml) jeden Push auf `main` und veröffentlicht ihn. Den Fortschritt siehst du unter **Actions**. Nach etwa 3 Minuten ist die neue Fassung online.

Das Repository muss öffentlich sein, damit GitHub Pages im kostenlosen Tarif funktioniert. Das ist unbedenklich: Im Code stehen keine Geheimnisse, und deine Daten liegen geschützt bei Supabase. Die Projekt-Adresse und der öffentliche `publishable`-Schlüssel in `.env.production` sind für den Browser bestimmt und stehen ohnehin in jeder ausgelieferten Seite.

---

## 3. Auf iPhone und Windows installieren

### iPhone

1. Öffne https://okaniz.github.io/kompass/ in **Safari**.
2. Tippe auf **Teilen**, dann **Zum Home-Bildschirm**, dann **Hinzufügen**.
3. Öffne Kompass vom Home-Bildschirm und melde dich mit E-Mail-Adresse und Passwort an.

Melde dich in der installierten App an, nicht in Safari, denn beide haben getrennte Speicher. Danach bleibst du dauerhaft angemeldet.

**Diktat:** Tippe ins Erfassungsfeld und dann auf das Mikrofon der iPhone-Tastatur.

### Windows

- **Edge:** Öffne die Adresse, dann **…**, dann **Apps**, dann **Diese Website als App installieren**.
- **Chrome:** Öffne die Adresse und klicke rechts in der Adressleiste auf das Symbol **Installieren**.

Danach öffnet sich Kompass in einem eigenen Fenster und lässt sich an die Taskleiste anheften. Auf zwei Monitoren nutzt der Rückblick die volle Breite.

**Abgleich:** Änderungen gehen innerhalb weniger Sekunden zum anderen Gerät. Spätestens nach 30 Sekunden oder beim Wechsel in die App ist alles da. Ohne Netz speichert Kompass lokal und gleicht ab, sobald wieder Netz da ist. Den Stand siehst du unter Einstellungen.

---

## 4. Siri-Kurzbefehl einrichten

Damit erfasst du einen Gedanken vom Home-Bildschirm oder per Aktionstaste in unter 5 Sekunden.

### 4.1 Token erzeugen

In Kompass: **Einstellungen**, dann **Siri-Kurzbefehl**, dann **Token erzeugen**, dann **Token kopieren**. Das Token wird nur einmal angezeigt. In der Datenbank liegt nur sein Hash. Unter **Daten für den Kurzbefehl** findest du Adresse und Schlüssel.

### 4.2 Kurzbefehl bauen

In der App **Kurzbefehle** auf dem iPhone:

1. Tippe auf **+**. Name: **Kompass**.
2. Füge die Aktion **Text diktieren** hinzu. Sprache: Deutsch. Diktat beenden: **Nach Pause**.
3. Füge die Aktion **Inhalte von URL abrufen** hinzu:
   - **URL:** `https://fgflhxaxlemvaevnwbch.supabase.co/rest/v1/rpc/kurzbefehl_erfassen`
   - Tippe auf den Pfeil, um die Details zu öffnen.
   - **Methode:** POST
   - **Header** hinzufügen:
     - `apikey` = der öffentliche Schlüssel aus den Einstellungen (beginnt mit `sb_publishable_`)
     - `Content-Type` = `application/json`
   - **Anfragetext:** JSON, mit zwei Feldern vom Typ Text:
     - `token` = dein Token
     - `text` = die Variable **Diktierter Text**
4. Optional: die Aktion **Mitteilung anzeigen** mit dem Text „In der Inbox“.

### 4.3 Schnell erreichbar machen

- **Home-Bildschirm:** Kurzbefehl lange drücken, dann **Teilen**, dann **Zum Home-Bildschirm**.
- **Aktionstaste** (iPhone 15 Pro und neuer): **Einstellungen**, dann **Aktionstaste**, dann **Kurzbefehl**, dann **Kompass** wählen.
- **Siri:** „Hey Siri, Kompass“.

### 4.4 Testen und widerrufen

Der Eintrag erscheint nach dem nächsten Abgleich in der Inbox, gekennzeichnet mit „per Kurzbefehl“. Ist dein iPhone verloren gegangen oder das Token irgendwo gelandet, wo es nicht hingehört: In den Einstellungen **Token erneuern** oder **Widerrufen**. Das alte Token funktioniert dann sofort nicht mehr.

Zum Prüfen vom Rechner aus, mit deinen Werten statt der Platzhalter:

```bash
curl -X POST "https://fgflhxaxlemvaevnwbch.supabase.co/rest/v1/rpc/kurzbefehl_erfassen" -H "apikey: SB_PUBLISHABLE_SCHLUESSEL" -H "Content-Type: application/json" -d '{"token":"DEIN_TOKEN","text":"Test vom Rechner"}'
```

Erwartet: `{"ok" : true, "text" : "Test vom Rechner"}`.

---

## 5. Erinnerungen in Phase 1

Web Push kommt erst in Phase 2. Bis dahin erinnern drei Automationen in der App **Kurzbefehle**, dann **Automation**, dann **+**, dann **Tageszeit**:

| Wann | Wiederholen | Aktionen |
| --- | --- | --- |
| Uhrzeit deines Morgen-Checks, zum Beispiel 07:00 | täglich | **Mitteilung anzeigen** „Morgen-Check“, dann **URL öffnen** `https://okaniz.github.io/kompass/` |
| 21:00 | täglich | **Mitteilung anzeigen** „Tagesabschluss“, dann **URL öffnen** `https://okaniz.github.io/kompass/#/abschluss` |
| Sonntag, Uhrzeit deines Rückblicks | wöchentlich | **Mitteilung anzeigen** „Wochenrückblick“, dann **URL öffnen** `https://okaniz.github.io/kompass/#/rueckblick` |

Bei jeder Automation **Sofort ausführen** wählen und **Bei Ausführung benachrichtigen** ausschalten. Mehr als diese drei Erinnerungen am Tag gibt es nicht. Während deiner Arbeitszeit liegt keine davon.

---

## 6. Exportieren und wiederherstellen

**Export:** **Einstellungen**, dann **Exportieren**. Du bekommst eine Datei `kompass-export-JJJJ-MM-TT.json` mit allen Daten, auch mit den Löschmarkierungen. Bewahre sie sicher auf, zum Beispiel neben deinem Obsidian-Tresor, denn sie enthält alles.

**Wiederherstellen:**

1. Melde dich an. Bei einem neuen Konto durchläufst du den Einrichtungsassistenten, die Werte werden gleich überschrieben.
2. Öffne **Einstellungen**, dann **Importieren**, und wähle die Datei.
3. Kompass führt die Daten zusammen, pro Eintrag gewinnt die jüngere Änderung, und gleicht sie mit dem Server ab.

In ein leeres Konto importiert, stellt der Export alle Daten vollständig wieder her. Das prüft ein automatischer Test.

**Testweise wiederherstellen**, einmal vor der Testzeit: Export erstellen. Dann in einem privaten Browserfenster unter Windows Kompass öffnen, mit einer zweiten E-Mail-Adresse anmelden, kurz einrichten, die Datei importieren und vergleichen. Danach unter Supabase, **Authentication**, dann **Users**, das Testkonto löschen.

---

## 7. Grenzen des kostenlosen Tarifs

**Supabase Free**, Stand Dezember 2026, bitte gelegentlich unter supabase.com/pricing prüfen:

- **Pausieren:** Ein Projekt ohne Aktivität über 7 Tage wird pausiert. Wenn du Kompass täglich nutzt, passiert das nicht. Nach einem Urlaub: auf supabase.com einloggen und **Restore project** klicken. Bis dahin arbeitet Kompass lokal weiter und gleicht danach ab.
- **Speicher:** 500 MB Datenbank. Kompass braucht davon wenige Megabyte pro Jahr.
- **E-Mails:** Der eingebaute E-Mail-Versand schickt nur etwa 2 Mails pro Stunde, und die Vorlagen lassen sich nicht ändern. Kompass braucht Mails nur zum Bestätigen des Kontos und zum Zurücksetzen des Passworts. Kommt keine Mail, warte bis zu einer Stunde und schau im Spam-Ordner nach.
- **Backups:** Der kostenlose Tarif hat keine automatischen Backups, die du selbst wiederherstellen kannst. Deshalb der Export. Ein automatisches wöchentliches Backup kommt in Phase 2.
- **Höchstens 2 aktive Projekte** pro Organisation.

**GitHub Pages:** kostenlos für öffentliche Repositories, 1 GB Speicher, 100 GB Datenverkehr pro Monat. Kompass braucht davon einen Bruchteil.

---

## 8. Entwicklung

Voraussetzung: Node.js 22.

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run e2e
```

- `npm run dev` startet Kompass lokal unter http://localhost:5173/kompass/ mit deinem Supabase-Projekt.
- `npm test` führt die Unit-Tests aus (Vitest): Wochenziele, Pausentage, Ampel, Prioritäten, offene Entscheidungen, Tagesabschluss, Wochenrückblick, Umbausperre, Synchronisation, Export und Import.
- `npm run e2e` führt die End-to-End-Tests aus (Playwright), ohne Server und jeweils für iPhone und Windows: vom Erfassen bis in Heute, Tagesabschluss, Wochenrückblick.

**Anderes Supabase-Projekt:** Trage Adresse und `publishable`-Schlüssel in `.env.production` und `.env.development` ein. Beides findest du unter **Project Settings**, dann **API Keys** bzw. **Data API**. Den `secret`- bzw. `service_role`-Schlüssel trägst du nie ein.

**Aufbau:**

| Ordner | Inhalt |
| --- | --- |
| `src/domain` | reine Fachlogik mit Tests: Kalender, Ampel, Prioritäten, Gewohnheiten, Standardwoche, Umbausperre, Tagesabschluss, Wochenrückblick, Startdaten |
| `src/data` | Datenmodell, IndexedDB über Dexie, Warteschlange, Synchronisation, Export und Import, Supabase |
| `src/views` | die Ansichten |
| `src/ui` | Gestaltung, Symbole, Bausteine |
| `supabase/schema.sql` | Datenbank, Row Level Security, Kurzbefehl-Endpunkt |
| `e2e` | End-to-End-Tests |

**Regeln:** Neue Ideen kommen in [`IDEEN.md`](IDEEN.md), nicht in den Code. Getroffene Annahmen stehen in [`ANNAHMEN.md`](ANNAHMEN.md). Keine Analyse- oder Tracking-Dienste. Die Schriften liegen in der App selbst, es werden keine Dateien von Google geladen.
