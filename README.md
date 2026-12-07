<p align="center"><img src="src/assets/logos/icon-192.png" width="120" alt="AAACHILM-Logo"></p>

<h1 align="center">AAACHILM – Smartphone-App-Übersicht</h1>
<p align="center"><b>Aegis · Arca · Atlas · Codex · Hermes · Index · Ledger · Mobilis</b><br>
Welche Apps brauche ich wirklich – auf welchem Handy, wie gut laufen sie, wie voll ist der Speicher, welche Abos laufen?</p>

<p align="center">
<a href="https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/"><b>▶ App online öffnen</b></a> ·
<a href="versionen/v4/AAACHILM-v4.html">⬇ Offline-Datei v4</a> ·
<a href="CHAT-ZUSAMMENFASSUNG.md">Wie es gebaut wurde</a> ·
<a href="README.en.md">English</a>
</p>

---

## Was das Programm macht

Neue Handys werden schnell mit Apps zugemüllt, die man nie benutzt. AAACHILM hält **vor** dem nächsten Handy fest, was wirklich drauf soll – für jedes Gerät, an einem Ort, auf PC und Handy.

- **Apps** – globale Liste in aufklappbaren Reitern (Kategorien), Status *Brauche ich / Vielleicht / Nicht nötig / Nutze ich nicht mehr*, Kosten, Login-Checkliste, Datenschutz-Stufe. Pro Gerät: installiert, Performance mit Notiz, belegter Speicher. **Warnung**, wenn eine App eine neuere Systemversion braucht, als das Gerät bekommen kann.
- **Geräte** – Steckbrief (Chip, RAM inkl. virtuellem RAM, Speicherart, IP-Schutz im Klartext, Laden mit Watt-Rechnung, Kühlung), Speicher-Balken mit Zusatzspeichern, Software mit Patch-Warnung, SIM-Karten (Rufnummern teilweise verdeckt), Geräte-Rolle (z. B. *Sicherungsgerät daheim*), „Wiederherstellung für“. Daten aus eingebauter Geräteliste oder per Internet-Suche.
- **Abos & Erinnerungen** – Summen pro Monat/Jahr, nächste Zahlungen, Hinweis beim Öffnen, eigener Erinnerungsplan mit Browser-Benachrichtigungen, Kalender-Datei (.ics).
- **Speichern** – automatisch im Browser; Export/Import (JSON mit Gerät + Zeitstempel, Vergleich, Zusammenführen), CSV und Excel, optional Abgleich über ein privates GitHub-Repo.
- **Deutsch/Englisch** vollständig, 4 Farbwelten, jede Funktion einzeln abschaltbar, jede Einstellung mit ⓘ-Erklärung.
- Läuft als **einzelne Datei offline** (Doppelklick) oder online und lässt sich auf dem Handy **als App installieren** (PWA).

## Vorschau

| Apps (globale Liste) | Apps auf einem Gerät |
|---|---|
| ![Apps](vorschau/apps.png) | ![Apps pro Gerät](vorschau/apps-geraet.png) |

| Geräte-Steckbrief | Abos & Erinnerungen |
|---|---|
| ![Geräte](vorschau/geraete.png) | ![Abos](vorschau/abos.png) |

| Einstellungen | Logo |
|---|---|
| ![Einstellungen](vorschau/einstellungen.png) | ![Logo](vorschau/logo.png) |

| Handy: Apps | Handy: Geräte | Englisch |
|---|---|---|
| ![Handy Apps](vorschau/handy-apps.png) | ![Handy Geräte](vorschau/handy-geraete.png) | ![English](vorschau/englisch.png) |

## Versionen

