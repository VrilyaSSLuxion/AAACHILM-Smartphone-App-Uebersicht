// @ts-check
/**
 * run-tests.mjs – automatische Tests der Kernlogik (ohne Browser, nur Node.js).
 *
 * Aufruf: npm test   (vorher einmal npm run build, damit src/generated/embedded.js existiert)
 * Optional: Pfad als Argument → dort wird eine Test-Excel-Datei abgelegt (zum Prüfen mit Excel/Python).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EMBED } from '../src/generated/embedded.js';
import { EventBus } from '../src/services/EventBus.js';
import { I18nService } from '../src/services/I18nService.js';
import { SettingsService } from '../src/services/SettingsService.js';
import { StorageService } from '../src/services/StorageService.js';
import { FormatService, maskPhone, isoDay } from '../src/services/FormatService.js';
import { nextDueDate, ReminderService, intervalDaysLeft } from '../src/services/ReminderService.js';
import { compareVersions, checkCompat } from '../src/services/CompatibilityService.js';
import { parseIp, IpRatingService } from '../src/services/IpRatingService.js';
import { migrate } from '../src/services/MigrationService.js';
import { ExportImportService } from '../src/services/ExportImportService.js';
import { TableExportService } from '../src/services/TableExportService.js';
import { writeXlsx, crc32 } from '../src/services/XlsxWriter.js';
import { CalendarIcsService } from '../src/services/CalendarIcsService.js';
import { DeviceCatalogService } from '../src/services/DeviceCatalogService.js';
import { DataController, buildSeed } from '../src/controllers/DataController.js';
import { AppController } from '../src/controllers/AppController.js';
import { Subscription } from '../src/models/Subscription.js';
import { Device } from '../src/models/Device.js';
import { App } from '../src/models/App.js';
import { AppData } from '../src/models/AppData.js';

let passed = 0;
/** @type {string[]} */ const failed = [];
/** @param {string} name @param {() => void|Promise<void>} fn */
async function test(name, fn) {
  try { await fn(); passed++; console.log(`  ✔ ${name}`); }
  catch (e) { failed.push(name); console.log(`  ✖ ${name}\n    ${/** @type {Error} */ (e).message}`); }
}

const bus = new EventBus();
const i18n = new I18nService(EMBED.i18n, bus);
const settings = new SettingsService(bus);
const fmt = new FormatService(i18n);

console.log('AAACHILM – Tests');

await test('Rufnummer maskieren', () => {
  assert.equal(maskPhone('+49 151 12345948'), '+49 151 •••• 948');
  assert.equal(maskPhone(''), '');
});

await test('Nächste Abbuchung monatlich (Tag 3, heute 2.12.)', () => {
  const s = new Subscription({ debitDay: 3, amount: 9.99 });
  assert.equal(isoDay(/** @type {Date} */ (nextDueDate(s, new Date(2026, 11, 2)))), '2026-12-03');
});
await test('Nächste Abbuchung monatlich (Tag 1 → nächster Monat, Jahreswechsel)', () => {
  const s = new Subscription({ debitDay: 1 });
  assert.equal(isoDay(/** @type {Date} */ (nextDueDate(s, new Date(2026, 11, 2)))), '2027-01-01');
});
await test('Abbuchungstag 31 im Februar → letzter Tag', () => {
  const s = new Subscription({ debitDay: 31 });
  assert.equal(isoDay(/** @type {Date} */ (nextDueDate(s, new Date(2027, 1, 10)))), '2027-02-28');
});
await test('Jahres-Abo über „verlängert sich am“', () => {
  const s = new Subscription({ interval: 'year', renewsOn: '2025-03-15', amount: 60 });
  assert.equal(isoDay(/** @type {Date} */ (nextDueDate(s, new Date(2026, 11, 2)))), '2027-03-15');
  assert.equal(s.monthlyAmount(), 5);
});
await test('Kein Datum → keine Fälligkeit', () => {
  assert.equal(nextDueDate(new Subscription({}), new Date()), null);
});

await test('Versionen vergleichen', () => {
  assert.ok(compareVersions('17.2', '17') > 0);
  assert.ok(compareVersions('15', '17') < 0);
  assert.equal(compareVersions('12', '12.0'), 0);
});
await test('Kompatibilität: ChatGPT (iOS 17) auf iPhone X (max. 16) → blockiert', () => {
  const app = new App({ platform: 'both', minOs: { ios: '17' } });
  const dev = new Device({ os: 'ios', software: { osVersion: '15', maxOsVersion: '16' } });
  assert.equal(checkCompat(app, dev).level, 'blocked');
});
await test('Kompatibilität: Update möglich', () => {
  const app = new App({ platform: 'both', minOs: { android: '13' } });
  const dev = new Device({ os: 'android', software: { osVersion: '12', maxOsVersion: '15' } });
  assert.equal(checkCompat(app, dev).level, 'update');
});

