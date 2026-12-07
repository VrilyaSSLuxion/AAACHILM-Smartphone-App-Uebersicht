# AAACHILM – Bauplan v1

Grundlage: `AAACHILM-Claude-Code-Prompt-v5.md` + deine Antworten vom 01./02.12.2026.
Gebaut wird erst nach deinem „los“.

## Entscheidungen

| Punkt | Entscheidung |
|---|---|
| Sprache | JavaScript (ES-Module) + JSDoc (`@typedef`, `@param`, `@returns`), Prüfung mit `// @ts-check` |
| Logo | Argos-Symbol übernommen; außen **AAACHILM**, innen **AEGIS · ARCA · ATLAS · CODEX · HERMES · INDEX · LEDGER · MOBILIS** |
| Hintergrund-Logo | „Zeichen des Steins“ (Kreis–Dreieck–Quadrat–Kreis + roter Stein) aus Argos/Vault, blass unten rechts, abschaltbar, Standard an |
| Farben | Standard: Schwarz · Violett **#84329B** · Gold; wählbar: Gold·Violett wie Argos (#9b4dff), Gold·Grau (Vault), Klassisch hell |
| Ähnliche Programme | vor dem Bauen im Internet recherchieren (ca. 10–15 Apps), Tabelle wie im Argos Tracker |
| Excel | **beide** Varianten: eigener kleiner XLSX-Schreiber (immer da) + SheetJS (eigene Build-Variante, in Einstellungen wählbar) |
| Reiter | wie Argos: PC Seitenleiste links, Handy Reiter oben |
| Speicher | IndexedDB, automatisch Ersatz localStorage |
| RedMagic-Speicher | „512 GB oder 1 TB – noch offen“ |

## Ordnerstruktur

```
-Claude-AAACHILM-HANDY-APPS-/
  AAACHILM-Claude-Code-Prompt-v5.md   (bleibt unverändert)
  BAUPLAN-v1.md
  README.md / README.en.md
  package.json                        (nur Build-/Prüfskripte, keine Laufzeit-Abhängigkeit)
  src/
    index.html                        Grundgerüst (keine Texte, nur data-i18n-Schlüssel)
    config.js                         EINZIGE Stelle für Name, Kurzname, Version, Schema-Version
    main.js                           Startpunkt: Services anlegen → Controller → Views
    styles/  base.css  themes.css  components.css
    models/
      Entity.js                       Basisklasse (id, createdAt, updatedAt, toJSON/fromJSON)
      Category.js  App.js  Subscription.js
      Device.js  Storage.js (Zusatzspeicher)  SimSlot.js  RecoveryAccount.js
      DeviceApp.js  Reminder.js  PlannedItem.js
      AppData.js                      Wurzel: alle Listen + Metadaten
    services/
      StorageService.js               IndexedDB / localStorage, Autospeichern
      MigrationService.js             Schema-Migrationen v1 → v2 → …
      SettingsService.js              alle Schalter, Standardwerte
      I18nService.js                  t(key), Sprache wechseln, alphabetisch sortieren
      ExportImportService.js          JSON-Export/-Import, Vergleich, ersetzen/zusammenführen
      TableExportService.js           CSV + XLSX (eigener Schreiber oder SheetJS)
      XlsxWriter.js                   eigener minimaler XLSX-Schreiber (ZIP + XML)
      GitHubSyncService.js            privates Repo prüfen, Datei hoch-/runterladen
      ReminderService.js              Fälligkeiten, Plan, Browser-Benachrichtigungen
      CalendarIcsService.js           .ics mit RRULE monatlich + VALARM
      DeviceCatalogService.js         eingebaute Geräteliste + „Im Internet nachschlagen“
      CompatibilityService.js         Mindest-Systemversion vs. Gerät → Warnungen
      FormatService.js                Zahlen, Datum, GB/TB, Watt aus V×A, Rufnummer maskieren
    controllers/
      AppController.js  DeviceController.js  SubscriptionController.js
      SettingsController.js  NavigationController.js
    views/
      components/   Button  InfoTip(ⓘ)  Toggle  Modal  Confirm  Tile  ProgressBar  Toast  LangMenu  Header
      AppsView.js  DevicesView.js  SubscriptionsView.js  SettingsView.js
      PlannedView.js  SimilarView.js  AboutView.js  NamesView.js  LogoView.js
    data/
      seed-apps.json        Startkategorien + Apps (Abschnitt 7)
      seed-devices.json     Galaxy A11, RedMagic 12 Pro, Xperia 1 VIII, iPhone X
      device-catalog.json   eingebaute Geräteliste (Startwerte)
      planned.json          Startinhalt „Für später geplant“
      similar.json          Recherche „Ähnliche Programme“
    i18n/  de.json  en.json
    assets/logos/  app-logo.svg  background-logo.svg  icon-192.png  icon-512.png
    pwa/  manifest.webmanifest  sw.js
  tools/
    build.mjs               → releases/vN/AAACHILM-vN.html (alles inline) + docs/
    check-i18n.mjs          meldet fehlende/überzählige Schlüssel DE↔EN und feste Texte im Code
    make-logo.mjs           erzeugt app-logo.svg aus dem Argos-Symbol (ohne Argos-Schrift)
  vendor/                   SheetJS (nur für die Variante „mit SheetJS“)
  releases/
    v1/  AAACHILM-v1.html  AAACHILM-v1-SheetJS.html  AENDERUNGEN_v1.md
  docs/                     GitHub-Pages-Ausgabe (PWA, mit Service Worker)
```

