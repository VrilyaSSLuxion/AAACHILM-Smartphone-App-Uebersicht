// @ts-check
/**
 * AppData.js – Wurzel aller gespeicherten Daten (genau das, was exportiert wird).
 *
 * Enthält alle Listen, die Einstellungen und Metadaten (Version, Zeitstempel).
 * `AppData.fromJSON()` baut aus Rohdaten (bereits migriert, siehe MigrationService)
 * vollständige Model-Objekte mit Standardwerten.
 *
 * Verwendet von: StorageService (laden/speichern), ExportImportService, DataController.
 */
import { Category } from './Category.js';
import { App } from './App.js';
import { Subscription } from './Subscription.js';
import { Device } from './Device.js';
import { DeviceApp } from './DeviceApp.js';
import { Reminder } from './Reminder.js';
import { PlannedItem } from './PlannedItem.js';
import { str } from './Entity.js';

/**
 * @typedef {Object} DataMeta
 * @property {number} appVersion
 * @property {number} schemaVersion
 * @property {string} deviceName   auf welchem Gerät (PC/Handy) zuletzt gespeichert/exportiert
 * @property {string} savedAt      ISO-Zeit zuletzt gespeichert
 * @property {string} exportedAt   ISO-Zeit zuletzt exportiert
 * @property {string} dataChangedAt ISO-Zeit der letzten inhaltlichen Änderung (für „Datei älter als aktueller Stand“)
 */

export class AppData {
  constructor() {
    /** @type {DataMeta} */
    this.meta = { appVersion: 0, schemaVersion: 0, deviceName: '', savedAt: '', exportedAt: '', dataChangedAt: '' };
    /** @type {Category[]} */ this.categories = [];
    /** @type {App[]} */ this.apps = [];
    /** @type {Subscription[]} */ this.subscriptions = [];
    /** @type {Device[]} */ this.devices = [];
    /** @type {DeviceApp[]} */ this.deviceApps = [];
    /** @type {Reminder[]} */ this.reminders = [];
    /** @type {PlannedItem[]} */ this.planned = [];
    /** @type {Record<string, any>} Einstellungen (Standardwerte: SettingsService) */ this.settings = {};
  }

  /**
   * Baut AppData aus Rohdaten (JSON). Fehlende Listen werden leer angelegt.
   * @param {Record<string, any>} raw
   * @returns {AppData}
   */
  static fromJSON(raw) {
    const d = new AppData();
    const m = raw.meta || {};
    d.meta = {
      appVersion: Number(m.appVersion) || 0, schemaVersion: Number(m.schemaVersion) || 0,
      deviceName: str(m.deviceName), savedAt: str(m.savedAt), exportedAt: str(m.exportedAt), dataChangedAt: str(m.dataChangedAt),
    };
    d.categories = (raw.categories || []).map((x) => new Category(x));
    d.apps = (raw.apps || []).map((x) => new App(x));
    d.subscriptions = (raw.subscriptions || []).map((x) => new Subscription(x));
    d.devices = (raw.devices || []).map((x) => new Device(x));
    d.deviceApps = (raw.deviceApps || []).map((x) => new DeviceApp(x));
    d.reminders = (raw.reminders || []).map((x) => new Reminder(x));
    d.planned = (raw.planned || []).map((x) => new PlannedItem(x));
    d.settings = raw.settings && typeof raw.settings === 'object' ? { ...raw.settings } : {};
    return d;
  }

  /** Tiefe Kopie als reines JSON-Objekt. @returns {Record<string, any>} */
  toJSON() {
    return JSON.parse(JSON.stringify({
      meta: this.meta, categories: this.categories, apps: this.apps, subscriptions: this.subscriptions,
      devices: this.devices, deviceApps: this.deviceApps, reminders: this.reminders, planned: this.planned, settings: this.settings,
    }));
  }
}

/** Namen der Listen, die beim Zusammenführen nach ID abgeglichen werden. */
export const DATA_LISTS = /** @type {const} */ (['categories', 'apps', 'subscriptions', 'devices', 'deviceApps', 'reminders', 'planned']);
