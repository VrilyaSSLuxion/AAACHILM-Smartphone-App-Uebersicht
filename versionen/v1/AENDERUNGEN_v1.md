# AAACHILM v1 – erste Version (gebaut 02.12.2026, online seit 07.12.2026)

Grundlage: Projekt-Übergabe aus dem Claude-Chat und [BAUPLAN-v1.md](../../BAUPLAN-v1.md).

**Online-Fassung:** startet mit allgemeinen Beispieldaten; eigene Daten werden per Import geladen.

## Enthalten
- **Apps**: globale Liste und Ansicht pro Gerät, Reiter alphabetisch oder manuell („Sonstige Apps“ immer unten), anlegen/umbenennen/löschen (Apps wandern nach „Sonstige“), Status/Login/Installiert per Antippen, Performance-Auswahl, Suche und 5 Filter, Kennzahlen-Kacheln, Warnung bei zu alter Systemversion, reine Android-Apps erscheinen nicht beim iPhone (und umgekehrt)
- **Geräte**: Steckbrief, Speicher-Balken (intern + Zusatzspeicher, virtueller RAM als eigener Abschnitt), RAM-Anzeige, Akku, Netzteil-Watt, Software mit Patch-Warnung (> 12 Monate), IP-Schutz im Klartext mit Hinweisen, SIM-Karten (Rufnummer maskiert, 👁), Prepaid aktiv halten, SIM-Vertrag als Abo, Geräte-Rolle, „Wiederherstellung für“, Erinnerungen für Sicherungsgeräte, eingebaute Geräteliste, „Im Internet nachschlagen“
- **Abos & Erinnerungen**: Summen Monat/Jahr, „Betrag fehlt“, Fälligkeiten chronologisch, Laufzeit, Hinweisleiste beim Öffnen (Vorlaufzeit), eigener Erinnerungsplan (täglich/wöchentlich/X Tage vorher) mit Browser-Benachrichtigungen, .ics-Kalenderdateien
- **Einstellungen** im Aufbau des Argos Trackers, jede mit ⓘ; 4 Farbwelten (Standard Schwarz · #84329B · Gold)
- **Speichern**: IndexedDB mit Ersatz localStorage; JSON-Export/-Import mit Gerät + Zeitstempel, Vergleich, ersetzen/zusammenführen, Warnung bei älterer Datei; CSV; Excel (eigener Schreiber + SheetJS-Variante); GitHub-Abgleich (nur privates Repo); Auto-Export täglich/wöchentlich; Zurücksetzen mit doppelter Rückfrage und automatischer Sicherung
- **Für später geplant**, **Ähnliche Programme** (13 Programme, Recherche 02.12.2026), **Über**, **Name & Bedeutung**, **Logo**
- **DE/EN** vollständig (735 Texte, Prüfskript), Reiter alphabetisch je Sprache
- **Logo** aus dem Argos-Symbol, Schrift ersetzt durch AAACHILM und die 8 Namenswörter; Hintergrund-Logo abschaltbar
- **PWA** für GitHub Pages (`docs/`), offline-fähig

## Bekannte Grenzen
- Erinnerungen per Benachrichtigung nur, solange die App offen ist (Hintergrund → geplante Android-App bzw. Kalenderdatei).
- GitHub-Abgleich lädt eine Datei bis ca. 1 MB über die GitHub-API (für diese Datenmengen ausreichend).
