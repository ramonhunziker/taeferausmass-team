# Täferausmass Team (Testversion)

Gemeinsame Version des Täferausmass: eigenes Login pro Person, Masseingabe am Handy und Tablet, arbeitet ohne Internet und gleicht später ab, Freigabe durch den Chef.

| Datei | Inhalt |
|---|---|
| `app.js` | Rechnen, Zeichnen, Listen (aus dem bisherigen Programm übernommen) |
| `team.js` | Login, Speicher auf dem Gerät, Abgleich, Freigabe |
| `merge.js` | Zusammenführen gleichzeitiger Änderungen |
| `server.js` / `demo.js` | Verbindung zu Supabase / Vorschau ohne Konten |
| `datenbank/schema.sql` | Tabellen, Rechte und Regeln für Supabase |
| `config.js` | Adresse und öffentlicher Schlüssel. Leer = Vorschau |
| `sw.js` | Betrieb ohne Internet. Bei jeder Änderung `VERSION` erhöhen |

## Einrichten
1. Supabase-Projekt erstellen (Region Europa), `datenbank/schema.sql` ausführen.
2. Authentication > Sign In / Providers > Email: «Confirm email» ausschalten. Der eingebaute Mailversand erreicht nur Mitglieder der Supabase-Organisation. Neue Konten sehen trotzdem nichts, bis der Chef sie freischaltet.
3. Project URL und publishable key in `config.js` eintragen (nie den secret key).
4. Programm veröffentlichen. **Der Chef registriert sich sofort als Erster**, das erste Konto wird Chef.
5. Im Programm unter «Konto» das Logo wählen und Kollegen freischalten.

## Gut zu wissen
- Alle freigeschalteten Personen sehen alle Projekte. Löschen und freigeben kann nur der Chef.
- Gleiche Fläche gleichzeitig geändert: das Programm fragt, welche Masse gelten, und mischt sie nie.
- Gelöschte Projekte bleiben in der Datenbank (`geloescht = true`).
- Passwort vergessen: im Supabase-Dashboard unter Authentication > Users zurücksetzen.
- Gratis-Projekte pausieren nach etwa 7 Tagen mit wenig Betrieb und müssen im Dashboard wieder gestartet werden.

## Tests
`node --test test/merge.test.mjs` läuft ohne Weiteres. Für `test/rechte.test.mjs` (frische Datenbank) und `test/ablauf.mjs` zuerst `PGRST_BIN=… test/start.sh`. Vorschau als eine Datei: `python3 test/vorschau.py ziel.html`.
