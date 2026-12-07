// @ts-check
/**
 * main.js – Startpunkt. Baut alle Bausteine zusammen („von oben planen, von unten Bausteine bauen“):
 *
 *   Services (Speicher, Sprache, Einstellungen, Export …)
 *     → Controller (Daten, Apps, Geräte, Abos, Einstellungen, Navigation)
 *       → Views (Shell + Reiter)
 *
 * Danach: Takt jede Minute für den Erinnerungsplan, Auto-Export-Prüfung, PWA-Service-Worker
 * (nur online/https, nicht bei file://).
 *
 * Abhängigkeiten: alles. Eingebettete Daten (Sprachdateien, Startdaten, Logos) aus generated/embedded.js
 * (wird von tools/build.mjs erzeugt).
 */
import { EMBED } from './generated/embedded.js';
import { EventBus } from './services/EventBus.js';
import { I18nService } from './services/I18nService.js';
import { SettingsService } from './services/SettingsService.js';
import { StorageService } from './services/StorageService.js';
import { FormatService } from './services/FormatService.js';
import { ExportImportService } from './services/ExportImportService.js';
import { TableExportService } from './services/TableExportService.js';
import { GitHubSyncService } from './services/GitHubSyncService.js';
import { ReminderService } from './services/ReminderService.js';
import { CalendarIcsService } from './services/CalendarIcsService.js';
import { DeviceCatalogService } from './services/DeviceCatalogService.js';
import { IpRatingService } from './services/IpRatingService.js';
import { DownloadService } from './services/DownloadService.js';
import { DataController } from './controllers/DataController.js';
import { AppController } from './controllers/AppController.js';
import { DeviceController } from './controllers/DeviceController.js';
import { SubscriptionController } from './controllers/SubscriptionController.js';
import { SettingsController } from './controllers/SettingsController.js';
import { NavigationController } from './controllers/NavigationController.js';
import { initUi } from './views/components/ui.js';
import { initTips, toast } from './views/components/Toast.js';
import { Shell } from './views/Shell.js';

/**
 * Gemeinsamer Zugriff für alle Views.
 * @typedef {Object} Ctx
 * @property {EventBus} bus
 * @property {I18nService} i18n
 * @property {FormatService} fmt
 * @property {SettingsService} settings
 * @property {StorageService} storage
 * @property {DataController} dc
 * @property {AppController} appCtl
 * @property {DeviceController} devCtl
 * @property {SubscriptionController} subCtl
 * @property {SettingsController} setCtl
 * @property {NavigationController} nav
 * @property {ReminderService} reminders
 * @property {IpRatingService} ip
 * @property {DeviceCatalogService} catalog
 * @property {DownloadService} dl
 * @property {any} embed
 * @property {() => void} rerender   aktuelle Ansicht neu zeichnen
 */

async function start() {
  const bus = new EventBus();
  const i18n = new I18nService(EMBED.i18n, bus);
  initUi(i18n);
  const settings = new SettingsService(bus);
  const storage = new StorageService();
  const fmt = new FormatService(i18n);
  const dl = new DownloadService();
  const catalog = new DeviceCatalogService(EMBED.catalog);
  const reminders = new ReminderService(i18n, settings, fmt);
  const dc = new DataController(storage, settings, bus, EMBED);
  const { firstStart } = await dc.init();
  i18n.lang = settings.get('lang') || 'de';
  document.documentElement.lang = i18n.lang;

  /** @type {Ctx} */
  const ctx = {
    bus, i18n, fmt, settings, storage, dc, reminders, catalog, dl, embed: EMBED,
    ip: new IpRatingService(i18n),
    appCtl: new AppController(dc, settings, i18n),
    devCtl: new DeviceController(dc, catalog),
    subCtl: new SubscriptionController(dc, reminders, new CalendarIcsService(), dl, i18n),
    setCtl: new SettingsController(dc, settings, new ExportImportService(), new TableExportService(i18n), new GitHubSyncService(), dl),
    nav: new NavigationController(i18n, bus),
    rerender: () => bus.emit('data'),
  };

  const shell = new Shell(ctx);
  shell.mount(/** @type {HTMLElement} */ (document.getElementById('app')));
  initTips();
  if (firstStart) toast(i18n.t('start.welcome'), 'ok');

  // Erinnerungsplan: jede Minute prüfen (nur solange geöffnet)
  const tick = () => { if (reminders.tick(dc.data)) dc.persist(); };
  tick();
  setInterval(tick, 60 * 1000);

  // Auto-Export: beim Start (verzögert) und stündlich prüfen
  const auto = () => ctx.setCtl.autoExportIfDue().then((done) => { if (done) toast(i18n.t('set.autoExported'), 'ok'); }).catch((e) => console.warn('[auto-export]', e));
  setTimeout(auto, 5000);
  setInterval(auto, 60 * 60 * 1000);

  // Vor dem Schließen sofort speichern
  addEventListener('beforeunload', () => { dc.saveNow(); });

  // PWA (nur über http/https, z. B. GitHub Pages)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel=manifest]')) {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[sw]', e));
  }
}

start().catch((e) => {
  console.error(e);
  const el = document.getElementById('app');
  if (el) el.textContent = `Start error / Startfehler: ${e && e.message ? e.message : e}`;
});
