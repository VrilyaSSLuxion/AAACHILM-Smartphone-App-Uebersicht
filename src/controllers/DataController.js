// @ts-check
/**
 * DataController.js – hält den aktuellen Datenstand (AppData) und ist die einzige Stelle, die ihn speichert.
 *
 * Aufgaben:
 *   - Start: laden → migrieren → bei leerem Speicher Startdaten (Seeds) anlegen
 *   - nach jeder Änderung: changed() → Zeitstempel, Einstellungen übernehmen, entprellt speichern, 'data' melden
 *   - Hilfen für alle Controller: patchEntity() (Formularwerte über Pfade übernehmen), replaceData()
 *
 * Abhängigkeiten: StorageService, SettingsService, EventBus, MigrationService, Models, eingebettete Startdaten.
 * Verwendet von: allen anderen Controllern, main.js.
 */
import { AppData } from '../models/AppData.js';
import { Category } from '../models/Category.js';
import { App } from '../models/App.js';
import { Subscription } from '../models/Subscription.js';
import { Device } from '../models/Device.js';
import { DeviceApp } from '../models/DeviceApp.js';
import { Reminder } from '../models/Reminder.js';
import { PlannedItem } from '../models/PlannedItem.js';
import { nowIso } from '../models/Entity.js';
import { migrate } from '../services/MigrationService.js';
import { APP_CONFIG } from '../config.js';

/**
 * Setzt einen Wert in einem verschachtelten Objekt über einen Pfad („specs.chip“).
 * @param {Record<string, any>} obj
 * @param {string} path
 * @param {any} value
 */
export function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (const k of keys.slice(0, -1)) o = o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {};
  o[keys[keys.length - 1]] = value;
}

/**
 * Liest einen Wert über einen Pfad.
 * @param {Record<string, any>} obj
 * @param {string} path
 * @returns {any}
 */
export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/**
 * Baut die Startdaten (erster Start).
 * @param {{seedApps:any, seedDevices:any, planned:any}} embed
 * @returns {AppData}
 */
export function buildSeed(embed) {
  const d = new AppData();
  d.categories = embed.seedApps.categories.map((/** @type {any} */ c, /** @type {number} */ i) => new Category({ ...c, manualOrder: i }));
  d.apps = embed.seedApps.apps.map((/** @type {any} */ a) => new App(a));
  d.subscriptions = embed.seedApps.subscriptions.map((/** @type {any} */ s) => new Subscription(s));
  d.devices = embed.seedDevices.devices.map((/** @type {any} */ x) => new Device(x));
  d.deviceApps = embed.seedDevices.deviceApps.map((/** @type {any} */ x) => new DeviceApp(x));
  d.planned = embed.planned.items.map((/** @type {any} */ p) => new PlannedItem({ ...p, source: 'start' }));
  d.reminders = [new Reminder({ id: 'rem_default', kind: 'beforeDebit', daysBefore: 3, time: '09:00' })];
  d.meta.appVersion = APP_CONFIG.appVersion;
  d.meta.schemaVersion = APP_CONFIG.schemaVersion;
  d.meta.dataChangedAt = nowIso();
  return d;
}

export class DataController {
  /**
   * @param {import('../services/StorageService.js').StorageService} storage
   * @param {import('../services/SettingsService.js').SettingsService} settings
   * @param {import('../services/EventBus.js').EventBus} bus
   * @param {{seedApps:any, seedDevices:any, planned:any}} embed
   */
  constructor(storage, settings, bus, embed) {
    this.storage = storage;
    this.settings = settings;
    this.bus = bus;
    this.embed = embed;
    /** @type {AppData} */ this.data = new AppData();
    /** @type {string} */ this.saveError = '';
    // Einstellungen ändern → mitspeichern
    bus.on('settings', () => this.persist());
  }

  /** Laden oder Startdaten anlegen. @returns {Promise<{firstStart:boolean, backend:string}>} */
  async init() {
    const backend = await this.storage.init();
    const raw = await this.storage.load();
    let firstStart = false;
    if (raw && Array.isArray(raw.apps)) {
      this.data = AppData.fromJSON(migrate(raw).data);
    } else {
      this.data = buildSeed(this.embed);
      firstStart = true;
    }
    this.settings.load(this.data.settings);
    this.data.meta.appVersion = APP_CONFIG.appVersion;
    if (firstStart) await this.saveNow();
    return { firstStart, backend };
  }

  /** Nach jeder inhaltlichen Änderung aufrufen. */
  changed() {
    this.data.meta.dataChangedAt = nowIso();
    this.persist();
    this.bus.emit('data');
  }

  /** Entprellt speichern (ohne 'data'-Ereignis). */
  persist() {
    this.data.settings = JSON.parse(JSON.stringify(this.settings.values));
    this.storage.scheduleSave(() => {
      this.data.meta.savedAt = nowIso();
      this.data.meta.deviceName = this.settings.local.deviceName;
      return this.data.toJSON();
    }, (err) => {
      this.saveError = err ? String(err) : '';
      this.bus.emit('saved', err);
    });
  }

  /** Sofort speichern. @returns {Promise<void>} */
  async saveNow() {
    this.data.settings = JSON.parse(JSON.stringify(this.settings.values));
    this.data.meta.savedAt = nowIso();
    await this.storage.save(this.data.toJSON());
    this.bus.emit('saved', null);
  }

  /**
   * Gesamten Datenstand ersetzen (Import, Zurücksetzen).
   * @param {AppData} next
   * @param {boolean} [takeSettings] Einstellungen aus `next` übernehmen
   */
  replaceData(next, takeSettings = false) {
    if (!takeSettings) next.settings = JSON.parse(JSON.stringify(this.settings.values));
    next.meta.exportedAt = this.data.meta.exportedAt;
    this.data = next;
    this.settings.load(next.settings);
    this.changed();
  }

  /**
   * Übernimmt Formularwerte (Pfad → Wert) in einen Datensatz und baut ihn neu (Normalisierung).
   * @template {{id:string, touch:()=>void}} T
   * @param {T} entity
   * @param {Record<string, any>} patch z. B. { 'specs.chip': 'Snapdragon …' }
   * @param {new (d: any) => T} Ctor Model-Klasse
   * @returns {T} neuer Datensatz (gleiche ID)
   */
  patchEntity(entity, patch, Ctor) {
    const raw = JSON.parse(JSON.stringify(entity));
    for (const [p, v] of Object.entries(patch)) setPath(raw, p, v);
    const next = new Ctor(raw);
    next.touch();
    return next;
  }

  /**
   * Ersetzt einen Datensatz in einer Liste (gleiche ID) oder hängt ihn an.
   * @template {{id:string}} T
   * @param {T[]} list
   * @param {T} item
   */
  upsert(list, item) {
    const i = list.findIndex((x) => x.id === item.id);
    if (i >= 0) list[i] = item; else list.push(item);
  }
}