Hinweis: GitHub Pages braucht zum Veröffentlichen ein Repo unter VrilyaSSLuxion. Das Hochladen mache ich nur auf deine ausdrückliche Anweisung.

## Schichten

```
Views (zeigen an, melden Klicks)  →  Controller (entscheiden)  →  Services (speichern, rechnen, exportieren)  →  Models (reine Daten)
```
Regeln: Views kennen nur Controller; Models kennen niemanden; kein Text im Code, nur `i18n.t('schluessel')`; jede Funktion mit JSDoc (Zweck, Abhängigkeiten, Verwendung).

## Datenmodell (Schema-Version 1)

```js
/** @typedef {'android'|'ios'|'both'} Platform */
/** @typedef {'need'|'maybe'|'notNeeded'|'noLongerUsed'} AppStatus */
/** @typedef {'free'|'preinstalled'|'subscription'|'oneTime'} CostType */
/** @typedef {'harmless'|'tracking'|'critical'} PrivacyLevel */

AppData        { meta:{appVersion, schemaVersion, deviceName, savedAt, exportedAt},
                 categories[], apps[], devices[], deviceApps[], subscriptions[],
                 reminders[], planned[], settings }

Category       { id, nameDe, nameEn, isOther, manualOrder }
App            { id, name, categoryId, platform, status, note, costType,
                 subscriptionId?, hasLogin, privacyNote, privacyLevel,
                 minOs:{android?:'10', ios?:'17'} }
Subscription   { id, appId?|simSlotId?, amount?, interval:'month'|'year', debitDay?,
                 since?, renewsOn?, cancelBy?, noticePeriod?, paymentMethod?, note }
                 → „Betrag fehlt“, wenn amount leer
Device         { id, name, maker, model, os, status:'active'|'planned'|'old',
                 role:'daily'|'backupHome'|'spare'|'retired',
                 specs:{chip, storageType:'eMMC'|'UFS…', ipRatings[], port, wiredW,
                        wireless:{yes,W}, cooling, headphoneJack, price, purchaseDate},
                 ram:{physicalGb, virtual:{available, stepsGb[], currentGb}},
                 battery:{typicalMah, minMah, healthPct?},
                 charger:{volt, amp} → Watt automatisch,
                 software:{osVersion, skin, skinVersion, patchDate, maxOsVersion,
                           updatesUntil, receivesUpdates},
                 sdSlot:{present, maxGb},
                 internal:{totalGb, usedGb, updatedAt},
                 extraStorages[], simSlots[], recoveryAccounts[], reminders:{charge,updates,sim} }
Storage        { id, label, type:'microSD'|'usbStick'|'ssd'|'cloud', maker, connector,
                 totalGb, usedGb, connected, updatedAt }
SimSlot        { id, kind:'physical'|'esim', occupied, number, carrier,
                 plan:'prepaid'|'contract'|'data', services:{voice,sms,data,dataGb},
                 status:'active'|'inactive'|'cancelled'|'unknown', monthlyCost?,
                 subscriptionId?, keepAlive:{on, intervalDays}, note }
RecoveryAccount{ id, service, accountLabel, via:'device'|'simSlot', simSlotId? }  (keine Passwörter)
DeviceApp      { id, deviceId, appId, wanted, status, installed:'yes'|'no'|'uninstalled',
                 performance:'untested'|'smooth'|'noLag'|'laggy'|'unusable'|'crashes',
                 perfNote, sizeMb? }
Reminder       { id, kind:'daily'|'weekly'|'beforeDebit'|'simKeepAlive'|'backupDevice',
                 weekday?, time?, daysBefore?, targetId?, enabled }
PlannedItem    { id, textDe, textEn, done, source:'start'|'user' }
```

Bewusst **nicht** im Modell: IMEI, Seriennummer, Passwörter. Rufnummern nur lokal, in Listen maskiert („+49 151 •••• 948“), beim Export/Sync Standard „nicht mitnehmen“.

## Reiter (alphabetisch je Sprache)

Abos & Erinnerungen · Ähnliche Programme · Apps · Einstellungen · Für später geplant · Geräte · Logo · Name & Bedeutung · Über
(Startreiter: Apps)

## Ablauf nach „los“

1. Recherche „Ähnliche Programme“ (Internet) → `similar.json`
2. Logos erzeugen (Argos-Symbol, Schrift ersetzt) – **im Argos-Ordner wird nichts verändert**, nur gelesen/kopiert
3. Models → Services → Controller → Views, je mit Tests der Kernlogik (Node)
4. Sprachdateien DE/EN + Prüfskript
5. SheetJS herunterladen (fragt vorher nach Erlaubnis: Datei, Quelle, Größe)
6. Build → `releases/v1/` + `docs/`, im Browser-Fenster testen (PC- und Handy-Größe)
