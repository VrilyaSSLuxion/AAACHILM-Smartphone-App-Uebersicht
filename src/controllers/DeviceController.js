// @ts-check
/**
 * DeviceController.js – Logik der Geräte-Ansicht: Geräte, Zusatzspeicher, SIM-Plätze,
 * Wiederherstellungs-Konten, Erinnerungs-Aufgaben, Geräteliste/Internet-Suche.
 *
 * Abhängigkeiten: DataController, DeviceCatalogService, Models.
 * Verwendet von: DevicesView, AppsView (Geräte-Auswahl).
 */
import { Device } from '../models/Device.js';
import { ExtraStorage } from '../models/Storage.js';
import { SimSlot } from '../models/SimSlot.js';
import { RecoveryAccount } from '../models/RecoveryAccount.js';
import { Subscription } from '../models/Subscription.js';
import { isoDay, parseDay, daysBetween } from '../services/FormatService.js';

/** @typedef {'extraStorages'|'simSlots'|'recoveryAccounts'} SubList */

/** Model-Klasse je Unterliste. */
const SUB_CTORS = { extraStorages: ExtraStorage, simSlots: SimSlot, recoveryAccounts: RecoveryAccount };

export class DeviceController {
  /**
   * @param {import('./DataController.js').DataController} dc
   * @param {import('../services/DeviceCatalogService.js').DeviceCatalogService} catalog
   */
  constructor(dc, catalog) {
    this.dc = dc;
    this.catalog = catalog;
  }

  get data() { return this.dc.data; }

  /** @param {string} id @returns {Device|undefined} */
  device(id) { return this.data.devices.find((d) => d.id === id); }

  /**
   * Geräte sortiert: im Einsatz → geplant → alt, dann nach Name.
   * @returns {Device[]}
   */
  sorted() {
    const order = { active: 0, planned: 1, old: 2 };
    return [...this.data.devices].sort((a, b) => (order[/** @type {'active'} */ (a.status)] - order[/** @type {'active'} */ (b.status)]) || a.name.localeCompare(b.name));
  }

  /**
   * Gerät speichern (neu: id = null).
   * @param {string|null} id
   * @param {Record<string, any>} patch
   * @returns {Device}
   */
  saveDevice(id, patch) {
    const old = id ? this.device(id) : null;
    const next = this.dc.patchEntity(old || new Device({}), patch, Device);
    this.dc.upsert(this.data.devices, next);
    this.dc.changed();
    return next;
  }

  /** Löscht ein Gerät inkl. seiner App-Angaben. @param {string} id */
  deleteDevice(id) {
    this.data.devices = this.data.devices.filter((d) => d.id !== id);
    this.data.deviceApps = this.data.deviceApps.filter((x) => x.deviceId !== id);
    if (this.dc.settings.get('defaultDeviceId') === id) this.dc.settings.set('defaultDeviceId', '');
    this.dc.changed();
  }

  /**
   * Eintrag einer Unterliste (Speicher, SIM, Konto) speichern.
   * @param {string} deviceId
   * @param {SubList} list
   * @param {string|null} itemId
   * @param {Record<string, any>} patch
   */
  saveSub(deviceId, list, itemId, patch) {
    const d = this.device(deviceId);
    if (!d) return;
    const Ctor = /** @type {any} */ (SUB_CTORS[list]);
    const arr = /** @type {any[]} */ (d[list]);
    const old = itemId ? arr.find((x) => x.id === itemId) : null;
    if (!old && list === 'extraStorages' && !patch.label) patch.label = `#${arr.length + 1}`;
    if (!old && list === 'simSlots' && !patch.label) patch.label = `SIM ${arr.length + 1}`;
    const next = this.dc.patchEntity(old || new Ctor({}), patch, Ctor);
    this.dc.upsert(arr, next);
    d.touch();
    this.dc.changed();
  }

  /** @param {string} deviceId @param {SubList} list @param {string} itemId */
  deleteSub(deviceId, list, itemId) {
    const d = this.device(deviceId);
    if (!d) return;
    /** @type {any} */ (d)[list] = /** @type {any[]} */ (d[list]).filter((x) => x.id !== itemId);
    d.touch();
    this.dc.changed();
  }

  /**
   * SIM-Vertrag als Abo verknüpfen (legt ein Abo mit dem Monatsbetrag an).
   * @param {string} deviceId
   * @param {string} simId
   * @param {string} label Anzeigename des Abos
   */
  linkSimSubscription(deviceId, simId, label) {
    const sim = this.device(deviceId)?.simSlots.find((s) => s.id === simId);
    if (!sim) return;
    let sub = this.data.subscriptions.find((s) => s.id === sim.subscriptionId);
    if (!sub) {
      sub = new Subscription({ simSlotId: sim.id, label, amount: sim.monthlyCost, interval: 'month' });
      this.data.subscriptions.push(sub);
      sim.subscriptionId = sub.id;
    }
    this.dc.changed();
  }

  /**
   * Erinnerungs-Aufgabe als erledigt markieren (heute).
   * @param {string} deviceId
   * @param {'sim'|'backupCharge'|'backupUpdates'} type
   * @param {string} [simId]
   */
  markDone(deviceId, type, simId) {
    const d = this.device(deviceId);
    if (!d) return;
    const today = isoDay(new Date());
    if (type === 'sim') { const s = d.simSlots.find((x) => x.id === simId); if (s) s.keepAlive.lastDone = today; }
    if (type === 'backupCharge') d.backupReminders.charge.lastDone = today;
    if (type === 'backupUpdates') d.backupReminders.updates.lastDone = today;
    d.touch();
    this.dc.changed();
  }

  /**
   * Felder aus der eingebauten Geräteliste übernehmen (nur leere Felder).
   * @param {string} deviceId
   * @param {string} catalogId
   * @returns {number} Anzahl übernommener Felder
   */
  applyCatalog(deviceId, catalogId) {
    const d = this.device(deviceId);
    if (!d) return 0;
    const n = this.catalog.apply(d, catalogId);
    d.touch();
    this.dc.changed();
    return n;
  }

  /**
   * Ist der Sicherheitspatch älter als 12 Monate?
   * @param {Device} d
   * @param {Date} [now]
   * @returns {boolean}
   */
  patchOutdated(d, now = new Date()) {
    const p = parseDay(d.software.patchDate);
    return !!p && daysBetween(p, now) > 365;
  }

  /**
   * SIM-Zusammenfassung, z. B. { kind:'dual', used:2, total:2 }.
   * @param {Device} d
   * @returns {{total:number, used:number, kindKey:string}}
   */
  simSummary(d) {
    const total = d.simCapacity.physical + d.simCapacity.esim;
    const used = d.simSlots.filter((s) => s.occupied).length;
    const kindKey = total <= 1 ? 'sim.single' : total === 2 ? 'sim.dual' : 'sim.multi';
    return { total, used, kindKey };
  }
}
