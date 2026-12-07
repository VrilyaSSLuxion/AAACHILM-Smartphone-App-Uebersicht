<p align="center"><img src="src/assets/logos/icon-192.png" width="120" alt="AAACHILM logo"></p>

<h1 align="center">AAACHILM – Smartphone app overview</h1>
<p align="center"><b>Aegis · Arca · Atlas · Codex · Hermes · Index · Ledger · Mobilis</b><br>
Which apps do I really need – on which phone, how well do they run, how full is the storage, which subscriptions are running?</p>

<p align="center"><a href="https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/"><b>▶ Open the app</b></a> · <a href="versionen/v4/AAACHILM-v4.html">⬇ Offline file v4</a> · <a href="README.md">Deutsch</a></p>

## What it does
- **Apps:** global list in collapsible tabs, status, cost, login checklist, privacy level; per device: installed, performance, storage used, and a **warning** if an app needs a newer OS than the device can get.
- **Devices:** spec sheet (chip, RAM incl. virtual RAM, storage type, IP rating in plain words, charging watts, cooling), storage bars, software with security-patch warning, SIM cards (numbers partly hidden), device role, recovery accounts.
- **Subscriptions & reminders:** monthly/yearly totals, upcoming payments, hint on opening, own reminder plan with browser notifications, calendar file (.ics).
- **Saving:** automatic in the browser; JSON export/import with device and time stamp, CSV and Excel, optional sync via a private GitHub repo.
- Full **German/English**, 4 colour schemes, every feature can be switched off, runs **offline as one file** or online as an installable **PWA**.

![Apps](vorschau/englisch.png)

More screenshots: see [README.md](README.md#vorschau).

## Versions
| Version | Date | Online | Download |
|---|---|---|---|
| **v4** | 2026-12-07 | [open](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v4/) | [AAACHILM-v4.html](versionen/v4/AAACHILM-v4.html) |
| v3 | 2026-12-07 | [open](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v3/) | [AAACHILM-v3.html](versionen/v3/AAACHILM-v3.html) |
| v2 | 2026-12-07 | [open](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v2/) | [AAACHILM-v2.html](versionen/v2/AAACHILM-v2.html) |
| v1 | 2026-12-07 | [open](https://vrilyassluxion.github.io/AAACHILM-Smartphone-App-Uebersicht/v1/) | [AAACHILM-v1.html](versionen/v1/AAACHILM-v1.html) |

The app starts with example data. Load your own data via *Settings → Saving & backup → Import (JSON)*. All data stays in your browser – there is no server.

## Developers
```
npm run build     # test build → build/AAACHILM-dev.html
npm test          # 22 core tests
npm run release   # new version → versionen/v<N>/ + docs/
```
Built with [Claude Code](https://claude.com/claude-code).
