// @ts-check
/**
 * make-private-import.mjs – erzeugt aus den EIGENEN (privaten) Startdaten eine Import-Datei.
 *
 * Zweck: Die Online-Version auf GitHub startet mit allgemeinen Beispieldaten. Die eigenen Daten
 * (Apps, Geräte, Abos, Notizen) liegen nur lokal und werden in der App über
 * Einstellungen → Speichern & Sicherung → „Importieren (JSON)“ → „Ersetzen“ geladen.
 *
 * Quelle:  src/data/seed-apps.json + src/data/seed-devices.json (nur lokal, per .gitignore nicht auf GitHub)
 * Ausgabe: PRIVAT-NICHT-HOCHLADEN/AAACHILM_Meine-Startdaten_<Datum>.json (vorhandene Dateien werden nie überschrieben)
 *
 * Aufruf:  node tools/make-private-import.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeed } from '../src/controllers/DataController.js';
import { ExportImportService } from '../src/services/ExportImportService.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (/** @type {string} */ p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const data = buildSeed({ seedApps: read('src/data/seed-apps.json'), seedDevices: read('src/data/seed-devices.json'), planned: read('src/data/planned.json') });
const ex = new ExportImportService().buildExport(data, { deviceName: 'Meine Startdaten', includePhones: true });

const dir = path.join(ROOT, 'PRIVAT-NICHT-HOCHLADEN');
fs.mkdirSync(dir, { recursive: true });
let name = `AAACHILM_Meine-Startdaten_${new Date().toISOString().slice(0, 10)}.json`;
for (let i = 2; fs.existsSync(path.join(dir, name)); i++) name = name.replace(/(_\d+)?\.json$/, `_${i}.json`);
fs.writeFileSync(path.join(dir, name), ex.text);
console.log(`Private Import-Datei: PRIVAT-NICHT-HOCHLADEN/${name} (${data.apps.length} Apps, ${data.devices.length} Geräte, ${data.subscriptions.length} Abos)`);