await test('IP-Schutzklasse zerlegen und erklären', () => {
  assert.deepEqual(parseIp('ip68'), { code: 'IP68', dust: '6', water: '8' });
  assert.equal(parseIp('IPX8')?.dust, 'X');
  assert.equal(parseIp('Quatsch'), null);
  assert.match(new IpRatingService(i18n).explain('IP68'), /staubdicht/);
});

await test('Watt aus Volt × Ampere, RAM gesamt', () => {
  const d = new Device({ charger: { volt: 9, amp: 1.67 }, ram: { physicalGb: 2, virtualAvailable: true, virtualCurrentGb: 4 } });
  assert.equal(d.chargerWatt(), 15);
  assert.equal(d.totalRamGb(), 6);
});

await test('Migration: Daten ohne meta bekommen Schema-Version', () => {
  const r = migrate({ apps: [] });
  assert.equal(r.from, 0);
  assert.equal(r.data.meta.schemaVersion, 1);
  assert.ok(Array.isArray(r.data.devices));
});

const seed = buildSeed(EMBED);
await test('Öffentliche Startdaten: 16 Reiter, 20 Apps, 2 Beispielgeräte, „Sonstige“ vorhanden, nichts Privates', () => {
  assert.equal(seed.categories.length, 16);
  assert.equal(seed.apps.length, 20);
  assert.equal(seed.devices.length, 2);
  // Falls die privaten Startdaten lokal vorhanden sind: keine ihrer Apps darf in der Online-Version stecken
  const priv = 'src/data/seed-apps.json';
  if (fs.existsSync(priv)) {
    const pub = new Set(EMBED.seedApps.apps.map((/** @type {any} */ a) => a.name));
    const leaked = JSON.parse(fs.readFileSync(priv, 'utf8')).apps.filter((/** @type {any} */ a) => a.note && pub.has(a.name) && JSON.stringify(EMBED).includes(a.note));
    assert.equal(leaked.length, 0, 'keine privaten Notizen in der Online-Version');
    const privSubs = JSON.parse(fs.readFileSync(priv, 'utf8')).subscriptions.map((/** @type {any} */ x) => x.id);
    assert.ok(privSubs.every((/** @type {string} */ id) => !JSON.stringify(EMBED).includes(id)), 'keine privaten Abos in der Online-Version');
  }
  assert.ok(seed.categories.some((c) => c.isOther));
  assert.ok(seed.apps.every((a) => seed.categories.some((c) => c.id === a.categoryId)), 'jede App hat einen gültigen Reiter');
});

await test('Export: Dateiname mit Gerät + Zeit, Rufnummern standardmäßig entfernt', () => {
  const d = AppData.fromJSON(seed.toJSON());
  d.devices[0].simSlots[0].number = '+49 151 12345948';
  const ex = new ExportImportService().buildExport(d, { deviceName: 'Samsung Galaxy A11', includePhones: false, now: new Date(2026, 11, 1, 17, 14) });
  assert.equal(ex.filename, 'AAACHILM_Samsung-Galaxy-A11_2026-12-01_1714.json');
  assert.ok(!ex.text.includes('12345948'));
  const withPhones = new ExportImportService().buildExport(d, { deviceName: 'PC', includePhones: true });
  assert.ok(withPhones.text.includes('12345948'));
});

await test('Import: ältere Datei erkannt, Zusammenführen behält neuere Einträge und lokale Rufnummern', () => {
  const xio = new ExportImportService();
  const cur = AppData.fromJSON(seed.toJSON());
  cur.devices[0].simSlots[0].number = '+49 151 12345948';
  cur.meta.dataChangedAt = '2026-12-02T10:00:00.000Z';
  const old = AppData.fromJSON(seed.toJSON());
  old.meta.dataChangedAt = '2026-11-01T10:00:00.000Z';
  old.apps[0].name = 'Alt';
  old.apps[0].updatedAt = '2020-01-01T00:00:00.000Z';
  const file = xio.buildExport(old, { deviceName: 'Handy', includePhones: false });
  const p = xio.preview(file.text, cur);
  assert.equal(p.olderThanCurrent, true);
  assert.equal(p.diff.apps.changed, 1);
  const merged = xio.merge(cur, p.rawData);
  assert.notEqual(merged.apps.find((a) => a.id === old.apps[0].id)?.name, 'Alt');
  assert.equal(merged.devices[0].simSlots[0].number, '+49 151 12345948');
  assert.throws(() => xio.preview('{"x":1}', cur), /import.errFormat/);
});