| Version | Datum | Online | Download | Änderungen |
|---|---|---|---|---|
| **v4** | 07.12.2026 | [öffnen](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v4/) | [AAACHILM-v4.html](versionen/v4/AAACHILM-v4.html) · [mit SheetJS](versionen/v4/AAACHILM-v4-SheetJS.html) | [AENDERUNGEN_v4](versionen/v4/AENDERUNGEN_v4.md) – Abo-Knöpfe nebeneinander, Spalte breiter |
| v3 | 07.12.2026 | [öffnen](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v3/) | [AAACHILM-v3.html](versionen/v3/AAACHILM-v3.html) · [mit SheetJS](versionen/v3/AAACHILM-v3-SheetJS.html) | [AENDERUNGEN_v3](versionen/v3/AENDERUNGEN_v3.md) – Geräte: gleich große Kästen, Rahmen, mehr Abstand |
| v2 | 07.12.2026 | [öffnen](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v2/) | [AAACHILM-v2.html](versionen/v2/AAACHILM-v2.html) · [mit SheetJS](versionen/v2/AAACHILM-v2-SheetJS.html) | [AENDERUNGEN_v2](versionen/v2/AENDERUNGEN_v2.md) – Abo-Tabelle: Knöpfe nicht mehr abgeschnitten |
| v1 | 07.12.2026 | [öffnen](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v1/) | [AAACHILM-v1.html](versionen/v1/AAACHILM-v1.html) · [mit SheetJS](versionen/v1/AAACHILM-v1-SheetJS.html) | [AENDERUNGEN_v1](versionen/v1/AENDERUNGEN_v1.md) |

Jede Version bleibt erhalten (`versionen/v1`, `v2`, `v3` …), nichts wird überschrieben.

## Benutzen

1. **Online:** https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/ – auf dem Handy im Browser-Menü *„Zum Startbildschirm hinzufügen“*.
2. **Offline:** `AAACHILM-v4.html` herunterladen und doppelklicken.
3. Die App startet mit **Beispieldaten**. Eigene Daten: *Einstellungen → Speichern & Sicherung → Importieren (JSON)* → **Ersetzen** oder **Zusammenführen**.

> **Datenschutz:** Alle Daten bleiben im Browser des jeweiligen Geräts – es gibt keinen Server. Rufnummern werden standardmäßig nicht exportiert. Es gibt keine Felder für IMEI, Seriennummern oder Passwörter. Jeder Browser hat seinen eigenen Speicher: zum Umziehen exportieren und importieren.

## Für Entwickler

Nur Node.js nötig, keine Laufzeit-Abhängigkeiten.

```
npm run build          # Logo, Übersetzungs-Prüfung, Testversion → build/AAACHILM-dev.html
npm test               # 22 Tests der Kernlogik
npm run release        # neue Version → versionen/v<N>/ + docs/ + docs/v<N>/ (GitHub Pages)
npm run screenshots    # Vorschaubilder → vorschau/
```

Neue Version: `appVersion` in `src/config.js` erhöhen (1 → 2 → 3 …), dann `npm run release`. Ein vorhandener Versionsordner wird nie überschrieben.

```
src/
  config.js        EINZIGE Stelle für Name, Version, Schema-Version
  models/          Datenklassen (App, Gerät, Zusatzspeicher, SIM-Platz, Abo, Erinnerung …)
  services/        Speichern, Migration, Sprache, Export/Import, Excel, Kalender, GitHub, Erinnerungen …
  controllers/     Daten, Apps, Geräte, Abos, Einstellungen, Navigation
  views/           ein View pro Reiter + Bausteine (Knöpfe, ⓘ, Dialoge, Formulare)
  i18n/            de.json, en.json – ALLE Texte
  data/public/     öffentliche Startdaten
tools/             Build, Übersetzungs-Prüfung, Logo, Vorschaubilder, private Import-Datei
tests/             automatische Tests
versionen/         alle Versionen als Einzeldatei
docs/              GitHub-Pages-Seite (aktuelle Version + docs/v1, v2 …)
vendor/            SheetJS Community Edition 0.20.3 (Apache-2.0)
```

Architektur: Model → Service → Controller → View, JSDoc-Verträge mit `// @ts-check`, Datenschema mit Migrationen (alte Exporte bleiben ladbar).

---
Gebaut mit [Claude Code](https://claude.com/claude-code) – siehe [CHAT-ZUSAMMENFASSUNG.md](CHAT-ZUSAMMENFASSUNG.md).
