// @ts-check
/**
 * Device.js – ein Smartphone mit Steckbrief, Speicher, RAM, Akku, Software, SIMs, Rolle.
 *
 * Alle Steckbrief-Felder sind optional. Größen in GB. Datumswerte als JJJJ-MM-TT.
 * Bewusst KEINE Felder für IMEI, Seriennummer oder Passwörter.
 *
 * Verwendet von: AppData, DeviceController, DevicesView, CompatibilityService,
 * DeviceCatalogService (füllt Felder), ReminderService (Sicherungsgerät-Erinnerungen).
 */
import { Entity, numOrNull, str } from './Entity.js';
import { enumValue } from './enums.js';
import { ExtraStorage, intervalTask } from './Storage.js';
import { SimSlot } from './SimSlot.js';
import { RecoveryAccount } from './RecoveryAccount.js';

/**
 * @typedef {Object} DeviceSpecs
 * @property {string} chip
 * @property {string} memoryType     eMMC / UFS …
 * @property {string[]} ipRatings     z. B. ["IP68","IP69"]
 * @property {string} ipNote         z. B. „Lüfter IPX8“
 * @property {string} port           z. B. „USB-C 2.0“
 * @property {number|null} wiredW
 * @property {boolean} wireless
 * @property {number|null} wirelessW
 * @property {string} cooling
 * @property {boolean|null} headphoneJack
 * @property {number|null} price
 * @property {string} priceNote
 * @property {string} purchaseDate
 */

export class Device extends Entity {
  /** @param {Record<string, any>} [d] */
  constructor(d = {}) {
    super(d, 'dev');
    /** @type {string} */ this.name = str(d.name);
    /** @type {string} */ this.maker = str(d.maker);
    /** @type {string} */ this.model = str(d.model);
    /** @type {string} */ this.os = enumValue('os', d.os);
    /** @type {string} */ this.status = enumValue('deviceStatus', d.status);
    /** @type {string} */ this.role = enumValue('deviceRole', d.role);
    /** @type {string} */ this.plannedRole = d.plannedRole ? enumValue('deviceRole', d.plannedRole) : '';
    /** @type {string} */ this.note = str(d.note);

    const s = d.specs || {};
    /** @type {DeviceSpecs} */
    this.specs = {
      chip: str(s.chip), memoryType: str(s.memoryType),
      ipRatings: Array.isArray(s.ipRatings) ? s.ipRatings.map(str).filter(Boolean) : [],
      ipNote: str(s.ipNote), port: str(s.port),
      wiredW: numOrNull(s.wiredW), wireless: !!s.wireless, wirelessW: numOrNull(s.wirelessW),
      cooling: enumValue('cooling', s.cooling),
      headphoneJack: s.headphoneJack === undefined || s.headphoneJack === null ? null : !!s.headphoneJack,
      price: numOrNull(s.price), priceNote: str(s.priceNote), purchaseDate: str(s.purchaseDate),
    };

    const r = d.ram || {};
    /** @type {{physicalGb:number|null, virtualAvailable:boolean, virtualStepsGb:number[], virtualCurrentGb:number|null, note:string}} */
    this.ram = {
      physicalGb: numOrNull(r.physicalGb),
      virtualAvailable: !!r.virtualAvailable,
      virtualStepsGb: Array.isArray(r.virtualStepsGb) ? r.virtualStepsGb.map(Number).filter((n) => n > 0) : [],
      virtualCurrentGb: numOrNull(r.virtualCurrentGb),
      note: str(r.note),
    };

    const b = d.battery || {};
    /** @type {{typicalMah:number|null, minMah:number|null, healthPct:number|null}} */
    this.battery = { typicalMah: numOrNull(b.typicalMah), minMah: numOrNull(b.minMah), healthPct: numOrNull(b.healthPct) };

    const c = d.charger || {};
    /** @type {{volt:number|null, amp:number|null}} Netzteil-Nennwerte */
    this.charger = { volt: numOrNull(c.volt), amp: numOrNull(c.amp) };

    const sw = d.software || {};
    /** @type {{osVersion:string, skin:string, skinVersion:string, patchDate:string, maxOsVersion:string, updatesUntil:string, receivesUpdates:boolean|null}} */
    this.software = {
      osVersion: str(sw.osVersion), skin: str(sw.skin), skinVersion: str(sw.skinVersion),
      patchDate: str(sw.patchDate), maxOsVersion: str(sw.maxOsVersion), updatesUntil: str(sw.updatesUntil),
      receivesUpdates: sw.receivesUpdates === undefined || sw.receivesUpdates === null ? null : !!sw.receivesUpdates,
    };

    const sd = d.sdSlot || {};
    /** @type {{present:boolean|null, maxGb:number|null}} */
    this.sdSlot = { present: sd.present === undefined || sd.present === null ? null : !!sd.present, maxGb: numOrNull(sd.maxGb) };

    const i = d.internal || {};
    /** @type {{totalGb:number|null, usedGb:number|null, updatedOn:string, note:string}} */
    this.internal = { totalGb: numOrNull(i.totalGb), usedGb: numOrNull(i.usedGb), updatedOn: str(i.updatedOn), note: str(i.note) };

    /** @type {ExtraStorage[]} */ this.extraStorages = (d.extraStorages || []).map((x) => new ExtraStorage(x));
    /** @type {{physical:number, esim:number}} Anzahl SIM-Plätze */
    this.simCapacity = { physical: Number(d.simCapacity?.physical) >= 0 ? Number(d.simCapacity.physical) : 1, esim: Number(d.simCapacity?.esim) >= 0 ? Number(d.simCapacity.esim) : 0 };
    /** @type {SimSlot[]} */ this.simSlots = (d.simSlots || []).map((x) => new SimSlot(x));
    /** @type {RecoveryAccount[]} */ this.recoveryAccounts = (d.recoveryAccounts || []).map((x) => new RecoveryAccount(x));

    const rem = d.backupReminders || {};
    /** Erinnerungen für Sicherungsgeräte (laden, Updates prüfen). */
    this.backupReminders = { charge: intervalTask(rem.charge, 30, true), updates: intervalTask(rem.updates, 30, true) };
  }

  /** Watt aus Netzteil-Nennwerten (V × A) oder null. @returns {number|null} */
  chargerWatt() {
    return this.charger.volt !== null && this.charger.amp !== null ? Math.round(this.charger.volt * this.charger.amp * 10) / 10 : null;
  }

  /** RAM gesamt (verbaut + virtuell eingestellt). @returns {number|null} */
  totalRamGb() {
    if (this.ram.physicalGb === null) return null;
    return this.ram.physicalGb + (this.ram.virtualAvailable ? this.ram.virtualCurrentGb || 0 : 0);
  }

  /** Text für Modell + Hersteller. @returns {string} */
  makerModel() {
    return [this.maker, this.model].filter(Boolean).join(' ');
  }
}
