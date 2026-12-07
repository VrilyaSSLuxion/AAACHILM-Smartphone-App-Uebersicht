# Wie AAACHILM entstanden ist – Zusammenfassung des Baus mit Claude

AAACHILM wurde im Dezember 2026 zusammen mit **Claude** gebaut: geplant im Claude-Chat, programmiert in **Claude Code** (Desktop-App). Diese Datei fasst den Weg zusammen – von der Idee bis zur Online-Version.

## 1. Die Idee
Neue Handys werden schnell mit Apps zugemüllt, die man installiert und nie benutzt. Darum sollte vor dem nächsten Handy ein Werkzeug her, das pro Gerät festhält: welche Apps ich wirklich brauche, was installiert ist, wie gut jede App läuft, wie voll der Speicher ist und welche Abos laufen – unabhängig vom Handy, auf PC und Handy.

## 2. Planung im Claude-Chat (Übergabe v1 → v5)
Im Chat entstand eine ausführliche Projekt-Übergabe, die in fünf Runden wuchs:
- **v1:** Apps-Liste, Geräte, Abos, Einstellungen, DE/EN, GitHub Pages + Offline-Datei
- **v2:** Reiter „Name & Bedeutung“ und „Logo“, USB-C-Speicher
- **v3:** Geräte-Steckbrief (Chip, RAM, IP-Schutzklasse mit Erklärung, Laden, Kühlung), Geräteliste + Internet-Suche
- **v4:** Akku, Systemversion/Updates, virtueller RAM, Mindest-Systemversion pro App mit Warnung
- **v5:** SIM-Karten & Rufnummern, Geräte-Rolle (Sicherungsgerät daheim), Wiederherstellungs-Konten

Feste Arbeitsregeln: erst Fragen als Klick-Auswahl, dann Bauplan, gebaut wird erst nach „los“; nie Dateien löschen oder überschreiben; Versionen ganzzahlig (v1, v2, v3 …); jede Funktion einzeln abschaltbar; jede Einstellung mit ⓘ-Erklärung.

## 3. Klärung in Claude Code
Claude las die Übergabe, suchte auf dem PC die Vorbild-Projekte **Argos Tracker** und **ABEM Vault** (Farben, Logos, Einstellungsseite, Info-Reiter) und stellte die offenen Punkte als Auswahlfragen:
- JavaScript mit JSDoc-Typen statt TypeScript
- Logo: Argos-Symbol, Schrift ersetzt durch **AAACHILM** und die acht Namenswörter
- Farben: Cooler-Master-Lila **#84329B** als Standard, weitere Farbwelten wählbar
- „Ähnliche Programme“ vorher im Internet recherchieren
- Excel-Export: eigener Schreiber **und** SheetJS als Variante
- Speicher: IndexedDB mit Ersatz localStorage

Danach zeigte Claude den Bauplan (Ordnerstruktur, Klassen, Datenmodell) – und wartete auf „los“.

## 4. Der Bau (v1)
In einem Durchgang entstanden rund 50 Module in vier Schichten:
- **Models** (App, Gerät, Zusatzspeicher, SIM-Platz, Abo, Erinnerung …)
- **Services** (Speichern, Migration, Sprache, Export/Import, Excel, Kalender-.ics, GitHub-Abgleich, Erinnerungen, Kompatibilität, IP-Schutz)
- **Controller** und **Views** (ein View pro Reiter, gemeinsame Bausteine für Knöpfe, ⓘ, Dialoge, Formulare)

Dazu: Logo-Generator, Build-Skript (bündelt alles in **eine** HTML-Datei, die per Doppelklick offline läuft), Prüfskript für fehlende Übersetzungen (735 Texte DE/EN) und 22 automatische Tests.

## 5. Testen und Nachbessern
Claude testete die App im eingebauten Browser – am PC, in Handy-Größe, auf Deutsch und Englisch – und behob dabei u. a.:
- abgeschnittene ⓘ-Kreise und einen doppelten Speichernamen
- Beträge mit Komma („29,99“) in allen Browsern
- ein um einen Tag verschobenes Zahlungsdatum (Zeitzone) und „in 1 Tagen“ → „morgen“
- reine Android-Apps wurden beim iPhone mitgezählt
- Reiterwechsel über die Adresszeile (#logo)
- fehlende ⓘ-Erklärungen in einzelnen Blöcken

## 6. Online-Version auf GitHub
Für die Veröffentlichung wurde die App aufgeteilt:
- **Online** startet sie mit allgemeinen Beispieldaten (keine privaten Einträge).
- **Eigene Daten** liegen nur lokal als Import-Datei und werden in der App über *Einstellungen → Importieren* geladen.
- Jede Version bleibt erhalten: `versionen/v1`, `v2`, … und online unter `…/AAACHILM-Smartphone-App-Uebersicht/v1/` usw.
- Vorschaubilder werden automatisch erzeugt (`tools/make-screenshots.mjs`).

## Zahlen zu v1
| | |
|---|---|
| Module | 51 |
| Texte (DE/EN) | 735 je Sprache |
| Tests | 22, alle bestanden |
| Offline-Datei | ca. 0,4 MB (mit SheetJS ca. 1,4 MB) |
| Reiter | 9 (alphabetisch je Sprache) |