await test('CSV: Trennzeichen und Anführungszeichen korrekt', () => {
  const csv = new TableExportService(i18n).toCsv([['a;b', 'x"y', 3]], ';');
  assert.equal(csv, '﻿"a;b";"x""y";3');
});

await test('Excel: gültiges ZIP mit Arbeitsmappe', () => {
  const rows = new TableExportService(i18n).rows('apps', seed, { includePhones: false });
  const bytes = writeXlsx([{ name: 'Apps', rows }, { name: 'Leer', rows: [['A']] }]);
  assert.equal(bytes[0], 0x50); assert.equal(bytes[1], 0x4b); // „PK“
  const txt = new TextDecoder().decode(bytes);
  assert.ok(txt.includes('xl/workbook.xml') && txt.includes('Sprachrekorder'));
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], bytes);
});

await test('Kalender (.ics): monatlich mit Erinnerung, CRLF', () => {
  const ics = new CalendarIcsService();
  const ev = ics.subscriptionEvent(new Subscription({ debitDay: 3 }), { summary: 'Test-Abo', description: 'x', alarmText: 'y', daysBefore: 2 }, new Date(2026, 11, 2));
  const out = ics.build([/** @type {any} */ (ev)]);
  assert.ok(out.includes('RRULE:FREQ=MONTHLY;BYMONTHDAY=3'));
  assert.ok(out.includes('DTSTART;VALUE=DATE:20261203'));
  assert.ok(out.includes('TRIGGER:-P2DT0H0M0S'));
  assert.ok(out.includes('\r\n'));
});

await test('Geräteliste füllt nur leere Felder', () => {
  const cat = new DeviceCatalogService(EMBED.catalog);
  const d = new Device({ name: 'Test', maker: 'X', ram: { physicalGb: 8 } });
  const n = cat.apply(d, 'samsung-galaxy-a11');
  assert.ok(n > 5);
  assert.equal(d.maker, 'X');            // nicht überschrieben
  assert.equal(d.ram.physicalGb, 8);     // nicht überschrieben
  assert.equal(d.sdSlot.maxGb, 512);     // ergänzt
});

await test('Erinnerung: Intervall-Aufgabe fällig', () => {
  assert.equal(intervalDaysLeft({ on: true, intervalDays: 30, lastDone: '' }, new Date()), 0);
  assert.equal(intervalDaysLeft({ on: false, intervalDays: 30, lastDone: '' }, new Date()), null);
  assert.equal(intervalDaysLeft({ on: true, intervalDays: 30, lastDone: '2026-11-22' }, new Date(2026, 11, 2)), 20);
});

await test('Erinnerungsplan: X Tage vorher meldet genau einmal pro Fälligkeit', () => {
  const d = AppData.fromJSON(seed.toJSON());
  const sub = /** @type {Subscription} */ (d.subscriptions.find((s) => s.id === 'sub_music'));
  sub.debitDay = 3; sub.amount = 9.99;
  const rs = new ReminderService(i18n, settings, fmt);
  /** @type {string[]} */ const sent = [];
  const now = new Date(2026, 11, 2, 9, 30);
  rs.tick(d, now, (_t, b) => sent.push(b));
  rs.tick(d, now, (_t, b) => sent.push(b));
  assert.equal(sent.length, 1);
  assert.match(sent[0], /Musik-Streaming/);
  assert.equal(rs.hints(d, now)[0].key, 'hint.subTomorrow');
});

await test('DataController + AppController: Start ohne Browser-Speicher, Kennzahlen, Plattform-Filter', async () => {
  const dc = new DataController(new StorageService(), settings, bus, EMBED);
  const r = await dc.init();
  assert.equal(r.backend, 'memory');
  const ac = new AppController(dc, settings, i18n);
  const cats = ac.categoriesSorted();
  assert.equal(cats[cats.length - 1].isOther, true);
  assert.equal(cats[0].nameDe, 'Audio-Apps');
  dc.data.devices.push(new Device({ id: 'dev_test_ios', name: 'Test-iPhone', os: 'ios' }));
  const iphone = ac.filtered('cat_notes', { q: '', status: '', installed: '', cost: '', platform: '', performance: '' }, 'dev_test_ios').map((a) => a.name);
  assert.deepEqual(iphone, ['Apple Notizen']);
  assert.equal(ac.stats('dev_example_old').installed, 3);
  ac.deleteCategory('cat_social');
  assert.ok(dc.data.apps.filter((a) => a.name === 'Instagram').every((a) => a.categoryId === 'cat_other'));
});

console.log(`\n${passed} bestanden, ${failed.length} fehlgeschlagen`);
if (failed.length) process.exit(1);
